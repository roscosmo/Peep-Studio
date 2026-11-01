import { contextBridge, ipcRenderer } from "electron";

let backendEpoch = 0;
ipcRenderer.on("peep:backend-disconnected", () => { backendEpoch += 1; });

async function serviceRequestResult(operation: string, params: Record<string, unknown>) {
  const epoch = backendEpoch;
  const result = await ipcRenderer.invoke("peep:service-request", operation, params);
  if (epoch !== backendEpoch) return { ok: false, error: { code: "BACKEND_SESSION_CHANGED", message: "Backend session changed; reload the saved project." } };
  return result;
}

async function serviceRequest(operation: string, params: Record<string, unknown>) {
  const response = await serviceRequestResult(operation, params);
  if (!response.ok) throw new Error(response.error.message);
  return response.result;
}

contextBridge.exposeInMainWorld("peepStudio", {
  setMachineMapLayout: async (params: Record<string, unknown>) => {
    const epoch = backendEpoch;
    const response = await ipcRenderer.invoke("peep:set-machine-map-layout", params);
    if (epoch !== backendEpoch) throw new Error("Backend session changed; reload the saved project");
    if (!response.ok) throw new Error(response.error.message);
    return response.result;
  },
  openCanonicalPet: () => ipcRenderer.invoke("peep:open-canonical-pet"),
  openCanonicalDungeon: () => ipcRenderer.invoke("peep:open-canonical-dungeon"),
  openDungeonProgress: () => ipcRenderer.invoke("peep:open-dungeon-progress"),
  nativeMap: async (params: Record<string, unknown>) => {
    const epoch = backendEpoch;
    const response = await ipcRenderer.invoke("peep:native-map", params);
    if (epoch !== backendEpoch) throw new Error("Backend session changed; reload the saved project");
    if (!response.ok) throw new Error(response.error.message);
    return response.result;
  },
  importMapSheet: async (params: Record<string, unknown>) => {
    const epoch = backendEpoch;
    const response = await ipcRenderer.invoke("peep:import-map-sheet", params);
    if (epoch !== backendEpoch) throw new Error("Backend session changed; reload the saved project");
    if (response === null) return null;
    if (!response.ok) throw new Error(response.error.message);
    return response.result;
  },
  restartBackend: async () => {
    backendEpoch += 1;
    await ipcRenderer.invoke("peep:restart-backend");
    return serviceRequest("service.hello", {});
  },
  onBackendDisconnected: (callback: (reason: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, reason: string) => callback(reason);
    ipcRenderer.on("peep:backend-disconnected", listener);
    return () => ipcRenderer.removeListener("peep:backend-disconnected", listener);
  },
  serviceRequest,
  // Plain data crosses contextBridge; custom Error properties do not reliably survive it.
  serviceRequestResult,
  chooseNewProjectPath: () => ipcRenderer.invoke("peep:choose-new-project-path"),
  openProject: () => ipcRenderer.invoke("peep:open-project"),
  openExampleProject: () => ipcRenderer.invoke("peep:open-example"),
  chooseMapSource: (projectPath: string) => ipcRenderer.invoke("peep:choose-map-source", projectPath),
  readMapImage: (projectPath: string, source: string, image: string) => ipcRenderer.invoke("peep:read-map-image", projectPath, source, image),
  importSpritePng: (projectPath: string) => ipcRenderer.invoke("peep:import-sprite-png", projectPath),
  readFontAssets: (projectPath: string) => ipcRenderer.invoke("peep:read-font-assets", projectPath),
  importFontAsset: (projectPath: string) => ipcRenderer.invoke("peep:import-font-asset", projectPath),
  renameFontAsset: (projectPath: string, fontId: string, displayName: string) =>
    ipcRenderer.invoke("peep:rename-font-asset", projectPath, fontId, displayName),
  deleteFontAsset: (projectPath: string, fontId: string) =>
    ipcRenderer.invoke("peep:delete-font-asset", projectPath, fontId),
  fontAssetSource: (projectPath: string, sourcePath: string) => ipcRenderer.invoke("peep:font-asset-source", projectPath, sourcePath),
  readBakedTextSources: (projectPath: string) => ipcRenderer.invoke("peep:read-baked-text-sources", projectPath),
  upsertBakedTextSource: (projectPath: string, record: Record<string, unknown>) =>
    ipcRenderer.invoke("peep:upsert-baked-text-source", projectPath, record),
  writeGeneratedSpritePng: (projectPath: string, requestedAssetId: string, pngDataUrl: string) =>
    ipcRenderer.invoke("peep:write-generated-sprite-png", projectPath, requestedAssetId, pngDataUrl),
  overwriteGeneratedSpritePng: (projectPath: string, sourcePath: string, pngDataUrl: string) =>
    ipcRenderer.invoke("peep:overwrite-generated-sprite-png", projectPath, sourcePath, pngDataUrl),
  chooseAudioWav: (projectPath: string) => ipcRenderer.invoke("peep:choose-audio-wav", projectPath),
  inspectProjectAudioWav: (projectPath: string, sourcePath: string) =>
    ipcRenderer.invoke("peep:inspect-project-audio-wav", projectPath, sourcePath),
  previewAudioWav: (projectPath: string, sourcePath: string, options: { normalize: boolean; targetPeakDbfs: number; trimStartMs: number; trimEndMs: number }) =>
    ipcRenderer.invoke("peep:preview-audio-wav", projectPath, sourcePath, options),
  importAudioWav: (projectPath: string, sourcePath: string, options: { normalize: boolean; targetPeakDbfs: number; trimStartMs: number; trimEndMs: number }) =>
    ipcRenderer.invoke("peep:import-audio-wav", projectPath, sourcePath, options),
  audioThumbnailSource: (projectPath: string, sourcePath: string) => ipcRenderer.invoke("peep:audio-thumbnail-source", projectPath, sourcePath),
  getEmulatorPopoutStatus: () => ipcRenderer.invoke("peep:emulator-popout-status"),
  openEmulatorPopout: () => ipcRenderer.invoke("peep:emulator-popout-open"),
  focusEmulatorPopout: () => ipcRenderer.invoke("peep:emulator-popout-focus"),
  closeEmulatorPopout: () => ipcRenderer.invoke("peep:emulator-popout-close"),
  syncEmulatorPopout: (state: unknown) => ipcRenderer.invoke("peep:emulator-popout-sync", state),
  setEmulatorPopoutCollapsed: (collapsed: boolean) => ipcRenderer.invoke("peep:emulator-popout-layout", collapsed),
  sendEmulatorPopoutCommand: (command: unknown) => ipcRenderer.invoke("peep:emulator-popout-command", command),
  windowControl: (action: "minimize" | "maximize" | "close") => ipcRenderer.invoke("peep:window-control", action),
  onEmulatorPopoutState: (callback: (state: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: unknown) => callback(state);
    ipcRenderer.on("peep:emulator-popout-state", listener);
    return () => ipcRenderer.removeListener("peep:emulator-popout-state", listener);
  },
  onEmulatorPopoutCommand: (callback: (command: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, command: unknown) => callback(command);
    ipcRenderer.on("peep:emulator-popout-command", listener);
    return () => ipcRenderer.removeListener("peep:emulator-popout-command", listener);
  },
  onEmulatorPopoutClosed: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on("peep:emulator-popout-closed", listener);
    return () => ipcRenderer.removeListener("peep:emulator-popout-closed", listener);
  },
  onNativeWindowInteraction: (callback: (active: boolean) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: unknown) => {
      callback(state !== null && typeof state === "object" && (state as { active?: unknown }).active === true);
    };
    ipcRenderer.on("peep:native-window-interaction", listener);
    return () => ipcRenderer.removeListener("peep:native-window-interaction", listener);
  },
  saveProjectAs: (sourcePath: string, defaultName: string) =>
    ipcRenderer.invoke("peep:save-project-as", sourcePath, defaultName),
  exportEgg: (defaultName: string, blobBase64: string) =>
    ipcRenderer.invoke("peep:export-egg", defaultName, blobBase64),
});
