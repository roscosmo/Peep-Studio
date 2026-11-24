// Backend consumer test entry only: never mounts or drives the Studio interface.
export { BrowserRuntime, fromBase64, toBase64 } from "../browser/src/runtime";
export {diagnostics} from '../browser/src/diagnostics';
export { PreviewHost } from "../browser/src/preview";
export { getBrowserSession } from "../browser/src/browserSession";
export * from "../browser/src/layout";
export * from "../browser/src/projectArchive";
export * from "../browser/src/storage";

export { preparePNG, frameURL } from "../browser/src/VisualWorkspace";

export * from "../browser/src/mapAuthoring";
export {prepareTileSheet} from "../browser/src/MapWorkspace";
export {sheetAsset} from "../browser/src/visualAuthoring";

export * as grid from "../browser/src/gridAuthoring";
export * as model from "../browser/src/model";
export * as flows from "../browser/src/flowAuthoring";
export * as visual from "../browser/src/visualAuthoring";

export * as mapObjects from "../browser/src/mapObjects";

export * as placement from "../browser/src/placementAuthoring";

export {workspaceMarkup} from "./browser-workspace-markup";

export * as camera from "../browser/src/cameraAuthoring";

export {cameraInteractionCheck} from "./browser-camera-interactions";

export * as behavior from '../browser/src/behaviorAuthoring';
export {ordinaryFlowCanvasCheck,behaviorCanvasCheck} from './browser-behavior-interactions';

export {feedbackInspectorCheck} from './browser-feedback-interactions';

export {liveVisualCheck} from "./browser-live-visual";

export {propertyInputUI} from "./browser-property-input-ui";

export * as sceneExits from '../browser/src/sceneExits';
export {sceneEditingView} from '../browser/src/sceneAuthoring';

export {cleanFlowEndpointCommands} from '../browser/src/flowEndpoints';
