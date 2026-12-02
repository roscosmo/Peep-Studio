import { useLayoutEffect, useState } from 'react';

/** Fade only layer-specific content; never move/remount the shared graph or delay debugger locations. */
export function useLogicLayerTransition(scene: string, requested: string, immediate: boolean) {
  const [view, setView] = useState({ scene, layer: requested, phase: 'idle' });
  useLayoutEffect(() => {
    if (view.scene !== scene || view.layer === requested || immediate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setView({ scene, layer: requested, phase: 'idle' });
      return;
    }
    setView(previous => ({ ...previous, phase: 'out' }));
    const swap = window.setTimeout(() => setView({ scene, layer: requested, phase: 'in' }), 90);
    const finish = window.setTimeout(() => setView({ scene, layer: requested, phase: 'idle' }), 240);
    return () => { window.clearTimeout(swap); window.clearTimeout(finish); };
  }, [scene, requested, immediate]);
  return view.scene !== scene || immediate ? { layer: requested, phase: 'idle' } : view;
}
