/**
 * Small three.js scenes for the portfolio: one hero network and one scene per experience.
 *
 * mountScene(kind, canvas, { accent, mode }) returns a handle:
 *   mode 'scroll' – the scene loops on its own (build → hold → unwind → rebuild) and fades in and
 *                   out with its position on screen; the loop restarts each time it scrolls back in
 *   mode 'play'   – entered with play() (hover/focus): held fully built; setMode('scroll') resumes
 *   mode 'loop'   – the same loop, always fully visible
 *   mode 'manual' – progress set with setProgress()
 *   mode 'static' – progress pinned at 1
 * opts.iso renders through a true isometric orthographic camera, framed by the scene's own `iso` spec.
 * opts.zoom ({ base, swing }) scales the whole scene by `base` and, in 'scroll'/'play' mode, zooms it
 * in by up to `swing` as it reaches the middle of the screen and back out as it leaves.
 * Diagram scenes ('agents', 'translators') also pin HTML labels to their nodes:
 * pass the label elements as opts.labels, in pipeline order.
 * Scenes only render while their canvas is on screen.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Material,
  Mesh,
  Object3D,
  OctahedronGeometry,
  OrthographicCamera,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  TetrahedronGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';

export type SceneKind = 'hero' | 'recipes' | 'broker' | 'services' | 'routes' | 'factory' | 'agents' | 'translators' | 'metrics';
export type SceneMode = 'scroll' | 'manual' | 'play' | 'loop' | 'static';
/** Camera zoom: `base` scales the scene; `swing` is the extra zoom at the middle of the screen. */
export interface SceneZoom {
  base: number;
  swing: number;
}

export interface SceneHandle {
  setProgress(p: number): void;
  setMode(m: SceneMode): void;
  play(): void;
  replay(): void;
  setAccent(hex: string): void;
  /** Pointer over the canvas, -1..1 with y down; `active` while it is over (or near) the scene. */
  setPointer(x: number, y: number, active?: boolean): void;
  /** A click or tap at a canvas point (same units as setPointer). */
  pulse(x: number, y: number): void;
  dispose(): void;
}

interface Instance {
  canvas: HTMLCanvasElement;
  renderer: WebGLRenderer;
  scene: Scene;
  camera: Cam;
  api: SceneApi;
  mode: SceneMode;
  p: number;
  target: number;
  visible: boolean;
  w: number;
  h: number;
  t0: number;
  /** When the current build cycle started (ms). */
  loopStart: number;
  /** Scroll-driven visibility, 0..1. */
  fade: number;
  /** Set once the scene has faded fully out, so its next entrance restarts the cycle. */
  armed: boolean;
  /** Entered, but not yet visible enough to start building. */
  waiting: boolean;
  /** The build cycle, with the scene's own overrides. */
  cycle: typeof CYCLE;
  /** Ambient clock (s) and its speed, which eases up from near-still on every entrance. */
  clock: number;
  speed: number;
  zoom?: SceneZoom;
  pointer: { x: number; y: number; active: boolean };
  io?: IntersectionObserver;
  labels?: HTMLElement[];
  /** Iso scenes are sized to this element (the nearest [data-scene-frame]), not to their canvas,
      so a canvas can bleed further out without the scene growing with it. */
  frame: HTMLElement;
  /** Called after every frame with the build progress and scroll fade (e.g. to drive counters). */
  onFrame?: (p: number, fade: number) => void;
}

/** A point in the scene an HTML label is pinned to; `above` hangs the label over it instead of under. */
interface Anchor {
  obj: Object3D;
  above?: boolean;
}

type Cam = PerspectiveCamera | OrthographicCamera;

/** Isometric framing: the content's radius on screen (world units) and the point to centre on. */
interface IsoFrame {
  r: number;
  target: [number, number, number];
}

interface SceneApi {
  update(t: number, p: number, inst: Instance): void;
  /** How to frame the scene when it is shown isometrically. */
  iso?: IsoFrame;
  /** Diagram scenes: one anchor per label, and each label's current opacity. */
  anchors?: Anchor[];
  labelAlpha?: number[];
  /** Draw in canvas pixels (origin top-left, y up) instead of a framed world. */
  pixels?: boolean;
  /** React to a click or tap at a canvas point (-1..1, y down). */
  pulse?(x: number, y: number): void;
  /** Overrides for this scene's build cycle (seconds), and how fast its progress follows (per second). */
  cycle?: Partial<typeof CYCLE>;
  follow?: number;
}

/** Extra inputs for scenes that draw onto page elements: the elements to sit on, and their data. */
interface SceneCtx {
  slots: HTMLElement[];
  data: number[][];
}

type SceneFactory = (scene: Scene, camera: Cam, kit: Kit, ctx: SceneCtx) => SceneApi;

const INK = 0xe9ecf2;
/** How quickly progress chases its target, per second (frame-rate independent). */
const FOLLOW_RATE = 5;

/** The build cycle, in seconds: build up, hold, unwind to a faint skeleton, rest, repeat. */
const CYCLE = { build: 4, hold: 3.6, unwind: 2.6, rest: 0.8, floor: 0.12 };
/** The build starts once a scene is this visible, so it is never caught half-way. */
const START_AT = 0.35;
/** Ambient speed on entrance, and how fast it eases up to full (per second). */
const SPEED_FROM = 0.12, SPEED_RATE = 1.1;
/** Smootherstep: zero velocity and acceleration at both ends, for a gentle start. */
const soft = (x: number) => {
  x = clamp(x);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
/** Progress at `sec` into the loop; the very first build starts from nothing. */
function cycleAt(sec: number, C: typeof CYCLE = CYCLE) {
  const len = C.build + C.hold + C.unwind + C.rest;
  const n = Math.floor(sec / len), c = sec - n * len, lo = n === 0 ? 0 : C.floor;
  if (c < C.build) return lerp(lo, 1, soft(c / C.build));
  if (c < C.build + C.hold) return 1;
  if (c < C.build + C.hold + C.unwind) return lerp(1, C.floor, ease((c - C.build - C.hold) / C.unwind));
  return C.floor;
}

/** Where the canvas centre sits, as a fraction of the viewport height (0 = top, 1 = bottom). */
function screenPos(canvas: HTMLCanvasElement) {
  const r = canvas.getBoundingClientRect();
  return (r.top + r.height / 2) / (window.innerHeight || 900);
}
/** Visibility from screen position: fades in from the bottom, out at the top. */
const scrollFade = (f: number) => ease((1.08 - f) / 0.34) * ease((f + 0.08) / 0.34);
/** 1 at the middle of the screen, easing to 0 towards the edges. */
const centredness = (f: number) => ease(1 - Math.abs(f - 0.5) / 0.6);

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (x: number) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

class Kit {
  accent: Color;
  private mats: (LineBasicMaterial | PointsMaterial)[] = [];
  constructor(hex: string) {
    this.accent = new Color(hex);
  }
  line(opacity: number, accent = false) {
    const m = new LineBasicMaterial({ color: accent ? this.accent.clone() : INK, transparent: true, opacity, depthWrite: false });
    if (accent) this.mats.push(m);
    return m;
  }
  pts(size: number, opacity: number, accent = false) {
    const m = new PointsMaterial({ size, sizeAttenuation: false, color: accent ? this.accent.clone() : INK, transparent: true, opacity, depthWrite: false });
    if (accent) this.mats.push(m);
    return m;
  }
  setAccent(hex: string) {
    this.accent.set(hex);
    this.mats.forEach((m) => m.color.set(hex));
  }
}

function buf(n: number) {
  const arr = new Float32Array(n * 3);
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(arr, 3));
  return { arr, geo, dirty: () => (geo.attributes.position.needsUpdate = true) };
}

/** A wireframe that cross-fades from ink to accent (two overlaid line sets). */
function dual(kit: Kit, geo: BufferGeometry, dimOpacity: number) {
  const h = new Group();
  const dim = kit.line(dimOpacity);
  const acc = kit.line(0, true);
  h.add(new LineSegments(geo, dim), new LineSegments(geo, acc));
  return { h, dim, acc };
}


/** Pull the camera back just enough that `width` world units fit across the canvas. */
function fitWidth(camera: Cam, width: number, minDist: number, y: number, lookY: number) {
  if (!(camera instanceof PerspectiveCamera)) return;
  const span = 2 * Math.tan((camera.fov * Math.PI) / 360);
  camera.position.set(0, y, Math.max(minDist, width / (span * camera.aspect)));
  camera.lookAt(0, lookY, 0);
}

/** A polyline you can sample by arc length (0..1). */
function polyline(points: Vector3[]) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + points[i].distanceTo(points[i - 1]));
  const total = cum[cum.length - 1];
  return (u: number, out: Vector3) => {
    const d = clamp(u) * total;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const f = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return out.copy(points[i - 1]).lerp(points[i], f);
  };
}

/** Points along a quadratic curve from a to b, bowed through c. */
function arc(a: Vector3, c: Vector3, b: Vector3, n: number) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const f = i / n, m = 1 - f;
    return new Vector3(
      m * m * a.x + 2 * m * f * c.x + f * f * b.x,
      m * m * a.y + 2 * m * f * c.y + f * f * b.y,
      m * m * a.z + 2 * m * f * c.z + f * f * b.z,
    );
  });
}

/** A wireframe page: outline plus a few "text" lines, as one dual (ink → accent) object. */
function page(kit: Kit, w: number, h: number, rows: number) {
  const p = dual(kit, new EdgesGeometry(new BoxGeometry(w, h, 0.05)), 0.55);
  const L = buf(rows * 2);
  for (let i = 0; i < rows; i++) {
    const y = h / 2 - 0.22 - i * ((h - 0.4) / Math.max(1, rows - 1)), len = i === rows - 1 ? w * 0.35 : w * 0.62;
    L.arr.set([-w * 0.32, y, 0.03, -w * 0.32 + len, y, 0.03], i * 6);
  }
  const text = kit.line(0.4);
  p.h.add(new LineSegments(L.geo, text));
  return { ...p, text };
}

/** A check mark, drawn in accent. */
function check(kit: Kit, size: number) {
  const C = buf(4);
  C.arr.set([-0.5, 0, 0, -0.15, -0.35, 0, -0.15, -0.35, 0, 0.55, 0.4, 0].map((v) => v * size));
  const mat = kit.line(0, true);
  return { obj: new LineSegments(C.geo, mat), mat };
}

/** Line segments from 2D point pairs (z = 0): [a, b, c, d] draws a–b and c–d. */
function segs(points: number[][]) {
  const B = buf(points.length);
  points.forEach(([x, y], i) => B.arr.set([x, y, 0], i * 3));
  return B.geo;
}

