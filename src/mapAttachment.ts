import type { SceneLayout } from "../electron/studioLayout";
import type { SceneDocument } from "./types";
import { mapSetup, type WorldSetup } from "./mapSetup";

export function mapAttachmentName(map: { asset_id: string; source_path?: string }) {
  if (!map.source_path || map.source_path.startsWith("assets/studio-maps/")) return map.asset_id;
  return map.source_path.replaceAll("\\", "/").split("/").at(-1) || map.asset_id;
}

export function mapAttachmentLayout(layout: SceneLayout, scene: SceneDocument, asset: string): SceneLayout {
  const current = layout.worldDraft?.value as WorldSetup | undefined;
  const previous = current?.map ?? layout.mapAttachment ?? mapSetup(scene);
  return { ...layout, worldDraft: { value: { ...current,
    map: previous.asset === asset ? previous : { asset, backgrounds: [0, 0], collision: 0, objects: 0 },
  } } };
}
