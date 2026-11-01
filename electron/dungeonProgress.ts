import path from "node:path";
import { mkdir, stat } from "node:fs/promises";
import { AuthoringSidecar } from "./authoringSidecar.js";

export function openDungeonProgressWithBackend(studioRoot: string, firmwareRoot: string) {
  return openDungeonProgress(studioRoot, async projectPath => {
    const creator = new AuthoringSidecar(firmwareRoot, () => {});
    try {
      await creator.request("service.hello", {});
      await creator.request("project.create", { path: projectPath, scene_schema_version: 2 });
    } finally { creator.stop(); }
  });
}

// A working document, never a disposable copy of the reference dungeon.
export async function openDungeonProgress(studioRoot: string, create: (projectPath: string) => Promise<unknown>) {
  const projectPath = path.join(studioRoot, "authoring", "Dungeon progress.peepproj");
  try {
    const existing = await stat(projectPath);
    if (!existing.isDirectory()) throw new Error("Dungeon progress path is occupied by a file. It has not been replaced.");
    return { path: projectPath, created: false };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  await mkdir(path.dirname(projectPath), { recursive: true });
  await create(projectPath);
  return { path: projectPath, created: true };
}