/** An invisible point a label is pinned to. */
function anchorAt(parent: Object3D, x: number, y: number, above = false): Anchor {
  const obj = new Object3D();
  obj.position.set(x, y, 0);
  parent.add(obj);
  return { obj, above };
}

/** A label anchor anywhere in 3D (the experience scenes are isometric, so depth matters). */
function anchor3(parent: Object3D, x: number, y: number, z: number, above = false): Anchor {
  const a = anchorAt(parent, x, y, above);
  a.obj.position.z = z;
  return a;
}

/** A caption's opacity: faint until its part of the scene builds, then full. */
const cap = (k: number) => 0.25 + 0.75 * k;

const SCENES: Record<SceneKind, SceneFactory> = {
  /* Hero: a living integration network; packets travel along edges. The pointer is a node of its own:
     it links to the nodes around it, which light up and lean away, and packets near it speed up. A click
     (or tap) sends a pulse rippling out hop by hop; when nobody is pointing, a hub fires one now and then. */
  hero(scene, camera, kit) {
    camera.position.set(0, 0, 15);
    const g = new Group();
    scene.add(g);
    const R = rng(7);
    const N = 72;
    const nodes: Vector3[] = [];
    for (let i = 0; i < N; i++) {
      const u = R() * 2 - 1, th = R() * Math.PI * 2, r = 0.35 + 0.65 * Math.cbrt(R()), s = Math.sqrt(1 - u * u);
      nodes.push(new Vector3(Math.cos(th) * s * r * 5.4, u * r * 3.4, Math.sin(th) * s * r * 3.4));
    }
    const edges: [number, number][] = [];
    const seen = new Set<string>();
    for (let i = 0; i < N; i++) {
      const d = nodes.map((v, j) => [v.distanceToSquared(nodes[i]), j] as const).filter(([, j]) => j !== i);
      d.sort((a, b) => a[0] - b[0]);
      for (let k = 0; k < 3; k++) {
        const a = Math.min(i, d[k][1]), b = Math.max(i, d[k][1]);
        if (!seen.has(`${a}-${b}`)) {
          seen.add(`${a}-${b}`);
          edges.push([a, b]);
        }
      }
    }
    const EN = edges.length;
    const adj = nodes.map(() => [] as number[]);
    edges.forEach(([a, b]) => {
      adj[a].push(b);
      adj[b].push(a);
    });
    /** Hops from node `o` to every other node (breadth-first), for the ripple. */
    const hopsFrom = (o: number) => {
      const d = new Array<number>(N).fill(99);
      d[o] = 0;
      const q = [o];
      while (q.length) {
        const i = q.shift()!;
        for (const j of adj[i]) if (d[j] > d[i] + 1) (d[j] = d[i] + 1), q.push(j);
      }
      return d;
    };

    // Live positions: each node's rest position plus an eased offset (it leans away from the pointer).
    const live = nodes.map((v) => v.clone());
    const off = nodes.map(() => new Vector3());
    const heat = new Float32Array(N);
    const glow = (mat: LineBasicMaterial | PointsMaterial) => {
      mat.vertexColors = true;
      mat.blending = AdditiveBlending;
      return mat;
    };
    const colored = (B: ReturnType<typeof buf>, n: number) => {
      const c = new Float32Array(n * 3);
      B.geo.setAttribute('color', new BufferAttribute(c, 3));
      return c;
    };

    // Edges: a quiet ink web, and an additive accent copy that glows where the network is hot.
    const E = buf(EN * 2), HE = buf(EN * 2), HEc = colored(HE, EN * 2);
    HE.geo.setAttribute('position', E.geo.attributes.position);
    g.add(new LineSegments(E.geo, kit.line(0.16)), new LineSegments(HE.geo, glow(new LineBasicMaterial({ transparent: true, depthWrite: false }))));
    // Nodes: ink dots, plus accent ones that light up with heat.
    const P = buf(N), HP = buf(N), HPc = colored(HP, N);
    HP.geo.setAttribute('position', P.geo.attributes.position);
    g.add(new Points(P.geo, kit.pts(3, 0.55)), new Points(HP.geo, glow(new PointsMaterial({ size: 6, sizeAttenuation: false, transparent: true, depthWrite: false }))));
    const HUBS = Array.from({ length: 9 }, (_, i) => i * 8);
    const H = buf(HUBS.length);
    const hubMat = kit.pts(7, 0.9, true);
    g.add(new Points(H.geo, hubMat));

    // Packets, each with a short accent trail behind it.
    const K = 64;
    const packets = Array.from({ length: K }, () => ({ e: Math.floor(R() * EN), c: R(), sp: 0.18 + R() * 0.35, dir: R() < 0.5 }));
    const Q = buf(K), TR = buf(K * 2), TRc = colored(TR, K * 2);
    g.add(new Points(Q.geo, kit.pts(4, 1, true)), new LineSegments(TR.geo, glow(new LineBasicMaterial({ transparent: true, depthWrite: false }))));

    // The pointer as a node: a dot and links to its nearest neighbours (drawn in world space, not in g).
    const LINKS = 5;
    const CL = buf(LINKS * 2), CLc = colored(CL, LINKS * 2), CP = buf(1);
    const cursorMat = kit.pts(7, 0, true);
    scene.add(new LineSegments(CL.geo, glow(new LineBasicMaterial({ transparent: true, depthWrite: false }))), new Points(CP.geo, cursorMat));

    const ripples: { hops: number[]; t0: number }[] = [];
    let pending: { x: number; y: number } | null = null;
    let lastRipple = -99, lastT = 0, presence = 0;
    let rx = 0, ry = 0;
    const tmp = new Vector3(), tmp2 = new Vector3(), world = new Vector3(), cursor = new Vector3(), ndc = new Vector3();
    const screenD = new Float32Array(N), near: number[] = [];
    const RADIUS = 0.62;

    return {
      pulse(x, y) {
        pending = { x, y };
      },
      update(t, _p, inst) {
        const dt = Math.min(0.1, Math.max(0, t - lastT));
        lastT = t;
        const ptr = inst.pointer, aspect = inst.w / (inst.h || 1);
        const px = ptr.x, py = -ptr.y;
        presence += ((ptr.active ? 1 : 0) - presence) * (1 - Math.exp(-dt * 6));

        // Tilt toward the pointer; a stronger, livelier follow than before.
        const cx = Math.max(-1.4, Math.min(1.4, ptr.x)), cy = Math.max(-1.4, Math.min(1.4, ptr.y));
        rx += (cy * 0.28 - rx) * (1 - Math.exp(-dt * 3));
        ry += (cx * 0.5 - ry) * (1 - Math.exp(-dt * 3));
        g.rotation.set(rx, t * 0.05 + ry, 0);
        g.updateMatrixWorld();

        // Where the pointer is, on the plane through the network's centre.
        ndc.set(px, py, 0.5).unproject(camera).sub(camera.position).normalize();
        cursor.copy(camera.position).addScaledVector(ndc, -camera.position.z / ndc.z);

        // A click or tap starts a ripple from the node nearest to it.
        const project = (i: number) => {
          world.copy(nodes[i]);
          g.localToWorld(world);
          return ndc.copy(world).project(camera);
        };
        if (pending) {
          let best = 0, bd = Infinity;
          for (let i = 0; i < N; i++) {
            const v = project(i), d = ((v.x - pending.x) * aspect) ** 2 + (v.y + pending.y) ** 2;
            if (d < bd) (bd = d), (best = i);
          }
          ripples.push({ hops: hopsFrom(best), t0: t });
          lastRipple = t;
          pending = null;
        } else if (presence < 0.05 && t - lastRipple > 4.5) {
          ripples.push({ hops: hopsFrom(HUBS[Math.floor(R() * HUBS.length)]), t0: t });
          lastRipple = t;
        }
        while (ripples.length && t - ripples[0].t0 > 4) ripples.shift();
        const burst = ripples.reduce((m, r) => Math.max(m, Math.exp(-(t - r.t0) * 1.6)), 0);

        // Heat and lean, per node.
        near.length = 0;
        const follow = 1 - Math.exp(-dt * 7);
        for (let i = 0; i < N; i++) {
          const v = project(i);
          const dx = (v.x - px) * aspect, dy = v.y - py, d = Math.hypot(dx, dy);
          screenD[i] = d;
          const f = presence * Math.max(0, 1 - d / RADIUS);
          let wave = 0;
          for (const r of ripples) {
            const age = t - r.t0, x = age * 5 - r.hops[i];
            wave = Math.max(wave, Math.exp(-x * x * 1.2) * Math.exp(-age * 0.5));
          }
          heat[i] += (Math.min(1, f * 1.5 + wave) - heat[i]) * follow;
          // Lean away from the pointer, in the screen plane, by up to ~0.9 world units.
          tmp.copy(nodes[i]);
          g.localToWorld(tmp);
          if (d > 1e-4) tmp.x += (dx / d) * f * 0.9, tmp.y += (dy / d) * f * 0.9;
          g.worldToLocal(tmp).sub(nodes[i]);
          off[i].lerp(tmp, follow);
          live[i].copy(nodes[i]).add(off[i]);
          if (f > 0.05) near.push(i);
        }

        const A = kit.accent;
        edges.forEach(([a, b], n) => {
          live[a].toArray(E.arr, n * 6);
          live[b].toArray(E.arr, n * 6 + 3);
          const ha = heat[a] * 0.9, hb = heat[b] * 0.9;
          HEc.set([A.r * ha, A.g * ha, A.b * ha, A.r * hb, A.g * hb, A.b * hb], n * 6);
        });
        E.dirty();
        HE.geo.attributes.color.needsUpdate = true;
        for (let i = 0; i < N; i++) {
          live[i].toArray(P.arr, i * 3);
          HPc.set([A.r * heat[i], A.g * heat[i], A.b * heat[i]], i * 3);
        }
        P.dirty();
        HP.geo.attributes.color.needsUpdate = true;
        HUBS.forEach((h, i) => live[h].toArray(H.arr, i * 3));
        H.dirty();
        hubMat.size = 7 + Math.sin(t * 2) * 1.2 + 3 * burst;

        // Packets: faster on hot edges and right after a pulse; each drags a short fading trail.
        packets.forEach((q, n) => {
          const [a0, b0] = edges[q.e];
          q.c += dt * q.sp * (1 + 2.5 * Math.max(heat[a0], heat[b0]) + 1.5 * burst);
          if (q.c >= 1) {
            q.c %= 1;
            // Hop on to a neighbouring edge from the node it reached, so traffic flows through the graph.
            const at = q.dir ? b0 : a0, nb = adj[at][Math.floor(R() * adj[at].length)];
            q.e = edges.findIndex(([x, y]) => (x === at && y === nb) || (x === nb && y === at));
            q.dir = edges[q.e][0] === at;
          }
          const [a, b] = edges[q.e], from = live[q.dir ? a : b], to = live[q.dir ? b : a];
          tmp.copy(from).lerp(to, q.c).toArray(Q.arr, n * 3);
          tmp2.copy(from).lerp(to, Math.max(0, q.c - 0.22));
          tmp2.toArray(TR.arr, n * 6);
          tmp.toArray(TR.arr, n * 6 + 3);
          const k = 0.35 + 0.65 * Math.max(heat[a], heat[b], burst * 0.6);
          TRc.set([0, 0, 0, A.r * k, A.g * k, A.b * k], n * 6);
        });
        Q.dirty();
        TR.dirty();
        TR.geo.attributes.color.needsUpdate = true;

        // The pointer's own links, to its nearest lit nodes.
        near.sort((i, j) => screenD[i] - screenD[j]);
        for (let l = 0; l < LINKS; l++) {
          const i = near[l];
          cursor.toArray(CL.arr, l * 6);
          if (i === undefined) {
            cursor.toArray(CL.arr, l * 6 + 3);
            CLc.fill(0, l * 6, l * 6 + 6);
            continue;
          }
          tmp.copy(live[i]);
          g.localToWorld(tmp).toArray(CL.arr, l * 6 + 3);
          const k = heat[i] * 0.8;
          CLc.set([A.r * k * 0.4, A.g * k * 0.4, A.b * k * 0.4, A.r * k, A.g * k, A.b * k], l * 6);
        }
        CL.dirty();
        CL.geo.attributes.color.needsUpdate = true;
        cursor.toArray(CP.arr, 0);
        CP.dirty();
        cursorMat.opacity = presence * (0.85 + 0.15 * Math.sin(t * 5));
      },
    };
  },

  /* Shippo · the carrier factory. Mismatched legacy adapters ride a conveyor through a rotating agent
     gate and come out as identical recipe cards; the cards stack into the platform, and parcels fan
     out to carriers. */
  recipes(scene, camera, kit) {
    camera.position.set(0, 2.4, 10);
    camera.lookAt(0, 0.2, 0);
    const g = new Group();
    scene.add(g);
    const R = rng(11);
    const X0 = -4.0, GATE = -0.9, X1 = 1.8, Y = -0.55;
    const legacyGeos = [
      new TetrahedronGeometry(0.42),
      new OctahedronGeometry(0.4),
      new DodecahedronGeometry(0.36),
      new BoxGeometry(0.6, 0.32, 0.42),
    ].map((x) => new EdgesGeometry(x));
    const cardGeo = new EdgesGeometry(new BoxGeometry(0.66, 0.06, 0.84));

    // The conveyor rail, and the gate: two accent rings turning against each other.
    const rail = buf(2);
    rail.arr.set([X0, Y - 0.32, 0, X1, Y - 0.32, 0]);
    g.add(new LineSegments(rail.geo, kit.line(0.18)));
    const ringGeo = buf(64 * 2);
    for (let i = 0; i < 64; i++) {
      const a0 = (i / 64) * Math.PI * 2, a1 = ((i + 1) / 64) * Math.PI * 2;
      ringGeo.arr.set([0, Math.cos(a0) * 0.85, Math.sin(a0) * 0.85, 0, Math.cos(a1) * 0.85, Math.sin(a1) * 0.85], i * 6);
    }
    const gateMat = kit.line(0, true), gate2Mat = kit.line(0, true);
    const gateA = new LineSegments(ringGeo.geo, gateMat), gateB = new LineSegments(ringGeo.geo, gate2Mat);
    gateA.position.set(GATE, Y, 0);
    gateB.position.set(GATE, Y, 0);
    gateB.scale.setScalar(0.78);
    g.add(gateA, gateB);

    // Items: a legacy shape before the gate, a recipe card after it.
    const K = 9;
    const items = Array.from({ length: K }, (_, j) => {
      const lm = kit.line(0.55), cm = kit.line(0, true);
      const legacy = new LineSegments(legacyGeos[j % legacyGeos.length], lm);
      const card = new LineSegments(cardGeo, cm);
      const h = new Group();
      h.add(legacy, card);
      g.add(h);
      return {
        h, legacy, card, lm, cm, o: j / K,
        s: new Vector3((R() * 2 - 1) * 3.6, (R() * 2 - 1) * 1.7, (R() * 2 - 1) * 1.4),
        sp: 0.5 + R(), ph: R() * 6.28,
      };
    });

    // The platform: a stack of cards that grows as the factory runs.
    const STACK = 9;
    const stack = Array.from({ length: STACK }, (_, i) => {
      const m = kit.line(0, true);
      const c = new LineSegments(cardGeo, m);
      c.position.set(X1 + 0.6, Y - 0.25 + i * 0.13, 0);
      g.add(c);
      return m;
    });

    // Parcels fan out from the platform to three carriers.
    const carriers = [new Vector3(3.7, 1.5, -1.1), new Vector3(4.0, 0.4, 0.2), new Vector3(3.6, -0.9, 1.2)];
    const top = new Vector3(X1 + 0.6, Y + 0.95, 0);
    const routes = carriers.map((c) => arc(top, new Vector3((top.x + c.x) / 2, Math.max(top.y, c.y) + 0.9, (top.z + c.z) / 2), c, 18));
    const RL = buf(routes.length * 18 * 2), routeMat = kit.line(0, true);
    routes.forEach((pts, r) => {
      for (let i = 0; i < 18; i++) {
        pts[i].toArray(RL.arr, (r * 18 + i) * 6);
        pts[i + 1].toArray(RL.arr, (r * 18 + i) * 6 + 3);
      }
    });
    g.add(new LineSegments(RL.geo, routeMat));
    const CP = buf(carriers.length), carrierMat = kit.pts(8, 0, true);
    carriers.forEach((c, i) => c.toArray(CP.arr, i * 3));
    g.add(new Points(CP.geo, carrierMat));
    const paths = routes.map((r) => polyline(r));
    const PK = 6, Pk = buf(PK), parcelMat = kit.pts(5, 0);
    g.add(new Points(Pk.geo, parcelMat));
    const tmp = new Vector3();

    // Captions: legacy adapters in, the recipe gate, the platform they land on, the carriers it ships to.
    const anchors = [
      anchor3(g, X0 + 0.2, Y - 0.5, 0.7),
      anchor3(g, GATE, Y + 1.25, 0, true),
      anchor3(g, X1 + 0.6, Y - 0.45, 0.3),
      anchor3(g, carriers[0].x, carriers[0].y + 0.3, carriers[0].z, true),
    ];
    const labelAlpha = [0, 0, 0, 0];

    return {
      anchors,
      labelAlpha,
      update(t, p) {
        const kAlign = ease(seg(p, 0, 0.42));
        const kGate = ease(seg(p, 0.28, 0.52));
        const kStack = ease(seg(p, 0.45, 0.85));
        const kShip = ease(seg(p, 0.7, 0.95));
        labelAlpha[0] = cap(kAlign) * (1 - 0.45 * kGate);
        labelAlpha[1] = cap(kGate);
        labelAlpha[2] = cap(kStack);
        labelAlpha[3] = cap(kShip);

        gateA.rotation.x = t * 0.9;
        gateB.rotation.x = -t * 1.3;
        gateMat.opacity = 0.9 * kGate;
        gate2Mat.opacity = 0.45 * kGate;

        items.forEach((it) => {
          const u = (t * 0.075 + it.o) % 1, x = lerp(X0, X1, u);
          const edge = Math.min(1, u / 0.08, (1 - u) / 0.08);
          const dx = it.s.x + Math.sin(t * 0.4 * it.sp + it.ph) * 0.3;
          const dy = it.s.y + Math.cos(t * 0.5 * it.sp + it.ph) * 0.25;
          it.h.position.set(lerp(dx, x, kAlign), lerp(dy, Y, kAlign), lerp(it.s.z, 0, kAlign));
          const past = x > GATE ? kGate : 0;
          it.legacy.rotation.set(t * 0.6 * it.sp, t * 0.8 * it.sp, 0);
          it.lm.opacity = 0.55 * (1 - past) * lerp(1, edge, kAlign);
          it.cm.opacity = 0.9 * past * edge;
          it.legacy.visible = past < 0.999;
          it.card.visible = past > 0.001;
        });

        const shown = 1 + Math.floor((STACK - 1) * kStack);
        stack.forEach((m, i) => (m.opacity = i < shown ? 0.85 * Math.min(1, kStack * 4) : 0));

        routeMat.opacity = 0.4 * kShip;
        carrierMat.opacity = kShip * (0.8 + 0.2 * Math.sin(t * 3));
        for (let j = 0; j < PK; j++) paths[j % paths.length]((t * 0.3 + j / PK) % 1, tmp).toArray(Pk.arr, j * 3);
        Pk.dirty();
        parcelMat.opacity = 0.9 * kShip;
        g.rotation.y = Math.sin(t * 0.25) * 0.08;
      },
    };
  },

  /* Loadsmart · the broker. A globe of 1,500 dots (the integrations) around a hub; raw business transactions fly
     in, translated ones fly out in accent and light up the endpoint they reach. Protocol rings orbit,
     and traffic rises as the scene builds. */
  broker(scene, camera, kit) {
    camera.position.set(0, 1.3, 10.5);
    camera.lookAt(0, 0, 0);
    const g = new Group();
    scene.add(g);
    const N = 1500, RAD = 3.1;
    const shell = Array.from({ length: N }, (_, i) => {
      const y = 1 - ((i + 0.5) / N) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      return new Vector3(Math.cos(a) * r * RAD, y * RAD * 0.92, Math.sin(a) * r * RAD);
    });
    const S = buf(N);
    shell.forEach((v, i) => v.toArray(S.arr, i * 3));
    const shellMat = kit.pts(1.6, 0.3);
    g.add(new Points(S.geo, shellMat));

    const hub = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(0.55, 1)), kit.line(0.95, true));
    g.add(hub);

    // Three protocol rings (FTP · AS2 · HTTP), each with carriers orbiting on it.
    const rings = [1.5, 1.95, 2.4].map((r, k) => {
      const L = buf(96 * 2);
      for (let i = 0; i < 96; i++) {
        const a0 = (i / 96) * Math.PI * 2, a1 = ((i + 1) / 96) * Math.PI * 2;
        L.arr.set([Math.cos(a0) * r, 0, Math.sin(a0) * r, Math.cos(a1) * r, 0, Math.sin(a1) * r], i * 6);
      }
      const mat = kit.line(0, true);
      const grp = new Group();
      grp.rotation.set(0.5 + k * 0.55, k * 1.1, k * 0.3);
      grp.add(new LineSegments(L.geo, mat));
      const D = buf(3);
      const dm = kit.pts(4.5, 0, true);
      grp.add(new Points(D.geo, dm));
      g.add(grp);
      return { r, mat, D, dm, sp: 0.5 - k * 0.12 };
    });

    const R = rng(23), P = 320;
    const msgs = Array.from({ length: P }, () => ({ n: Math.floor(R() * N), inbound: R() < 0.5, sp: 0.35 + R() * 0.5, o: R() }));
    const In = buf(P), Out = buf(P), Lit = buf(P);
    const inMat = kit.pts(2.6, 0.85), outMat = kit.pts(3, 1, true), litMat = kit.pts(4, 0, true);
    g.add(new Points(In.geo, inMat), new Points(Out.geo, outMat), new Points(Lit.geo, litMat));
    const tmp = new Vector3(), zero = new Vector3(), FAR = [0, 0, -999];

    // Captions sit on the scene, not the turning globe, so they hold still: the broker at the hub, the
    // integrations on the shell, the protocols on the rings, and the traffic flowing through.
    const anchors = [
      anchor3(scene, 0, -0.75, 0),
      anchor3(scene, 0, RAD * 0.92 + 0.2, 0, true),
      anchor3(scene, 1.5, -1.8, -1.5),
      anchor3(scene, -1.7, 1.2, 1.7, true),
    ];
    const labelAlpha = [0, 0, 0, 0];

    return {
      iso: { r: 3.4, target: [0, 0, 0] },
      anchors,
      labelAlpha,
      update(t, p) {
        const k = ease(p);
        labelAlpha[0] = cap(ease(seg(p, 0, 0.3)));
        labelAlpha[1] = cap(ease(seg(p, 0.1, 0.45)));
        labelAlpha[2] = cap(ease(seg(p, 0.3, 0.7)));
        labelAlpha[3] = cap(ease(seg(p, 0.5, 0.9)));
        const active = Math.floor(P * (0.06 + 0.94 * k));
        for (let n = 0; n < P; n++) {
          const q = msgs[n];
          if (n >= active) {
            In.arr.set(FAR, n * 3);
            Out.arr.set(FAR, n * 3);
            Lit.arr.set(FAR, n * 3);
            continue;
          }
          const c = q.o + t * q.sp, f = c % 1, v = shell[(q.n + Math.floor(c) * 131) % N];
          if (q.inbound) {
            tmp.copy(v).lerp(zero, f).toArray(In.arr, n * 3);
            Out.arr.set(FAR, n * 3);
            Lit.arr.set(FAR, n * 3);
          } else {
            tmp.copy(zero).lerp(v, f).toArray(Out.arr, n * 3);
            In.arr.set(FAR, n * 3);
            if (f > 0.9) v.toArray(Lit.arr, n * 3);
            else Lit.arr.set(FAR, n * 3);
          }
        }
        In.dirty();
        Out.dirty();
        Lit.dirty();
        litMat.opacity = k;
        shellMat.opacity = 0.18 + 0.2 * k;
        rings.forEach((rg, i) => {
          rg.mat.opacity = 0.22 * ease(seg(p, 0.2 + i * 0.12, 0.5 + i * 0.12));
          rg.dm.opacity = rg.mat.opacity * 4;
          for (let j = 0; j < 3; j++) {
            const a = t * rg.sp + (j * Math.PI * 2) / 3;
            rg.D.arr.set([Math.cos(a) * rg.r, 0, Math.sin(a) * rg.r], j * 3);
          }
          rg.D.dirty();
        });
        hub.rotation.set(t * 0.3, t * 0.55, 0);
        hub.scale.setScalar(0.8 + 0.2 * k + 0.06 * Math.sin(t * 6) * k);
        g.rotation.y = t * 0.08;
      },
    };
  },

  /* Compass UOL · the rewards platform. A hexagonal monolith splits into microservice pods that orbit;
     each links out to partner systems (30+ integrations), and reward tokens rain down onto a slowly
     turning disc of customers. */
  services(scene, camera, kit) {
    camera.position.set(0, 4.2, 9.2);
    camera.lookAt(0, -0.2, 0);
    const g = new Group();
    scene.add(g);
    const R = rng(5);
    const mono = dual(kit, new EdgesGeometry(new CylinderGeometry(1.05, 1.05, 1.5, 6)), 0.6);
    mono.h.position.y = 0.5;
    g.add(mono.h);

    const POD = 8, ORBIT = 2.1;
    const podGeo = new EdgesGeometry(new CylinderGeometry(0.3, 0.3, 0.5, 6));
    const pods = Array.from({ length: POD }, (_, i) => {
      const w = dual(kit, podGeo, 0.5);
      g.add(w.h);
      const a = (i / POD) * Math.PI * 2;
      return { w, a, s: new Vector3(Math.cos(a) * 0.45, 0.5 + (R() - 0.5) * 0.9, Math.sin(a) * 0.45), ph: R() * 6.28 };
    });

    // 30 partner systems on an outer ring; each pod talks to the nearest few.
    const PART = 30, OUT = 3.7;
    const partners = Array.from({ length: PART }, (_, i) => {
      const a = (i / PART) * Math.PI * 2 + R() * 0.1;
      return new Vector3(Math.cos(a) * OUT, 0.5 + (R() - 0.5) * 0.8, Math.sin(a) * OUT);
    });
    const PP = buf(PART);
    partners.forEach((v, i) => v.toArray(PP.arr, i * 3));
    const partMat = kit.pts(4, 0);
    g.add(new Points(PP.geo, partMat));
    const LINKS = 4, L = buf(POD * LINKS * 2), linkMat = kit.line(0, true);
    g.add(new LineSegments(L.geo, linkMat));

    // 100k customers as a turning disc below.
    const C = 1100, disc = buf(C);
    for (let i = 0; i < C; i++) {
      const r = 1.1 + Math.sqrt(R()) * 3.3, a = R() * Math.PI * 2;
      disc.arr.set([Math.cos(a) * r, -1.35 + (R() - 0.5) * 0.08, Math.sin(a) * r], i * 3);
    }
    const discMat = kit.pts(1.5, 0);
    const discPts = new Points(disc.geo, discMat);
    g.add(discPts);

    // Reward tokens fall from pods to customers.
    const TK = 22, Tk = buf(TK), tokMat = kit.pts(4, 0, true);
    g.add(new Points(Tk.geo, tokMat));
    const drops = Array.from({ length: TK }, () => ({ pod: Math.floor(R() * POD), a: R() * 6.28, r: 1.4 + R() * 2.6, o: R() }));
    const tmp = new Vector3(), end = new Vector3();

    // Captions: the services split from the monolith, the partner systems, and the customers below.
    const anchors = [
      anchor3(scene, 0, 1.55, 0, true),
      anchor3(scene, -1.0, 0.95, -3.55, true),
      anchor3(scene, -1.6, -1.6, 2.4),
    ];
    const labelAlpha = [0, 0, 0];

    return {
      iso: { r: 4.3, target: [0, -0.3, 0] },
      anchors,
      labelAlpha,
      update(t, p) {
        const kSplit = ease(seg(p, 0.04, 0.48));
        const kLinks = ease(seg(p, 0.42, 0.72));
        const kRew = ease(seg(p, 0.62, 0.95));
        labelAlpha[0] = cap(kSplit);
        labelAlpha[1] = cap(kLinks);
        labelAlpha[2] = cap(kRew);
        mono.dim.opacity = 0.6 * (1 - kSplit);
        mono.acc.opacity = 0.5 * (1 - kSplit) * (0.5 + 0.5 * Math.sin(t * 2));
        mono.h.scale.setScalar(1 + 0.15 * kSplit);
        mono.h.visible = kSplit < 0.999;
        const spin = t * 0.22 * kSplit;
        pods.forEach((pd) => {
          const a = pd.a + spin;
          tmp.set(Math.cos(a) * ORBIT, 0.5 + Math.sin(t * 1.1 + pd.ph) * 0.12, Math.sin(a) * ORBIT);
          pd.w.h.position.copy(pd.s).lerp(tmp, kSplit);
          pd.w.h.rotation.y = t * 0.4 + pd.ph;
          pd.w.dim.opacity = 0.2 + 0.3 * (1 - kLinks);
          pd.w.acc.opacity = 0.9 * kSplit;
        });
        pods.forEach((pd, i) => {
          for (let l = 0; l < LINKS; l++) {
            const q = partners[(Math.round((i / POD) * PART) + l - 1 + PART) % PART];
            pd.w.h.position.toArray(L.arr, (i * LINKS + l) * 6);
            q.toArray(L.arr, (i * LINKS + l) * 6 + 3);
          }
        });
        L.dirty();
        linkMat.opacity = 0.35 * kLinks;
        partMat.opacity = 0.2 + 0.6 * kLinks;
        discMat.opacity = 0.12 + 0.3 * kRew;
        discPts.rotation.y = t * 0.05;
        drops.forEach((d, j) => {
          const f = (t * 0.35 + d.o) % 1, a = d.a + t * 0.05;
          end.set(Math.cos(a) * d.r, -1.35, Math.sin(a) * d.r);
          tmp.copy(pods[d.pod].w.h.position).lerp(end, f);
          tmp.y += Math.sin(f * Math.PI) * 0.4;
          tmp.toArray(Tk.arr, j * 3);
        });
        Tk.dirty();
        tokMat.opacity = kRew;
        g.rotation.y = Math.sin(t * 0.2) * 0.1;
      },
    };
  },

  /* Cooperalfa · centralised logistics. Chaotic branch-to-branch freight collapses into hub-and-spoke
     routes from one depot; trucks run the routes, and the ring around the map (the freight bill)
     closes 20% shorter. */
  routes(scene, camera, kit) {
    camera.position.set(0, 7.2, 7.6);
    camera.lookAt(0, -0.2, 0);
    const g = new Group();
    scene.add(g);
    const R = rng(31), B = 150, SEG = 10;
    const br = Array.from({ length: B }, () => {
      const r = 0.7 + Math.sqrt(R()) * 2.9, a = R() * Math.PI * 2;
      return { a, v: new Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.85), h: 0.25 + r * 0.2 };
    }).sort((p, q) => p.a - q.a);
    const bez = (b: (typeof br)[number], f: number, out: Vector3) => {
      const m = 2 * (1 - f) * f, k = m * 0.5 + f * f;
      return out.set(b.v.x * k, b.h * m, b.v.z * k);
    };

    // Before: point-to-point freight, every branch shipping to every other.
    const CH = 80, Ch = buf(CH * 2), chaosMat = kit.line(0);
    for (let i = 0; i < CH; i++) {
      br[Math.floor(R() * B)].v.toArray(Ch.arr, i * 6);
      br[Math.floor(R() * B)].v.toArray(Ch.arr, i * 6 + 3);
    }
    g.add(new LineSegments(Ch.geo, chaosMat));

    // After: every branch served from the depot.
    const A = buf(B * SEG * 2), tmp = new Vector3(), tmp2 = new Vector3();
    br.forEach((b, n) => {
      for (let s = 0; s < SEG; s++) {
        bez(b, s / SEG, tmp).toArray(A.arr, (n * SEG + s) * 6);
        bez(b, (s + 1) / SEG, tmp).toArray(A.arr, (n * SEG + s) * 6 + 3);
      }
    });
    const hubMat = kit.line(0.4, true);
    g.add(new LineSegments(A.geo, hubMat));
    const D = buf(B), Rr = buf(B);
    br.forEach((b, n) => {
      b.v.toArray(D.arr, n * 3);
      b.v.toArray(Rr.arr, n * 3);
    });
    g.add(new Points(D.geo, kit.pts(2.5, 0.45)), new Points(Rr.geo, kit.pts(4, 1, true)));
    const depotMat = kit.pts(11, 1, true);
    g.add(new Points(buf(1).geo, depotMat));

    // The freight bill: a full ink ring, and an accent ring that closes 20% short.
    const RS = 96, ringPts = (rx: number, rz: number) => {
      const L = buf(RS * 2);
      for (let i = 0; i < RS; i++) {
        const a0 = (i / RS) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / RS) * Math.PI * 2 - Math.PI / 2;
        L.arr.set([Math.cos(a0) * rx, 0, Math.sin(a0) * rz, Math.cos(a1) * rx, 0, Math.sin(a1) * rz], i * 6);
      }
      return L;
    };
    g.add(new LineSegments(ringPts(4.0, 3.45).geo, kit.line(0.1)));
    const bill = ringPts(4.0, 3.45), billMat = kit.line(0, true);
    g.add(new LineSegments(bill.geo, billMat));

    // Trucks: short dashes running out to branches and back.
    const TR = 28, Tk = buf(TR * 2), truckMat = kit.line(0);
    g.add(new LineSegments(Tk.geo, truckMat));

    // Captions (fixed, while the map turns): the old point-to-point freight, which fades as the hub
    // takes over, the hub itself, the branches it serves, and the freight bill closing short.
    const anchors = [
      anchor3(scene, 1.7, 0, 1.7),
      anchor3(scene, 0, 0.35, 0, true),
      anchor3(scene, -2.1, 0, 2.1),
      anchor3(scene, 0.4, 0.1, -3.7, true),
    ];
    const labelAlpha = [0, 0, 0, 0];

    return {
      iso: { r: 4.1, target: [0, 0.2, 0] },
      anchors,
      labelAlpha,
      update(t, p) {
        const kHub = ease(seg(p, 0.12, 0.7));
        labelAlpha[0] = 0.9 * (1 - ease(seg(p, 0.2, 0.6)));
        labelAlpha[1] = cap(ease(seg(p, 0.1, 0.4)));
        labelAlpha[2] = cap(kHub);
        labelAlpha[3] = cap(ease(seg(p, 0.55, 0.9)));
        const reached = Math.floor(B * kHub);
        chaosMat.opacity = 0.32 * (1 - ease(seg(p, 0.2, 0.6)));
        A.geo.setDrawRange(0, reached * SEG * 2);
        Rr.geo.setDrawRange(0, reached);
        depotMat.size = 9 + 2.5 * Math.sin(t * 2.4) * kHub;
        billMat.opacity = 0.75 * ease(seg(p, 0.3, 0.6));
        bill.geo.setDrawRange(0, Math.round(RS * (1 - 0.2 * ease(seg(p, 0.55, 0.9)))) * 2);
        for (let j = 0; j < TR; j++) {
          const idx = (j * 37) % B;
          if (idx < reached) {
            const f = (t * 0.2 + j / TR) % 2, u = f > 1 ? 2 - f : f;
            bez(br[idx], u, tmp).toArray(Tk.arr, j * 6);
            bez(br[idx], Math.max(0, u - 0.06), tmp2).toArray(Tk.arr, j * 6 + 3);
          } else Tk.arr.set([0, 0, 0, 0, 0, 0], j * 6);
        }
        Tk.dirty();
        truckMat.opacity = 0.95 * kHub;
        g.rotation.y = t * 0.05;
      },
    };
  },

  /* Rotesma · production tracking. Items move along a serpentine production line through tracking
     gates; each gate flashes as an item passes, and the BI bars behind the line rise with the data. */
  factory(scene, camera, kit) {
    camera.position.set(5.3, 4.7, 6.1);
    camera.lookAt(0, 0.45, 0);
    const g = new Group();
    scene.add(g);
    const half = 2.4, F = buf(28);
    for (let i = 0; i < 7; i++) {
      const c = -half + i * ((2 * half) / 6);
      F.arr.set([c, 0, -half, c, 0, half], i * 6);
      F.arr.set([-half, 0, c, half, 0, c], (i + 7) * 6);
    }
    g.add(new LineSegments(F.geo, kit.line(0.08)));

    // The line: three runs joined by U-turns.
    const W = 1.7, rows = [-1.3, 0, 1.3];
    const way: Vector3[] = [];
    rows.forEach((z, i) => {
      const l2r = i % 2 === 0;
      way.push(new Vector3(l2r ? -W : W, 0.02, z), new Vector3(l2r ? W : -W, 0.02, z));
      if (i < rows.length - 1) {
        const x = l2r ? W : -W, sgn = l2r ? 1 : -1;
        arc(new Vector3(x, 0.02, z), new Vector3(x + sgn * 0.9, 0.02, z + 0.65), new Vector3(x, 0.02, rows[i + 1]), 10)
          .slice(1, -1)
          .forEach((v) => way.push(v));
      }
    });
    const lineSegs = way.length - 1, LN = buf(lineSegs * 2);
    for (let i = 0; i < lineSegs; i++) {
      way[i].toArray(LN.arr, i * 6);
      way[i + 1].toArray(LN.arr, i * 6 + 3);
    }
    g.add(new LineSegments(LN.geo, kit.line(0.85, true)));
    const along = polyline(way);

    // Tracking gates, square frames standing across the line.
    const GATES = [0.12, 0.3, 0.5, 0.7, 0.88];
    const frame = buf(4 * 2);
    frame.arr.set([-0.32, 0, 0, -0.32, 0.62, 0, -0.32, 0.62, 0, 0.32, 0.62, 0, 0.32, 0.62, 0, 0.32, 0, 0, 0.32, 0, 0, -0.32, 0, 0]);
    const a = new Vector3(), b = new Vector3();
    const gates = GATES.map((u) => {
      along(u, a);
      along(Math.min(1, u + 0.01), b);
      const dim = kit.line(0.4), acc = kit.line(0, true);
      const gr = new Group();
      gr.add(new LineSegments(frame.geo, dim), new LineSegments(frame.geo, acc));
      gr.position.copy(a);
      gr.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      g.add(gr);
      return { u, gr, dim, acc, flash: 0 };
    });

    // BI bars along the back, one per gate.
    const box = new BoxGeometry(0.32, 1, 0.32);
    box.translate(0, 0.5, 0);
    const barGeo = new EdgesGeometry(box);
    const bars = gates.map((_, i) => {
      const w = dual(kit, barGeo, 0.45);
      w.h.position.set(-1.6 + i * 0.8, 0, -2.25);
      g.add(w.h);
      return { w, h: 0.7 + 1.9 * (0.5 + 0.5 * Math.sin(i * 1.3 + 0.6)) };
    });

    // Captions: the line, a tracking gate, and the BI report its data feeds.
    const anchors = [
      anchor3(g, way[way.length - 1].x, 0, way[way.length - 1].z + 0.35),
      anchor3(gates[2].gr, 0, 0.8, 0, true),
      anchor3(g, bars[4].w.h.position.x, bars[4].h + 0.15, bars[4].w.h.position.z, true),
    ];
    const labelAlpha = [0, 0, 0];

    const IT = 12, itemGeo = new EdgesGeometry(new BoxGeometry(0.22, 0.22, 0.22));
    const items = Array.from({ length: IT }, (_, j) => {
      const m = kit.line(0);
      const o = new LineSegments(itemGeo, m);
      g.add(o);
      return { o, m, off: j / IT };
    });

    return {
      iso: { r: 3.2, target: [0, 1.0, 0] },
      anchors,
      labelAlpha,
      update(t, p) {
        const kLine = ease(seg(p, 0, 0.35));
        const kGate = ease(seg(p, 0.25, 0.55));
        const kBars = ease(seg(p, 0.5, 0.92));
        labelAlpha[0] = cap(kLine);
        labelAlpha[1] = cap(kGate);
        labelAlpha[2] = cap(kBars);
        LN.geo.setDrawRange(0, Math.round(lineSegs * kLine) * 2);
        gates.forEach((gt) => (gt.flash *= 0.9));
        items.forEach((it) => {
          const u = (t * 0.045 + it.off) % 1;
          along(u, a);
          it.o.position.set(a.x, a.y + 0.13, a.z);
          it.o.rotation.y = t * 0.8 + it.off * 6;
          const edge = Math.min(1, u / 0.05, (1 - u) / 0.05);
          it.m.opacity = 0.75 * edge * (u < kLine ? 1 : 0);
          gates.forEach((gt) => {
            if (Math.abs(u - gt.u) < 0.006 && kGate > 0) gt.flash = 1;
          });
        });
        gates.forEach((gt, i) => {
          gt.dim.opacity = 0.35 * kGate;
          gt.acc.opacity = kGate * gt.flash;
          const bar = bars[i];
          bar.w.h.scale.y = Math.max(0.001, bar.h * kBars * (0.94 + 0.06 * gt.flash));
          bar.w.acc.opacity = Math.min(1, 0.25 * kBars + 0.75 * gt.flash * kBars);
          bar.w.dim.opacity = 0.45 * (1 - gt.flash * kBars);
        });
        g.rotation.y = Math.sin(t * 0.2) * 0.15;
      },
    };
  },

  /* AI · Shippo: a factory line. A Claude-powered harness (the turbine above) drives the agent stations:
     agents build each carrier spec, agents validate it in an isolated container (sending some work
     back), a person approves at the gate, and it lands as a recipe on the platform. */
  agents(scene, _camera, kit) {
    const g = new Group();
    scene.add(g);
    const X = [-4.8, -2.4, 0, 2.4, 4.8], Y = 0, EX = (X[1] + X[2]) / 2, EY = 1.75;

    const spec = page(kit, 0.95, 1.2, 4);
    spec.h.position.set(X[0], Y, 0);

    const builder = dual(kit, new EdgesGeometry(new IcosahedronGeometry(0.55, 0)), 0.55);
    builder.h.position.set(X[1], Y, 0);
    const O = buf(3), orbitMat = kit.pts(4, 0, true);

    const box = dual(kit, new EdgesGeometry(new BoxGeometry(1.25, 1.25, 1.25)), 0.4);
    box.h.position.set(X[2], Y, 0);
    const tester = dual(kit, new EdgesGeometry(new IcosahedronGeometry(0.3, 0)), 0.6);
    box.h.add(tester.h);

    // The human gate: a doorway with a person over it; the check lights while work waits for approval.
    const gate = dual(kit, segs([[-0.42, -0.62], [-0.42, 0.62], [-0.42, 0.62], [0.42, 0.62], [0.42, 0.62], [0.42, -0.62]]), 0.55);
    gate.h.position.set(X[3], Y, 0);
    const head = Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * 6.283) * 0.13, 1.12 + Math.sin((i / 16) * 6.283) * 0.13]);
    const shoulders = arc(new Vector3(-0.27, 0.78, 0), new Vector3(0, 1.08, 0), new Vector3(0.27, 0.78, 0), 10).map((v) => [v.x, v.y]);
    const person = dual(kit, segs([...head.flatMap((pt, i) => [pt, head[(i + 1) % 16]]), ...shoulders.slice(1).flatMap((pt, i) => [shoulders[i], pt])]), 0.5);
    gate.h.add(person.h);
    const ok = check(kit, 0.38);
    ok.obj.position.set(X[3] + 0.52, Y + 1.05, 0);

    const slabs = [-0.34, 0, 0.34].map((dy) => {
      const s = dual(kit, new EdgesGeometry(new BoxGeometry(1.2, 0.16, 0.8)), 0.5);
      s.h.position.set(X[4], Y + dy, 0);
      s.h.rotation.x = 0.35;
      return s;
    });

    // The engine: a Claude-powered harness spinning above the agent stations, driving both.
    const engine = new Group();
    engine.position.set(EX, EY, 0);
    engine.rotation.x = 0.5;
    const turbine = dual(kit, new EdgesGeometry(new CylinderGeometry(0.75, 0.75, 0.28, 14, 1, true)), 0.45);
    const core = dual(kit, new EdgesGeometry(new OctahedronGeometry(0.26, 0)), 0.5);
    engine.add(turbine.h, core.h);
    g.add(spec.h, builder.h, box.h, gate.h, ok.obj, engine, new Points(O.geo, orbitMat), ...slabs.map((s) => s.h));

    // Drive shafts: dotted arcs from the engine down into each agent station, with power running down them.
    const shafts = [
      arc(new Vector3(EX - 0.45, EY - 0.3, 0), new Vector3(X[1] + 0.05, EY - 0.2, 0), new Vector3(X[1], Y + 0.68, 0), 14),
      arc(new Vector3(EX + 0.45, EY - 0.3, 0), new Vector3(X[2] - 0.05, EY - 0.2, 0), new Vector3(X[2], Y + 0.85, 0), 14),
    ];
    const Sh = buf(shafts[0].length + shafts[1].length);
    [...shafts[0], ...shafts[1]].forEach((v, i) => v.toArray(Sh.arr, i * 3));
    const shaftMat = kit.pts(2.5, 0, true);
    const shaftAlong = shafts.map((s) => polyline(s));
    const Pw = buf(4), powerMat = kit.pts(5, 0, true);
    g.add(new Points(Sh.geo, shaftMat), new Points(Pw.geo, powerMat));

    // Links between stations grow left to right.
    const r = [0.55, 0.62, 0.72, 0.45, 0.68];
    const links = buf(8), linkMat = kit.line(0.55, true);
    g.add(new LineSegments(links.geo, linkMat));

    // Work packets: half go straight through, half are sent back once by validation. All of them
    // pause at the gate for a person to approve.
    const straight = polyline([new Vector3(X[0], Y, 0), new Vector3(X[4], Y, 0)]);
    const retry = polyline([new Vector3(X[0], Y, 0), new Vector3(X[2], Y, 0), new Vector3(X[1], Y, 0), new Vector3(X[4], Y, 0)]);
    const gateAt = [(X[3] - X[0]) / (X[4] - X[0]), (X[2] - X[0] + (X[2] - X[1]) + (X[3] - X[1])) / (X[2] - X[0] + (X[2] - X[1]) + (X[4] - X[1]))];
    const hold = (s: number, gf: number) => (s < 0.6 ? (s / 0.6) * gf : s < 0.7 ? gf : gf + ((s - 0.7) / 0.3) * (1 - gf));
    const K = 6, Pk = buf(K), pkMat = kit.pts(5, 0, true);
    g.add(new Points(Pk.geo, pkMat));
    const tmp = new Vector3();

    // Labels stagger so neighbours never collide: two rows under the line, and the gate's over the person.
    const anchors = [
      anchorAt(g, X[0], Y - 0.82),
      anchorAt(g, X[1], Y - 1.5),
      anchorAt(g, X[2], Y - 0.95),
      anchorAt(g, X[3], Y + 1.4, true),
      anchorAt(g, X[4], Y - 0.82),
      anchorAt(g, EX, EY + 0.62, true),
    ];
    const labelAlpha = [0, 0, 0, 0, 0, 0];
    const nodes = [spec, builder, box, gate, slabs[1]];

    return {
      anchors,
      labelAlpha,
      update(t, p, inst) {
        fitWidth(inst.camera, 11.8, 6, 0.8, 0.45);
        const k = X.map((_, i) => ease(seg(p, 0.02 + i * 0.12, 0.22 + i * 0.12)));
        const kE = ease(seg(p, 0.08, 0.28));
        nodes.forEach((n, i) => {
          n.h.scale.setScalar(lerp(0.78, 1, k[i]));
          n.dim.opacity = 0.16 + 0.34 * k[i];
          n.acc.opacity = (i === 0 ? 0.35 : 0.9) * k[i];
          labelAlpha[i] = 0.3 + 0.7 * k[i];
        });
        labelAlpha[5] = 0.3 + 0.7 * kE;
        slabs.forEach((s, j) => {
          s.h.scale.setScalar(lerp(0.78, 1, k[4]));
          s.h.position.y = Y + (j - 1) * 0.34 * lerp(2.2, 1, k[4]);
          s.dim.opacity = 0.16 + 0.34 * k[4];
          s.acc.opacity = 0.9 * k[4];
        });
        spec.text.opacity = 0.15 + 0.35 * k[0];
        tester.acc.opacity = 0.9 * k[2];
        person.dim.opacity = 0.15 + 0.35 * k[3];

        engine.scale.setScalar(lerp(0.7, 1, kE));
        turbine.h.rotation.y = t * 1.4;
        core.h.rotation.set(t * 0.6, -t * 0.9, 0);
        turbine.dim.opacity = 0.12 + 0.33 * kE;
        turbine.acc.opacity = 0.85 * kE;
        core.dim.opacity = 0.15 + 0.35 * kE;
        core.acc.opacity = 0.9 * kE;
        const kShaft = ease(seg(p, 0.3, 0.5));
        shaftMat.opacity = 0.6 * kShaft;
        for (let j = 0; j < 4; j++) shaftAlong[j % 2]((t * 0.45 + (j < 2 ? 0 : 0.5)) % 1, tmp).toArray(Pw.arr, j * 3);
        Pw.dirty();
        powerMat.opacity = kShaft;

        for (let i = 0; i < 4; i++) {
          const a = X[i] + r[i], b = X[i + 1] - r[i + 1], f = ease(seg(p, 0.12 + i * 0.12, 0.28 + i * 0.12));
          links.arr.set([a, Y, 0, lerp(a, b, f), Y, 0], i * 6);
        }
        links.dirty();

        builder.h.rotation.set(t * 0.35, t * 0.55, 0);
        tester.h.rotation.set(-t * 0.5, t * 0.4, 0);
        box.h.rotation.set(0.32, 0.6 + Math.sin(t * 0.4) * 0.15, 0);
        for (let j = 0; j < 3; j++) {
          const a = t * 1.3 + (j * Math.PI * 2) / 3;
          O.arr.set([X[1] + Math.cos(a) * 0.95, Y + Math.sin(a) * 0.32, Math.sin(a) * 0.6], j * 3);
        }
        O.dirty();
        orbitMat.opacity = 0.9 * k[1];

        let waiting = 0;
        for (let j = 0; j < K; j++) {
          const s = (t * 0.09 + j / K) % 1, path = j % 2;
          if (s >= 0.6 && s < 0.7) waiting = Math.max(waiting, Math.sin(((s - 0.6) / 0.1) * Math.PI));
          (path ? retry : straight)(hold(s, gateAt[path]), tmp).toArray(Pk.arr, j * 3);
        }
        Pk.dirty();
        const kRun = ease(seg(p, 0.66, 0.86));
        pkMat.opacity = kRun;
        ok.mat.opacity = kRun * (0.25 + 0.75 * waiting);
        gate.acc.opacity = 0.9 * k[3] * (0.55 + 0.45 * waiting * kRun);

        g.rotation.set(0.05, Math.sin(t * 0.3) * 0.07, 0);
      },
    };
  },

  /* AI · Loadsmart: an LLM reads an EDI X12 spec and writes a Python translator once (the code drops down
     a dotted path). From then on, raw X12 business transactions run through that deterministic translator and leave
     as clean, canonical JSON. */
  translators(scene, _camera, kit) {
    const g = new Group();
    scene.add(g);
    const X = [-4.2, -1.4, 1.4, 4.2], Y = -0.35, LY = 1.05;

    // Raw X12 business transactions: a stack of segment-dense pages.
    const mail = page(kit, 0.8, 1.0, 5);
    mail.h.position.set(X[0], Y, 0);
    const back = dual(kit, new EdgesGeometry(new BoxGeometry(0.8, 1.0, 0.05)), 0.3);
    back.h.position.set(0.12, 0.1, -0.12);
    mail.h.add(back.h);
    const flapMat = mail.text;

    // The X12 spec the LLM reads, with its feed into the model.
    const spec = page(kit, 0.85, 1.05, 4);
    spec.h.position.set(X[0], LY, 0);
    const feedMat = kit.pts(2.5, 0, true);
    const FD = buf(5);
    for (let i = 0; i < 5; i++) FD.arr.set([lerp(X[0] + 0.5, X[1] - 0.58, i / 4), LY, 0], i * 3);

    const llm = dual(kit, new EdgesGeometry(new IcosahedronGeometry(0.5, 1)), 0.4);
    llm.h.position.set(X[1], LY, 0);

    const parser = dual(kit, new EdgesGeometry(new BoxGeometry(1.0, 1.0, 0.35)), 0.5);
    parser.h.position.set(X[2], Y, 0);
    const G = buf(9);
    for (let i = 0; i < 9; i++) G.arr.set([((i % 3) - 1) * 0.28, (Math.floor(i / 3) - 1) * 0.28, 0], i * 3);
    const gridMat = kit.pts(4, 0.35);
    const gridAcc = kit.pts(4, 0, true);
    parser.h.add(new Points(G.geo, gridMat), new Points(G.geo, gridAcc));

    // Canonical JSON: a page framed by braces.
    const quote = page(kit, 0.85, 1.1, 3);
    quote.h.position.set(X[3], Y, 0);
    const brace = (d: number) => [[0.1 * d, 0.5], [0, 0.44], [0, 0.44], [0, 0.08], [0, 0.08], [-0.08 * d, 0], [-0.08 * d, 0], [0, -0.08], [0, -0.08], [0, -0.44], [0, -0.44], [0.1 * d, -0.5]];
    const braces = dual(kit, segs([...brace(1).map(([x, y]) => [x - 0.62, y]), ...brace(-1).map(([x, y]) => [x + 0.62, y])]), 0.4);
    quote.h.add(braces.h);
    const ok = check(kit, 0.36);
    ok.obj.position.set(X[3] + 0.5, Y + 0.68, 0);
    g.add(mail.h, spec.h, new Points(FD.geo, feedMat), llm.h, parser.h, quote.h, ok.obj);

    // The stream line, and the accent stretch that only exists once the parser does.
    const S = buf(4);
    S.arr.set([X[0] + 0.62, Y, 0, X[2] - 0.55, Y, 0, X[2] + 0.55, Y, 0, X[3] - 0.5, Y, 0]);
    const rawLine = new LineSegments(S.geo, kit.line(0.14));
    rawLine.geometry.setDrawRange(0, 2);
    const S2 = buf(2);
    const cleanLine = new LineSegments(S2.geo, kit.line(0.6, true));
    g.add(rawLine, cleanLine);

    // The LLM's one-off write: a dotted path from the model down into the parser, and the code packet on it.
    const drop = arc(new Vector3(X[1] + 0.45, LY - 0.2, 0), new Vector3(X[2] - 0.2, LY + 0.25, 0), new Vector3(X[2], Y + 0.55, 0), 16);
    const D = buf(drop.length);
    drop.forEach((v, i) => v.toArray(D.arr, i * 3));
    const dropMat = kit.pts(2.5, 0, true);
    const along = polyline(drop);
    const C = buf(1), codeMat = kit.pts(8, 0, true);
    g.add(new Points(D.geo, dropMat), new Points(C.geo, codeMat));

    // Emails: jittery ink points before the parser, aligned accent points after it.
    const R = rng(41), P = 34;
    const parts = Array.from({ length: P }, () => ({ ph: R() * 6.28, a: 0.25 + R() * 0.35, w: 1.5 + R() * 2 }));
    const Raw = buf(P), Clean = buf(P);
    const rawMat = kit.pts(3, 0), cleanMat = kit.pts(3.5, 0, true);
    g.add(new Points(Raw.geo, rawMat), new Points(Clean.geo, cleanMat));
    const tmp = new Vector3();

    const anchors = [
      anchorAt(g, X[0], LY + 0.68, true),
      anchorAt(g, X[1], LY + 0.75, true),
      anchorAt(g, X[0], Y - 0.75),
      anchorAt(g, X[2], Y - 0.75),
      anchorAt(g, X[3], Y - 0.82),
    ];
    const labelAlpha = [0, 0, 0, 0, 0];

    return {
      anchors,
      labelAlpha,
      update(t, p, inst) {
        fitWidth(inst.camera, 10.9, 6, 0.7, 0.35);
        const kMail = ease(seg(p, 0.02, 0.2));
        const kLlm = ease(seg(p, 0.16, 0.36));
        const kCode = ease(seg(p, 0.36, 0.56));
        const kParse = ease(seg(p, 0.52, 0.66));
        const kOut = ease(seg(p, 0.62, 0.84));

        const kSpec = ease(seg(p, 0.02, 0.18));
        spec.dim.opacity = 0.16 + 0.34 * kSpec;
        spec.acc.opacity = 0.35 * kSpec;
        spec.text.opacity = 0.15 + 0.3 * kSpec;
        feedMat.opacity = 0.7 * kLlm * (1 - 0.6 * kParse);
        mail.dim.opacity = 0.16 + 0.39 * kMail;
        back.dim.opacity = 0.1 + 0.2 * kMail;
        flapMat.opacity = 0.15 + 0.3 * kMail;
        llm.dim.opacity = 0.12 + 0.28 * kLlm;
        llm.acc.opacity = 0.9 * kLlm;
        llm.h.scale.setScalar(lerp(0.75, 1, kLlm) * (1 + 0.04 * Math.sin(t * 3) * kLlm));
        llm.h.rotation.set(t * 0.3, t * 0.5, 0);
        parser.dim.opacity = 0.2 + 0.3 * (1 - kParse);
        parser.acc.opacity = 0.9 * kParse;
        gridAcc.opacity = kParse;
        parser.h.rotation.set(0.25, 0.5 + Math.sin(t * 0.35) * 0.12, 0);
        quote.dim.opacity = 0.16 + 0.34 * kOut;
        quote.acc.opacity = 0.9 * kOut;
        quote.text.opacity = 0.15 + 0.3 * kOut;
        braces.dim.opacity = 0.15 + 0.25 * kOut;
        braces.acc.opacity = 0.9 * kOut;
        ok.mat.opacity = ease(seg(p, 0.8, 0.95)) * (0.75 + 0.25 * Math.sin(t * 2.4));
        labelAlpha[0] = 0.3 + 0.7 * kSpec;
        labelAlpha[1] = 0.3 + 0.7 * kLlm;
        labelAlpha[2] = 0.3 + 0.7 * kMail;
        labelAlpha[3] = 0.3 + 0.7 * kParse;
        labelAlpha[4] = 0.3 + 0.7 * kOut;

        dropMat.opacity = 0.7 * kLlm * (1 - 0.6 * kParse);
        along(kCode, tmp).toArray(C.arr, 0);
        C.dirty();
        codeMat.opacity = kCode > 0 && kCode < 1 ? 1 : 0;

        const a = X[2] + 0.55, b = X[3] - 0.5;
        S2.arr.set([a, Y, 0, lerp(a, b, kOut), Y, 0]);
        S2.dirty();

        // Each email moves left to right; it is raw before the parser, clean after (if the parser exists).
        for (let j = 0; j < P; j++) {
          const q = parts[j], x = lerp(X[0], X[3], (t * 0.07 + j / P) % 1);
          const before = x < X[2];
          if (before || kOut === 0) {
            const settle = before ? clamp((X[2] - x) / 1.2) : 0;
            Raw.arr.set([x, Y + Math.sin(t * q.w + q.ph) * q.a * settle, Math.cos(t * q.w * 0.7 + q.ph) * q.a * settle], j * 3);
            Clean.arr.set([0, 0, -999], j * 3);
          } else {
            Raw.arr.set([0, 0, -999], j * 3);
            Clean.arr.set([x, Y, 0], j * 3);
          }
          if (!before && x > lerp(a, b, kOut)) Clean.arr.set([0, 0, -999], j * 3);
        }
        Raw.dirty();
        Clean.dirty();
        rawMat.opacity = 0.7 * kMail;
        cleanMat.opacity = kOut;

        g.rotation.set(0.05, Math.sin(t * 0.3) * 0.07, 0);
      },
    };
  },
  /* Metrics: each tile's sparkline as a small isometric bar chart. One canvas lies over the whole metrics
     row and draws in pixels, placing each chart on its tile's slot every frame, so four charts share one
     WebGL context and follow the tiles however the grid wraps. */
  metrics(scene, _camera, kit, ctx) {
    const unit = new BoxGeometry(1, 1, 1);
    unit.translate(0, 0.5, 0);
    const unitBox = new EdgesGeometry(unit);
    const BW = 0.9, PITCH = 1.3;
    const charts = ctx.data.map((vals) => {
      const g = new Group();
      // True isometric: tilt toward the viewer, then turn 45° so the chart climbs up and to the right.
      g.rotation.set(0.6155, Math.PI / 4, 0, 'XYZ');
      const inner = new Group();
      g.add(inner);
      scene.add(g);
      const n = vals.length, L = (n - 1) * PITCH;
      const lo = Math.min(...vals), hi = Math.max(...vals);
      const heights = vals.map((v) => 0.45 + 1.8 * (hi === lo ? 0.55 : (v - lo) / (hi - lo)));
      const bars = heights.map((_, i) => {
        const b = dual(kit, unitBox, 0.45);
        b.h.position.set(i * PITCH - L / 2, 0, 0);
        inner.add(b.h);
        return b;
      });
      // A floor outline under the bars, and the sparkline itself running across their tops.
      const F = buf(8), e = L / 2 + 0.8;
      F.arr.set([-e, 0, -0.8, e, 0, -0.8, e, 0, -0.8, e, 0, 0.8, e, 0, 0.8, -e, 0, 0.8, -e, 0, 0.8, -e, 0, -0.8]);
      const floorMat = kit.line(0);
      const T = buf(2 * (n - 1)), topMat = kit.line(0, true);
      const Dot = buf(1), dotMat = kit.pts(5, 0, true);
      inner.add(new LineSegments(F.geo, floorMat), new LineSegments(T.geo, topMat), new Points(Dot.geo, dotMat));
      return { g, inner, bars, heights, n, L, T, topMat, floorMat, Dot, dotMat };
    });

    return {
      pixels: true,
      // The headline numbers should land fast: a short build that follows closely, then a longer hold.
      cycle: { build: 1.3, hold: 6.3 },
      follow: 14,
      update(t, p, inst) {
        const c = inst.canvas.getBoundingClientRect();
        charts.forEach((ch, i) => {
          const slot = ctx.slots[i];
          if (!slot) return;
          const r = slot.getBoundingClientRect();
          // The chart spans about 9 × 6.6 world units; its visual centre sits ~0.9 above its floor's middle.
          const s = Math.min(r.width / 9, r.height / 6.6);
          ch.g.position.set(r.left - c.left + r.width / 2, -(r.top - c.top + r.height / 2) - 0.9 * s, 0);
          ch.g.scale.setScalar(s);

          const k = ch.heights.map((_, j) => ease(seg(p, 0.04 + j * 0.06, 0.34 + j * 0.06)));
          // A highlight sweeps along the bars once they are built.
          const sweep = (t * 1.6) % (ch.n + 3);
          ch.bars.forEach((b, j) => {
            const hgt = Math.max(0.02, ch.heights[j] * k[j]);
            b.h.scale.set(BW, hgt, BW);
            const glow = Math.max(0, 1 - Math.abs(sweep - j) / 1.4);
            b.dim.opacity = 0.14 + 0.3 * k[j];
            b.acc.opacity = k[j] * (0.35 + 0.55 * glow + (j === ch.n - 1 ? 0.3 : 0));
            const y = hgt;
            if (j > 0) {
              const x0 = (j - 1) * PITCH - ch.L / 2, y0 = Math.max(0.02, ch.heights[j - 1] * k[j - 1]);
              ch.T.arr.set([x0, y0, 0, j * PITCH - ch.L / 2, y, 0], (j - 1) * 6);
            }
          });
          ch.T.dirty();
          ch.topMat.opacity = 0.9 * ease(seg(p, 0.3, 0.8));
          ch.floorMat.opacity = 0.35 * ease(seg(p, 0, 0.2));
          const last = ch.n - 1;
          ch.Dot.arr.set([last * PITCH - ch.L / 2, Math.max(0.02, ch.heights[last] * k[last]), 0], 0);
          ch.Dot.dirty();
          ch.dotMat.opacity = k[last] * (0.7 + 0.3 * Math.sin(t * 3));
        });
      },
    };
  },

};

