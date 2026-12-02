import type { MapAttachment } from "./studioLayout.js";

export function mapAttachmentPending(attachment: MapAttachment | undefined, binding: any): boolean {
  return !!attachment && (!binding || binding.asset_ref !== attachment.asset
    || JSON.stringify(binding.background_layers) !== JSON.stringify(attachment.backgrounds)
    || binding.collision_layer !== attachment.collision || binding.object_layer !== attachment.objects);
}
