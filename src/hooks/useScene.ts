import { useEffect, useRef } from 'react';
import type { SceneHandle, SceneKind, SceneMode, SceneZoom } from '../scenes/scenes';
import { ACCENT } from '../theme';

/** Loaded on first use so three.js never blocks the first paint. */
export const loadScenes = () => import('../scenes/scenes');

/**
 * Mounts a three.js scene on the returned canvas ref for the lifetime of the component.
 * For diagram scenes, attach labelsRef to the element whose children are the node labels, in order.
 */
export function useScene<L extends HTMLElement = HTMLElement>(
  kind: SceneKind,
  mode: SceneMode = 'scroll',
  view: {
    zoom?: SceneZoom;
    iso?: boolean;
    /** For pixel-space scenes: the elements to draw onto (read once the component has mounted). */
    slots?: () => HTMLElement[];
    data?: number[][];
    onFrame?: (p: number, fade: number) => void;
    /** Mount only while this is true (e.g. not on phones, where the scene is hidden). */
    enabled?: boolean;
  } = {},
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<L>(null);
  const handle = useRef<SceneHandle | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || view.enabled === false) return;
    let cancelled = false;
    loadScenes()
      .then(({ mountScene }) => {
        if (cancelled) return;
        const labels = labelsRef.current ? (Array.from(labelsRef.current.children) as HTMLElement[]) : undefined;
        const { slots, enabled: _enabled, ...rest } = view;
        handle.current = mountScene(kind, canvas, { accent: ACCENT, mode, labels, ...rest, slots: slots?.() });
      })
      .catch((err) => console.warn('Could not load scenes', err));
    return () => {
      cancelled = true;
      handle.current?.dispose();
      handle.current = null;
    };
  }, [kind, mode, view.enabled]);

  return { canvasRef, labelsRef, handle };
}
