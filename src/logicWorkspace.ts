import type { SceneDocument } from "./types";
import type { SceneLayout } from "../electron/studioLayout";

export function placedMachineLayout(layout: SceneLayout, id: string, point: { x: number; y: number }): SceneLayout {
  return { ...layout, nodes: { ...layout.nodes, [`machine:${id}`]: point } };
}

// Rendering only. Never submit this empty graph as authored source.
export function logicWorkspaceScene(scene: SceneDocument): SceneDocument {
  return scene.machine_logic ? scene : { ...scene, machine_logic: {
    model: "scene_machines_v1", seed: 1, machines: [], events: [], routes: [], input_receivers: {}, timer_receivers: {},
  } };
}
