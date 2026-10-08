import React from "react";
import { createRoot } from "react-dom/client";
import { PresentationSelectors } from "../src/PresentationSelectors";
import { SceneMachinesGraph } from "../src/SceneMachines";
import { AnimationClipEditor } from "../src/AnimationClipEditor";
import type { SceneDocument, ProjectDocument, PresentationSelector, CompiledAssetFrame } from "../src/types";
import sceneData from "../../../examples/authoring/native_v2_pet_machines.peepproj/scenes/pet.state.json";
import catalog from "../../../examples/authoring/native_v2_pet_machines.peepproj/assets/catalog.json";
import "../src/styles.css";

const scene = sceneData as unknown as SceneDocument;
const document = catalog as unknown as ProjectDocument;
const capability = { host_editing: true, commands: ["scene.presentation_selectors.set", "scene.presentation_selectors.clear"],
  maximum_selectors: 8, maximum_rules: 8, maximum_predicate_depth: 8, maximum_boolean_children: 8,
  maximum_clip_steps: 12, maximum_clip_frames: 4 };
const animationTest = new URLSearchParams(location.search).get("animation");
const clip = document.animations![0]!;
const frames: CompiledAssetFrame[] = clip.frame_refs.map(frame_id => ({ frame_id, asset_id: "pet", width: 82, height: 80,
  row_stride_bytes: 11, pivot_x: 0, pivot_y: 0, opaque: false, pixels_base64: "", mask_base64: "", pixels_sha256: "", mask_sha256: "" }));
createRoot(window.document.getElementById("root")!).render(<div className="studio-shell" data-theme="light" style={{ display: "block", height: "100vh" }}>
  {animationTest ? <AnimationClipEditor clip={clip} frames={frames} assets={document.assets!} scenes={[scene]} disabled={false} initiallyOpen
    nameCapability={animationTest === "supported" ? { supported: true, commands: ["animation.upsert"], minimum_length: 1, maximum_length: 64,
      optional: true, runtime_encoded: false, update_mode: "replace_record", omission_clears: true } : undefined}
    onApply={async commands => { (window as unknown as { applied: unknown }).applied = commands; return true; }} /> :
  <SceneMachinesGraph scene={scene} preview={null} selection={{ kind: "scene" }} onSelect={() => {}}>
    <PresentationSelectors scene={scene} document={document} capability={capability} disabled={false}
      onApply={async (selectors: PresentationSelector[]) => { (window as unknown as { applied: unknown }).applied = selectors; return true; }} />
  </SceneMachinesGraph>}
</div>);
