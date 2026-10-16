import { useState } from "react";
import type { CardPresentation } from "./machineMap.js";

export type MapViewport = { x: number; y: number; zoom: number };
export type MapPreferences = { cards: Record<string, Record<string, CardPresentation>>; viewports: Record<string, MapViewport> };
const empty = (): MapPreferences => ({ cards: {}, viewports: {} });
export function readMapPreferences(key: string): MapPreferences {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    if (!value || typeof value !== "object") return empty();
    const result = empty();
    for (const [scene, cards] of Object.entries(value.cards ?? {})) {
      if (!cards || typeof cards !== "object") continue;
      result.cards[scene] = Object.fromEntries(Object.entries(cards).filter(([, card]) => card === "basic" || card === "inputs")) as Record<string, CardPresentation>;
    }
    for (const [scene, viewport] of Object.entries(value.viewports ?? {})) {
      const v = viewport as MapViewport;
      if (v && [v.x, v.y, v.zoom].every(Number.isFinite) && v.zoom >= 0.1 && v.zoom <= 2) result.viewports[scene] = v;
    }
    return result;
  } catch { return empty(); }
}

export function useMachineMapPreferences(projectPath: string | null) {
  const key = `peep-studio.machine-map.v1:${projectPath?.replaceAll("\\", "/").toLowerCase() ?? "unsaved"}`;
  const [state, setState] = useState(() => ({ key, value: readMapPreferences(key) }));
  const value = state.key === key ? state.value : readMapPreferences(key);
  const update = (change: (current: MapPreferences) => MapPreferences) => {
    setState(current => {
      const next = change(current.key === key ? current.value : readMapPreferences(key));
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Keep working for this session. */ }
      return { key, value: next };
    });
  };
  return { ...value,
    setCard: (scene: string, stateId: string, card: CardPresentation) => update(current => ({ ...current,
      cards: { ...current.cards, [scene]: { ...current.cards[scene], [stateId]: card } } })),
    setViewport: (scene: string, viewport: MapViewport) => update(current => ({ ...current, viewports: { ...current.viewports, [scene]: viewport } })),
  };
}
