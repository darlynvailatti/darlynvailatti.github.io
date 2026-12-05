/**
 * Small three.js scenes for the portfolio: one hero network and one scene per experience.
 *
 * mountScene(kind, canvas, { accent, mode }) returns a handle:
 *   mode 'scroll' – progress follows the canvas centre from 78% to 28% of the viewport
 *   mode 'manual' – progress set with setProgress()
 *   mode 'play'   – entered with play(): runs from the current progress to 1 over ~2s
 *   mode 'loop'   – ping-pong demo
 *   mode 'static' – progress pinned at 1
 * Scenes only render while their canvas is on screen and respect prefers-reduced-motion.
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  EdgesGeometry,
  Group,
  IcosahedronGeometry,
  LineBasicMaterial,
  LineSegments,
  Material,
  Mesh,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';

export type SceneKind = 'hero' | 'recipes' | 'broker' | 'services' | 'routes' | 'factory';
export type SceneMode = 'scroll' | 'manual' | 'play' | 'loop' | 'static';

export interface SceneHandle {
  setProgress(p: number): void;
  setMode(m: SceneMode): void;
  play(): void;
  replay(): void;
  setAccent(hex: string): void;
  setPointer(x: number, y: number): void;
  dispose(): void;
}

interface Instance {
  canvas: HTMLCanvasElement;
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  api: SceneApi;
  mode: SceneMode;
  p: number;
  target: number;
  visible: boolean;
  w: number;
  h: number;
  t0: number;
  playFrom: number;
  playStart: number;
  returnTo?: SceneMode;
  pointer: { x: number; y: number };
  io?: IntersectionObserver;
}

interface SceneApi {
  update(t: number, p: number, inst: Instance): void;
}

type SceneFactory = (scene: Scene, camera: PerspectiveCamera, kit: Kit) => SceneApi;

const INK = 0xe9ecf2;
const reduceMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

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

const SCENES: Record<SceneKind, SceneFactory> = {
  /* Hero: a living integration network; packets travel along edges. */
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
    const E = buf(edges.length * 2);
    edges.forEach(([a, b], n) => {
      nodes[a].toArray(E.arr, n * 6);
      nodes[b].toArray(E.arr, n * 6 + 3);
    });
    g.add(new LineSegments(E.geo, kit.line(0.13)));
    const P = buf(N);
    nodes.forEach((v, n) => v.toArray(P.arr, n * 3));
    g.add(new Points(P.geo, kit.pts(3, 0.5)));
    const H = buf(9);
    for (let i = 0; i < 9; i++) nodes[i * 8].toArray(H.arr, i * 3);
    const hubMat = kit.pts(7, 0.9, true);
    g.add(new Points(H.geo, hubMat));
    const K = 42;
    const packets = Array.from({ length: K }, () => ({ e: Math.floor(R() * edges.length), o: R(), sp: 0.18 + R() * 0.35, dir: R() < 0.5 }));
    const Q = buf(K);
    g.add(new Points(Q.geo, kit.pts(4, 1, true)));
    const tmp = new Vector3();
    let rx = 0, ry = 0;
    return {
      update(t, _p, inst) {
        rx += (inst.pointer.y * 0.18 - rx) * 0.05;
        ry += (inst.pointer.x * 0.35 - ry) * 0.05;
        g.rotation.set(rx, t * 0.04 + ry, 0);
        hubMat.size = 7 + Math.sin(t * 2) * 1.2;
        packets.forEach((q, n) => {
          const c = q.o + t * q.sp, f = c % 1;
          const [a, b] = edges[(q.e + Math.floor(c) * 13) % edges.length];
          tmp.copy(nodes[q.dir ? a : b]).lerp(nodes[q.dir ? b : a], f).toArray(Q.arr, n * 3);
        });
        Q.dirty();
      },
    };
  },

  /* Shippo: scattered legacy adapters snap into one recipe-driven pipeline. */
  recipes(scene, camera, kit) {
    camera.position.set(0, 0.8, 9.5);
    camera.lookAt(0, 0, 0);
    const g = new Group();
    scene.add(g);
    const R = rng(11);
    const geo = new EdgesGeometry(new BoxGeometry(1, 1, 1));
    const items = Array.from({ length: 6 }, (_, i) => {
      const w = dual(kit, geo, 0.5);
      g.add(w.h);
      return {
        w, i, ex: -3 + i * 1.2, d: i * 0.06,
        s: { x: (R() * 2 - 1) * 3.2, y: (R() * 2 - 1) * 1.6, z: (R() * 2 - 1) * 1.5, rx: R() * 3, ry: R() * 3, rz: R() * 3, sc: 0.4 + R() * 0.75 },
      };
    });
    const L = buf(2);
    L.arr.set([0, 0, 0, 7.2, 0, 0]);
    const link = new LineSegments(L.geo, kit.line(0.7, true));
    link.position.x = -3.6;
    g.add(link);
    const M = 5;
    const Pk = buf(M);
    const pm = kit.pts(5, 0, true);
    g.add(new Points(Pk.geo, pm));
    return {
      update(t, p) {
        items.forEach((it) => {
          const k = ease(seg(p, 0.05 + it.d, 0.55 + it.d)), s = it.s, f = 1 - k;
          it.w.h.position.set(lerp(s.x, it.ex, k), lerp(s.y, 0, k) + f * Math.sin(t * 0.8 + it.i) * 0.2, lerp(s.z, 0, k));
          it.w.h.rotation.set(lerp(s.rx + t * 0.2, 0.35, k), lerp(s.ry + t * 0.25, 0.6, k), lerp(s.rz, 0, k));
          it.w.h.scale.setScalar(lerp(s.sc, 0.62, k));
          it.w.dim.opacity = 0.5 * f + 0.06;
          it.w.acc.opacity = 0.95 * k;
        });
        link.scale.x = Math.max(0.0001, ease(seg(p, 0.55, 0.85)));
        for (let j = 0; j < M; j++) Pk.arr.set([-3.6 + ((t * 0.3 + j / M) % 1) * 7.2, 0, 0], j * 3);
        Pk.dirty();
        pm.opacity = ease(seg(p, 0.8, 1));
        g.rotation.y = Math.sin(t * 0.25) * 0.12;
      },
    };
  },

  /* Loadsmart: a broker hub; message throughput rises with progress. */
  broker(scene, camera, kit) {
    camera.position.set(0, 1.4, 10);
    camera.lookAt(0, 0, 0);
    const g = new Group();
    scene.add(g);
    const hub = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(0.62, 1)), kit.line(0.95, true));
    g.add(hub);
    const M = 44, R = rng(23);
    const nodes = Array.from({ length: M }, (_, i) => {
      const y = 1 - ((i + 0.5) / M) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      return new Vector3(Math.cos(a) * r * 3.2, y * 1.7, Math.sin(a) * r * 3.2);
    });
    const Np = buf(M), S = buf(M * 2);
    nodes.forEach((v, n) => {
      v.toArray(Np.arr, n * 3);
      v.toArray(S.arr, n * 6 + 3);
    });
    g.add(new Points(Np.geo, kit.pts(3.5, 0.6)), new LineSegments(S.geo, kit.line(0.07)));
    const P = 240;
    const parts = Array.from({ length: P }, () => ({ n: Math.floor(R() * M), inbound: R() < 0.55, sp: 0.3 + R() * 0.6, o: R() }));
    const Pp = buf(P);
    g.add(new Points(Pp.geo, kit.pts(3, 0.95, true)));
    const tmp = new Vector3(), zero = new Vector3();
    return {
      update(t, p) {
        const active = Math.floor(P * (0.05 + 0.95 * ease(p)));
        for (let n = 0; n < active; n++) {
          const q = parts[n], c = q.o + t * q.sp, f = c % 1, v = nodes[(q.n + Math.floor(c) * 7) % M];
          (q.inbound ? tmp.copy(v).lerp(zero, f) : tmp.copy(zero).lerp(v, f)).toArray(Pp.arr, n * 3);
        }
        Pp.geo.setDrawRange(0, active);
        Pp.dirty();
        hub.rotation.set(t * 0.3, t * 0.6, 0);
        hub.scale.setScalar(1 + 0.08 * Math.sin(t * 7) * p);
        g.rotation.y = t * 0.12;
      },
    };
  },

  /* Compass UOL: a monolith separates into independently deployed services. */
  services(scene, camera, kit) {
    camera.position.set(5.6, 4.2, 8.2);
    camera.lookAt(0, 0, 0);
    const g = new Group();
    scene.add(g);
    const geo = new EdgesGeometry(new BoxGeometry(0.48, 0.48, 0.48));
    const R = rng(5);
    const cubes: { w: ReturnType<typeof dual>; s: Vector3; e: Vector3; ph: number; sp: number }[] = [];
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          const w = dual(kit, geo, 0.55);
          g.add(w.h);
          cubes.push({
            w,
            s: new Vector3(x * 0.5, y * 0.5, z * 0.5),
            e: new Vector3(x * 1.45 + (R() - 0.5) * 0.5, y * 1.25 + (R() - 0.5) * 0.5, z * 1.45 + (R() - 0.5) * 0.5),
            ph: R() * 6.28,
            sp: 0.6 + R() * 0.9,
          });
        }
    const pairs: [number, number][] = [];
    cubes.forEach((a, i) => cubes.forEach((b, j) => {
      if (j > i && a.s.distanceTo(b.s) < 0.55 && R() < 0.55) pairs.push([i, j]);
    }));
    const L = buf(pairs.length * 2);
    const lm = kit.line(0, true);
    g.add(new LineSegments(L.geo, lm));
    return {
      update(t, p) {
        const k = ease(seg(p, 0.08, 0.7));
        cubes.forEach((c) => {
          const h = c.w.h;
          h.position.copy(c.s).lerp(c.e, k);
          h.position.y += Math.sin(t * c.sp + c.ph) * 0.12 * k;
          h.rotation.y = k * Math.sin(t * 0.3 + c.ph) * 0.4;
          const pulse = Math.pow(Math.max(0, Math.sin(t * c.sp * 1.3 + c.ph)), 10);
          c.w.acc.opacity = ease(seg(p, 0.5, 0.9)) * (0.25 + 0.75 * pulse);
          c.w.dim.opacity = 0.55 - 0.25 * k;
        });
        pairs.forEach(([a, b], n) => {
          cubes[a].w.h.position.toArray(L.arr, n * 6);
          cubes[b].w.h.position.toArray(L.arr, n * 6 + 3);
        });
        L.dirty();
        lm.opacity = 0.35 * ease(seg(p, 0.45, 0.85));
        g.rotation.y = t * 0.1;
      },
    };
  },

  /* Cooperalfa: one depot routes freight to 150+ branches. */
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
    const A = buf(B * SEG * 2), tmp = new Vector3();
    br.forEach((b, n) => {
      for (let s = 0; s < SEG; s++) {
        bez(b, s / SEG, tmp).toArray(A.arr, (n * SEG + s) * 6);
        bez(b, (s + 1) / SEG, tmp).toArray(A.arr, (n * SEG + s) * 6 + 3);
      }
    });
    g.add(new LineSegments(A.geo, kit.line(0.4, true)));
    const D = buf(B), Rr = buf(B);
    br.forEach((b, n) => {
      b.v.toArray(D.arr, n * 3);
      b.v.toArray(Rr.arr, n * 3);
    });
    g.add(new Points(D.geo, kit.pts(2.5, 0.45)), new Points(Rr.geo, kit.pts(4, 1, true)));
    const ring = buf(128);
    for (let i = 0; i < 64; i++) {
      const a0 = (i / 64) * 6.283, a1 = ((i + 1) / 64) * 6.283;
      ring.arr.set([Math.cos(a0) * 3.8, 0, Math.sin(a0) * 3.3, Math.cos(a1) * 3.8, 0, Math.sin(a1) * 3.3], i * 6);
    }
    g.add(new LineSegments(ring.geo, kit.line(0.12)), new Points(buf(1).geo, kit.pts(10, 1, true)));
    const TR = 26, Tk = buf(TR);
    g.add(new Points(Tk.geo, kit.pts(4.5, 1)));
    return {
      update(t, p) {
        const reached = Math.floor(B * ease(seg(p, 0.06, 0.9)));
        A.geo.setDrawRange(0, reached * SEG * 2);
        Rr.geo.setDrawRange(0, reached);
        for (let j = 0; j < TR; j++) {
          const idx = (j * 37) % B;
          if (idx < reached) {
            const f = (t * 0.22 + j / TR) % 2;
            bez(br[idx], f > 1 ? 2 - f : f, tmp).toArray(Tk.arr, j * 3);
          } else Tk.arr.set([0, 0, 0], j * 3);
        }
        Tk.dirty();
        g.rotation.y = t * 0.05;
      },
    };
  },

  /* Rotesma: production tracked on the floor, rising as BI reports. */
  factory(scene, camera, kit) {
    camera.position.set(6.2, 5.4, 7.2);
    camera.lookAt(0, 0.7, 0);
    const g = new Group();
    scene.add(g);
    const box = new BoxGeometry(0.34, 1, 0.34);
    box.translate(0, 0.5, 0);
    const geo = new EdgesGeometry(box), n = 6, sp = 0.62;
    const bars: { w: ReturnType<typeof dual>; x: number; h: number; d: number }[] = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const w = dual(kit, geo, 0.5), x = (i - (n - 1) / 2) * sp, z = (j - (n - 1) / 2) * sp;
        w.h.position.set(x, 0, z);
        g.add(w.h);
        bars.push({ w, x, h: 0.35 + 2.1 * (0.5 + 0.5 * Math.sin(i * 0.9 + 0.4) * Math.cos(j * 0.7 - 0.3)), d: (i + j) * 0.03 });
      }
    const half = 2.1, F = buf(28);
    for (let i = 0; i < 7; i++) {
      const c = -half + i * ((2 * half) / 6);
      F.arr.set([c, 0, -half, c, 0, half], i * 6);
      F.arr.set([-half, 0, c, half, 0, c], (i + 7) * 6);
    }
    g.add(new LineSegments(F.geo, kit.line(0.1)));
    const S = buf(4);
    S.arr.set([0, 0, -half, 0, 0, half, 0, 0, -half, 0, 3, -half]);
    const scanMat = kit.line(0, true);
    const scan = new LineSegments(S.geo, scanMat);
    g.add(scan);
    return {
      update(t, p) {
        const on = ease(seg(p, 0.5, 0.8)), sx = -half + ((t * 0.28) % 1) * 2 * half;
        scan.position.x = sx;
        scanMat.opacity = 0.8 * on;
        bars.forEach((b) => {
          const k = ease(seg(p, 0.04 + b.d, 0.42 + b.d));
          b.w.h.scale.y = Math.max(0.001, b.h * k);
          const hit = Math.max(0, 1 - Math.abs(b.x - sx) * 2.6) * on;
          b.w.acc.opacity = Math.min(1, 0.18 * k + hit);
          b.w.dim.opacity = 0.5 * (1 - hit);
        });
        g.rotation.y = Math.sin(t * 0.2) * 0.15;
      },
    };
  },
};

