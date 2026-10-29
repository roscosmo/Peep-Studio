import path from "node:path";
import { realpath, readFile, stat } from "node:fs/promises";

export async function readMapImage(projectRoot: string, mapSource: string, imageSource: string) {
  // Resolve dependencies relative to the imported map; realpath also excludes escaping symlinks.
  const relative = await projectMapSource(projectRoot, path.resolve(projectRoot, path.dirname(mapSource), imageSource));
  const file = path.resolve(projectRoot, relative);
  if ((await stat(file)).size > 16 * 1024 * 1024) throw new Error("Map image exceeds 16 MiB.");
  const bytes = await readFile(file);
  if (!bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) throw new Error("Map viewer currently supports PNG tilesets only.");
  return `data:image/png;base64,${bytes.toString("base64")}`;
}

export async function projectMapSource(projectRoot: string, selectedFile: string) {
  const root = await realpath(projectRoot), file = await realpath(selectedFile);
  const relative = path.relative(root, file);
  if (!relative || path.isAbsolute(relative) || relative === ".." || relative.startsWith(`..${path.sep}`))
    throw new Error("Choose a map inside the .peepproj folder. Copy the map and its image dependencies into that folder first; Studio does not rewrite their paths.");
  return relative.split(path.sep).join("/");
}
