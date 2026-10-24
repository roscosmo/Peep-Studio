import path from "node:path";
import { realpath } from "node:fs/promises";

export async function projectMapSource(projectRoot: string, selectedFile: string) {
  const root = await realpath(projectRoot), file = await realpath(selectedFile);
  const relative = path.relative(root, file);
  if (!relative || path.isAbsolute(relative) || relative === ".." || relative.startsWith(`..${path.sep}`))
    throw new Error("Choose a map inside the .peepproj folder. Copy the map and its image dependencies into that folder first; Studio does not rewrite their paths.");
  return relative.split(path.sep).join("/");
}
