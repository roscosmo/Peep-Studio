import { useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import type { AssetRecord, ProjectDocument, ServiceHello } from "./types";

export function canDeleteSpriteAsset(service: ServiceHello | null) {
  return service?.operations.includes("project.apply_commands") === true
    && service.state_scene_presentation.asset_commands.includes("asset.delete");
}

export function spriteAssetUses(asset: AssetRecord, document: ProjectDocument, sceneDrafts: Record<string, unknown> = {}) {
  const frames = new Set(asset.frames.map(frame => frame.frame_id));
  const uses: string[] = [];
  // References can occur in object defaults, State overrides, actions, selectors,
  // shared behaviors and unfinished editor drafts. Do not inspect compiled data.
  const referencesFrame = (root: unknown) => {
    const pending: unknown[] = [root];
    while (pending.length) {
      const value = pending.pop();
      if (Array.isArray(value)) { pending.push(...value); continue; }
      if (!value || typeof value !== "object") continue;
      for (const [key, child] of Object.entries(value)) {
        if ((key === "visual_ref" || key === "frame_ref") && typeof child === "string" && frames.has(child)) return true;
        if ((key === "phase_visual_refs" || key === "frame_refs") && Array.isArray(child) && child.some(ref => frames.has(ref))) return true;
        if (key === "artwork" && typeof child === "string" && child.startsWith("frame:") && frames.has(child.slice(6))) return true;
        if (child && typeof child === "object") pending.push(child);
      }
    }
    return false;
  };
  for (const clip of document.animations ?? []) {
    if (clip.frame_refs.some(ref => frames.has(ref))) uses.push(`animation “${clip.display_name || clip.animation_id}”`);
  }
  for (const scene of document.scenes ?? []) {
    if (referencesFrame(scene)) uses.push(`Scene “${scene.display_name || scene.scene_id}”`);
  }
  for (const [sceneId, draft] of Object.entries(sceneDrafts)) {
    if (referencesFrame(draft)) uses.push(`unfinished edits in “${document.scenes?.find(scene => scene.scene_id === sceneId)?.display_name || sceneId}”`);
  }
  return uses;
}

export function spriteAssetDeleteCommand(asset: AssetRecord, document: ProjectDocument, sceneDrafts?: Record<string, unknown>) {
  const uses = spriteAssetUses(asset, document, sceneDrafts);
  if (uses.length) throw new Error(`Still used by ${uses.join(", ")}. Remove or replace those references first.`);
  return { kind: "asset.delete", asset_id: asset.asset_id };
}

export function SpriteAssetDelete({ sheet, disabled, onDelete }: {
  sheet: boolean; disabled: boolean; onDelete: () => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const deleting = useRef(false);
  const remove = async () => {
    if (disabled || deleting.current) return;
    deleting.current = true; setPending(true); setError("");
    try { await onDelete(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); }
    finally { deleting.current = false; setPending(false); }
  };
  return <div className="sprite-asset-delete">
    <button className="button secondary" type="button" disabled={disabled || pending}
      title="Remove the whole asset from the project library. Undo restores it."
      onClick={() => void remove()}><Trash2 size={15} aria-hidden="true" />{sheet ? "Delete spritesheet" : "Delete sprite"}</button>
    {error && <p className="error-text" role="alert">{error}</p>}
  </div>;
}