const instances: Instance[] = [];
// Dev only: lets the browser console inspect live scenes (stripped from production builds).
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __scenes: Instance[] }).__scenes = instances;
const projected = new Vector3();
let running = false;

function replayInstance(I: Instance) {
  I.p = 0;
  I.waiting = false;
  I.speed = SPEED_FROM;
  I.loopStart = performance.now();
  if (I.mode === 'play') I.mode = 'scroll';
}

/** Restart every looping scene's build cycle from nothing. */
export function replayAllScenes() {
  instances.forEach((I) => {
    if (I.mode !== 'static') replayInstance(I);
  });
}

let lastFrame = 0;

function frame(now: number) {
  const dt = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 1 / 60;
  lastFrame = now;
  const follow = 1 - Math.exp(-dt * FOLLOW_RATE);
  for (const I of instances) {
    const fol = I.api.follow ? 1 - Math.exp(-dt * I.api.follow) : follow;
    if (!I.visible) continue;
    const c = I.canvas, w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) continue;
    if (w !== I.w || h !== I.h) {
      I.renderer.setSize(w, h, false);
      const aspect = w / h;
      if (I.camera instanceof PerspectiveCamera) I.camera.aspect = aspect;
      else if (I.api.pixels) {
        I.camera.left = 0;
        I.camera.right = w;
        I.camera.top = 0;
        I.camera.bottom = -h;
      } else {
        // Fit the content radius into the frame's shorter side; the canvas around it is just bleed.
        const fw = I.frame.clientWidth || w, fh = I.frame.clientHeight || h;
        const halfH = ((I.api.iso?.r ?? 4) * h) / Math.min(fw, fh);
        I.camera.top = halfH;
        I.camera.bottom = -halfH;
        I.camera.left = -halfH * aspect;
        I.camera.right = halfH * aspect;
      }
      I.camera.updateProjectionMatrix();
      I.w = w;
      I.h = h;
    }
    if (I.mode === 'scroll' || I.mode === 'play') {
      const f = screenPos(c);
      I.fade = scrollFade(f);
      if (I.zoom) {
        const z = I.zoom.base * (1 - I.zoom.swing / 2 + I.zoom.swing * centredness(f));
        if (Math.abs(z - I.camera.zoom) > 1e-4) {
          I.camera.zoom = z;
          I.camera.updateProjectionMatrix();
        }
      }
      c.style.opacity = I.fade.toFixed(3);
      if (I.fade < 0.01) I.armed = true;
      else if (I.armed) {
        // Back on screen (still nearly transparent): reset quietly and wait to be seen.
        I.armed = false;
        I.waiting = true;
        I.p = 0;
        I.speed = SPEED_FROM;
      }
      if (I.waiting && I.fade >= START_AT) {
        I.waiting = false;
        I.loopStart = now;
      }
    }
    if (I.mode === 'scroll' || I.mode === 'loop') I.target = I.waiting ? 0 : cycleAt((now - I.loopStart) / 1000, I.cycle);
    else if (I.mode === 'play' || I.mode === 'static') I.target = 1;
    I.p += (I.target - I.p) * fol;
    I.speed += (1 - I.speed) * (1 - Math.exp(-dt * SPEED_RATE));
    I.clock += dt * I.speed;
    I.api.update(I.clock, I.p, I);
    I.renderer.render(I.scene, I.camera);
    I.onFrame?.(I.p, I.fade);
    if (I.labels && I.api.anchors) pinLabels(I, w, h);
  }
  if (instances.length) requestAnimationFrame(frame);
  else running = false;
}