const instances: Instance[] = [];
let running = false;

function replayInstance(I: Instance) {
  const back = I.mode === 'play' ? I.returnTo : I.mode;
  I.p = 0;
  I.mode = 'play';
  I.playFrom = 0;
  I.playStart = performance.now();
  I.returnTo = back;
}

/** Rebuild every scroll/manual scene from scratch, then hand control back to its previous mode. */
export function replayAllScenes() {
  instances.forEach((I) => {
    if (I.mode !== 'static') replayInstance(I);
  });
}

function frame(now: number) {
  const reduce = reduceMotion();
  for (const I of instances) {
    if (!I.visible) continue;
    const c = I.canvas, w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) continue;
    if (w !== I.w || h !== I.h) {
      I.renderer.setSize(w, h, false);
      I.camera.aspect = w / h;
      I.camera.updateProjectionMatrix();
      I.w = w;
      I.h = h;
    }
    if (I.mode === 'scroll') {
      const r = c.getBoundingClientRect(), vh = window.innerHeight || 900;
      I.target = clamp((vh * 0.78 - (r.top + r.height / 2)) / (vh * 0.5));
    } else if (I.mode === 'play') {
      I.target = clamp(I.playFrom + (now - I.playStart) / 2200);
      if (I.returnTo && now - I.playStart > 3200) {
        I.mode = I.returnTo;
        I.returnTo = undefined;
      }
    } else if (I.mode === 'loop') {
      const cy = ((now - I.t0) / 1000) % 11;
      I.target = cy < 4 ? cy / 4 : cy < 6.5 ? 1 : cy < 9.5 ? 1 - (cy - 6.5) / 3 : 0;
    } else if (I.mode === 'static') {
      I.target = 1;
    }
    if (reduce) I.p = I.target === 0 ? 0 : 1;
    else I.p += (I.target - I.p) * 0.08;
    I.api.update(reduce ? 4 : (now - I.t0) / 1000, I.p, I);
    I.renderer.render(I.scene, I.camera);
  }
  if (instances.length) requestAnimationFrame(frame);
  else running = false;
}

