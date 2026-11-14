// Static component rendering only; does not mount or automate the Studio application.
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {PlacementWorkspace} from "../browser/src/PlacementWorkspace";
import {MapWorkspace} from "../browser/src/MapWorkspace";
import type {DocumentResult} from "../browser/src/model";
const noop=()=>{};
export function workspaceMarkup(doc:DocumentResult){
 const scene=doc.document.scenes[0],chosen=doc.document.map_assets![0].asset_id;
 const map=(source:DocumentResult)=>renderToStaticMarkup(<MapWorkspace doc={source} sceneId={scene.scene_id} names={{}} chosen={chosen} choose={noop} chooseScene={noop} selectCamera={noop} openScene={noop} showInspector={noop} inspector={null} commit={async()=>false} rename={noop} readImage={async()=>''} writeImage={async()=>''} memory={{}} busy={false} artworkSources={{}}/>);
 const standalone=structuredClone(doc);standalone.document.scenes=[];
 return {scene:renderToStaticMarkup(<PlacementWorkspace doc={doc} scene={scene} selected="" select={noop} tool="select" setTool={noop} frameId="" setFrame={noop} place={noop} move={noop} remove={noop} busy={false} inspector={null} edit={noop} openAssets={noop}/>),map:map(doc),standalone:map(standalone)};
}
