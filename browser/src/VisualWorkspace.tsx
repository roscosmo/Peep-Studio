import { fromBase64, toBase64 } from "./runtime";
import type { SpriteFrame } from "./model";

export function frameURL(frame: SpriteFrame) {
  const canvas = document.createElement("canvas");
  canvas.width = frame.width;
  canvas.height = frame.height;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(frame.width, frame.height);
  const bits = fromBase64(frame.pixels_base64),
    mask = fromBase64(frame.mask_base64);
  for (let y = 0; y < frame.height; y++)
    for (let x = 0; x < frame.width; x++) {
      const byte = y * frame.row_stride_bytes + (x >> 3),
        bit = 128 >> x % 8,
        i = (y * frame.width + x) * 4;
      image.data[i] =
        image.data[i + 1] =
        image.data[i + 2] =
          bits[byte] & bit ? 0 : 255;
      image.data[i + 3] = frame.opaque || mask[byte] & bit ? 255 : 0;
    }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}
// Image conversion is authoring, never a game renderer. Keep the complete sheet and alpha.
export async function preparePNG(file: File) {
  if (file.size > 16 * 1024 * 1024)
    throw Error("Choose a PNG smaller than 16 MiB.");
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 16 * 1024 * 1024)
      throw Error(
        "Choose an image with at most 16 million pixels.",
      );
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < data.data.length; i += 4) {
      const value =
        data.data[i] * 0.2126 +
          data.data[i + 1] * 0.7152 +
          data.data[i + 2] * 0.0722 <
        128
          ? 0
          : 255;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = value;
      data.data[i + 3] = data.data[i + 3] ? 255 : 0;
    }
    ctx.putImageData(data, 0, 0);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(Error("Could not prepare PNG."))),
        "image/png",
      ),
    );
    return {
      width: canvas.width,
      height: canvas.height,
      data_base64: toBase64(new Uint8Array(await blob.arrayBuffer())),
    };
  } finally {
    bitmap.close();
  }
}
export { AssetsWorkspace } from "./AssetsWorkspace";
export {PlacementWorkspace} from "./PlacementWorkspace";