export function mountScene(
  kind: SceneKind,
  canvas: HTMLCanvasElement,
  opts: { accent?: string; mode?: SceneMode } = {},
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
  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  const kit = new Kit(opts.accent ?? '#7CF0C5');
  const I: Instance = {
    canvas, renderer, scene, camera,
    api: SCENES[kind](scene, camera, kit),
    mode: opts.mode ?? 'scroll',
    p: 0, target: 0, visible: true, w: 0, h: 0,
    t0: performance.now(), playFrom: 0, playStart: 0,
    pointer: { x: 0, y: 0 },
  };
  if ('IntersectionObserver' in window) {
    I.io = new IntersectionObserver((es) => (I.visible = es[es.length - 1].isIntersecting), { rootMargin: '120px' });
    I.io.observe(canvas);
  }
  instances.push(I);
  if (!running) {
    running = true;
    requestAnimationFrame(frame);
  }
  const play = () => {
    I.returnTo = undefined;
    I.mode = 'play';
    I.playFrom = I.p;
    I.playStart = performance.now();
  };
  return {
    setProgress: (p) => (I.target = clamp(p)),
    setMode: (m) => (I.mode = m),
    play,
    replay: () => replayInstance(I),
    setAccent: (hex) => kit.setAccent(hex),
    setPointer: (x, y) => {
      I.pointer.x = x;
      I.pointer.y = y;
    },
    dispose: () => {
      const k = instances.indexOf(I);
      if (k >= 0) instances.splice(k, 1);
      I.io?.disconnect();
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