/** Move each HTML label onto its anchor's projected screen position. */
function pinLabels(I: Instance, w: number, h: number) {
  const anchors = I.api.anchors!, alpha = I.api.labelAlpha;
  I.labels!.forEach((el, i) => {
    const a = anchors[i];
    if (!a) return;
    a.obj.getWorldPosition(projected).project(I.camera);
    const x = ((projected.x + 1) / 2) * w, y = ((1 - projected.y) / 2) * h;
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, ${a.above ? '-100%' : '0'})`;
    el.style.opacity = ((alpha ? alpha[i] : 1) * I.fade).toFixed(3);
  });
}

export function mountScene(
  kind: SceneKind,
  canvas: HTMLCanvasElement,
  opts: {
    accent?: string;
    mode?: SceneMode;
    labels?: HTMLElement[];
    zoom?: SceneZoom;
    iso?: boolean;
    /** Elements a pixel-space scene draws onto, with one data series each. */
    slots?: HTMLElement[];
    data?: number[][];
    onFrame?: (p: number, fade: number) => void;
  } = {},
): SceneHandle | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (err) {
    console.warn('WebGL unavailable; skipping scene', kind, err);
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera: Cam = opts.slots
    ? new OrthographicCamera(0, 1, 0, -1, -2000, 2000)
    : opts.iso
      ? new OrthographicCamera(-1, 1, 1, -1, 0.1, 200)
      : new PerspectiveCamera(35, 1, 0.1, 100);
  const kit = new Kit(opts.accent ?? '#7CF0C5');
  const I: Instance = {
    canvas, renderer, scene, camera,
    api: SCENES[kind](scene, camera, kit, { slots: opts.slots ?? [], data: opts.data ?? [] }),
    mode: opts.mode ?? 'scroll',
    p: 0, target: 0, visible: true, w: 0, h: 0,
    t0: performance.now(), loopStart: performance.now(), fade: 0, armed: true, waiting: false,
    clock: 0, speed: SPEED_FROM,
    pointer: { x: 0, y: 0, active: false },
    labels: opts.labels,
    zoom: opts.zoom,
    frame: canvas.closest<HTMLElement>('[data-scene-frame]') ?? canvas,
    onFrame: opts.onFrame,
    cycle: CYCLE,
  };
  I.cycle = { ...CYCLE, ...I.api.cycle };
  if (opts.iso) {
    // True isometric: looking down the (1, 1, 1) diagonal at the scene's chosen centre.
    const [x, y, z] = I.api.iso?.target ?? [0, 0, 0];
    camera.position.set(x + 30, y + 30, z + 30);
    camera.lookAt(x, y, z);
  }
  // Scroll scenes start transparent; the first frame sets their real opacity (no flash on load).
  if (I.mode === 'scroll') canvas.style.opacity = '0';
  if (opts.zoom) {
    camera.zoom = opts.zoom.base;
    camera.updateProjectionMatrix();
  }
  // Labels switch from their static fallback (a row of pills) to pinned mode only once WebGL is live.
  if (opts.labels || opts.slots) canvas.parentElement?.classList.add('is-live');
  if ('IntersectionObserver' in window) {
    I.io = new IntersectionObserver(
      (es) => {
        I.visible = es[es.length - 1].isIntersecting;
        // Leaving the screen resets the fade, so a jump back (e.g. a nav link) never flashes a stale frame.
        if (!I.visible && (I.mode === 'scroll' || I.mode === 'play')) {
          I.fade = 0;
          I.armed = true;
          canvas.style.opacity = '0';
          I.labels?.forEach((el) => (el.style.opacity = '0'));
        }
      },
      { rootMargin: '120px' },
    );
    I.io.observe(canvas);
  }
  instances.push(I);
  if (!running) {
    running = true;
    requestAnimationFrame(frame);
  }
  // Hover holds the scene fully built; leaving resumes the loop from its hold phase.
  const play = () => {
    if (I.mode === 'scroll') I.mode = 'play';
  };
  const setMode = (m: SceneMode) => {
    if (I.mode === 'play' && m === 'scroll') I.loopStart = performance.now() - CYCLE.build * 1000;
    I.mode = m;
  };

  return {
    setProgress: (p) => (I.target = clamp(p)),
    setMode,
    play,
    replay: () => replayInstance(I),
    setAccent: (hex) => kit.setAccent(hex),
    setPointer: (x, y, active = true) => {
      I.pointer.x = x;
      I.pointer.y = y;
      I.pointer.active = active;
    },
    pulse: (x, y) => I.api.pulse?.(x, y),
    dispose: () => {
      const k = instances.indexOf(I);
      if (k >= 0) instances.splice(k, 1);
      I.io?.disconnect();
      if (opts.labels || opts.slots) canvas.parentElement?.classList.remove('is-live');
      scene.traverse((o) => {
        if (o instanceof Mesh || o instanceof LineSegments || o instanceof Points) {
          o.geometry.dispose();
          (o.material as Material).dispose();
        }
      });
      renderer.dispose();
    },
  };
}
