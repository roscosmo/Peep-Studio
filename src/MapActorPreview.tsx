import { useEffect, useState } from "react";
import { FramePreviewCanvas } from "./FramebufferCanvas";
import type { CompiledAssetFrame } from "./types";
import type { mapActorAnimation } from "./mapViewModel";
import { mapImageRendering } from "./mapViewModel";

/** Looping artwork audition only; never advances the emulator or changes positions. */
export function MapActorPreview({ frame, animation, inverted, zoom = 1 }: {
  frame: CompiledAssetFrame; animation: ReturnType<typeof mapActorAnimation>; inverted?: boolean; zoom?: number;
}) {
  const [step, setStep] = useState(0);
  const [foreground, setForeground] = useState(true);
  useEffect(() => {
    const update = () => setForeground(!document.hidden);
    update(); document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  const index = animation ? step % animation.frames.length : 0;
  useEffect(() => {
    if (!animation || !foreground) return;
    const timer = window.setTimeout(() => setStep(current => (current + 1) % animation.frames.length), animation.durations[index]);
    return () => window.clearTimeout(timer);
  }, [animation, foreground, index]);
  return <FramePreviewCanvas frame={animation?.frames[index] ?? frame} style={{ display: "block", width: "100%", height: "100%", maxWidth: "none", maxHeight: "none", imageRendering: mapImageRendering(zoom), background: "transparent", filter: inverted ? "invert(1)" : undefined }} />;
}
