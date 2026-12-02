import type { StudioLayout } from "./studioLayout.js";

/** Repair old editor-only references against the backend's loaded asset catalogue. */
export function detachMissingMaps(layout: StudioLayout, available: Set<string>): StudioLayout {
  const missing = new Set<string>();
  for (const scene of Object.values(layout.scenes)) {
    const draftMap = scene.worldDraft?.value.map as { asset?: string } | undefined;
    for (const id of [scene.mapAttachment?.asset, draftMap?.asset]) {
      if (id && !available.has(id)) missing.add(id);
    }
  }
  return detachDeletedMaps(layout, missing);
}

/** Remove only references to maps successfully deleted by the current transaction. */
export function detachDeletedMaps(layout: StudioLayout, deleted: Set<string>): StudioLayout {
  let next = layout;
  for (const [id, scene] of Object.entries(layout.scenes)) {
    const draftMap = scene.worldDraft?.value.map as { asset?: string } | undefined;
    const attachmentRemoved = !!scene.mapAttachment && deleted.has(scene.mapAttachment.asset);
    const draftRemoved = !!draftMap?.asset && deleted.has(draftMap.asset);
    if (!attachmentRemoved && !draftRemoved) continue;
    const updated = { ...scene };
    if (attachmentRemoved) delete updated.mapAttachment;
    if (draftRemoved) {
      if (scene.worldDraft!.value.player || Object.keys(scene.worldDraft!.value.objects as object ?? {}).length) {
        updated.worldDraft = {
          value: { ...scene.worldDraft!.value, map: { asset: "", backgrounds: [0, 0], collision: 0, objects: 0 } },
          problem: "These objects have no map. Their properties and positions are retained.",
        };
      } else delete updated.worldDraft;
    }
    next = { ...next, scenes: { ...next.scenes, [id]: updated } };
  }
  return next;
}
