import { useEffect, useRef } from 'react';
import type { SceneHandle, SceneKind, SceneMode } from '../scenes/scenes';
import { ACCENT } from '../theme';

/** Loaded on first use so three.js never blocks the first paint. */
export const loadScenes = () => import('../scenes/scenes');

/** Mounts a three.js scene on the returned canvas ref for the lifetime of the component. */
export function useScene(kind: SceneKind, mode: SceneMode = 'scroll') {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handle = useRef<SceneHandle | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    loadScenes()
      .then(({ mountScene }) => {
        if (!cancelled) handle.current = mountScene(kind, canvas, { accent: ACCENT, mode });
      })
      .catch((err) => console.warn('Could not load scenes', err));
    return () => {
      cancelled = true;
      handle.current?.dispose();
      handle.current = null;
    };
  }, [kind, mode]);

  return { canvasRef, handle };
}
