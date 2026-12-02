import { useState } from "react";
import type { ProjectDocument } from "./types";
import type { MapAsset } from "./worldAuthoring";
import { mapColourAttachments, type MapColour, type MapColourIssue } from "./mapBaseColour";
export type MapColourControls = { colourEnabled?: boolean; colourIssues?: MapColourIssue[]; onColourCommands?: (commands: Record<string, unknown>[]) => Promise<void> };
export function MapBaseColourEditor({ map, document, disabled, colourEnabled, colourIssues, onColourCommands }: MapColourControls & {
  map: MapAsset; document: ProjectDocument; disabled: boolean;
}) {
  const [pending, setPending] = useState<MapColour | null>(null), [working, setWorking] = useState(false), [error, setError] = useState("");
  const colour = map.base_colour ?? "white", attachments = mapColourAttachments(document, map.asset_id);
  const overrides = attachments.filter(item => item.override !== undefined);
  const locked = disabled || working || !colourEnabled || !onColourCommands;
  const apply = async (next: MapColour, inherit = false) => {
    if (locked) return;
    setWorking(true); setError("");
    try { await onColourCommands!([{ kind: "map.base_colour.set", asset_id: map.asset_id, base_colour: next, ...(inherit ? { inherit_attachments: true } : {}) }]); setPending(null); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setWorking(false); }
  };
  return <section>
    <fieldset disabled={locked}><legend>Base colour · map asset</legend>
      {(["white", "black"] as const).map(value => <button key={value} type="button" aria-pressed={colour === value}
        onClick={() => overrides.length ? setPending(value) : colour !== value && void apply(value)}>{value === "white" ? "White" : "Black"}</button>)}
    </fieldset>
    <small>Fills behind empty and transparent tiles. Shared by every Scene inheriting this map’s colour.</small>
    {!colourEnabled && <p>Colour editing requires API116. Restart the updated backend.</p>}
    {!!attachments.length && <details open={overrides.length > 0}><summary>Scene colours</summary>{attachments.map(item => <p key={item.path}>
      {item.name}: {item.override ?? colour} · {item.override === undefined ? "From map asset" : "Legacy override"}</p>)}</details>}
    {(colourIssues ?? []).filter(issue => !issue.asset_id || issue.asset_id === map.asset_id).map((issue, i) => <p key={i}>{issue.message}<br /><code>{issue.path}</code></p>)}
    {pending !== null && <div role="group" aria-label="Resolve map colour overrides">
      <p>Adopt shared {pending} for all Scenes using this map? This removes every legacy colour override listed above.</p>
      <button type="button" disabled={locked} onClick={() => void apply(pending, true)}>Adopt shared {pending}</button>
      <button type="button" disabled={working} onClick={() => { setPending(null); setError(""); }}>Keep existing colours</button>
    </div>}
    {error && <p role="alert">{error}</p>}
  </section>;
}
