import type { BrowserRuntime } from "./runtime";

/** Build current source; never saves, mutates, or falls back to a previous artifact. */
export async function buildGame(runtime: Pick<BrowserRuntime, "rpc">, revision: number) {
  const result = await runtime.rpc("project.build_package", { project_revision: revision });
  if (result.project_revision !== revision) throw Error("Project changed during Build. Build again.");
  const bytes = Uint8Array.from(atob(result.package?.blob_base64 ?? ""), c => c.charCodeAt(0));
  if (!bytes.length) throw Error("Build returned an empty game file.");
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
  const sha256 = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, "0")).join("");
  if (sha256 !== result.package?.sha256?.toLowerCase()) throw Error("Game download checksum does not match the build. No file downloaded.");
  return { bytes, sha256, revision };
}
export function gameFilename(name: string) {
  return (name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").replace(/[. ]+$/, "") || "Game") + ".egg";
}
export function downloadGame(bytes: Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/octet-stream" }));
  const link = document.createElement("a");
  link.href = url; link.download = gameFilename(name);
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
