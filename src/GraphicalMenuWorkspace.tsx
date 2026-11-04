import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { SquareMousePointer } from "lucide-react";
import type { ProjectDocument, SceneDocument, SceneObject, RuntimeTextProfile, ObjectInversionCapability, PreviewSnapshot } from "./types";
import { newMenuPage, newMenuEntry, menuId, type MenuComponent, type MenuSelection, type MenuObjectBinding } from "./menuComponent";
import { bindMenuGraphic, menuGraphicAppearance, menuPageHierarchy, menuGraphicCreation } from "./graphicalMenu";
import { MenuOpeningEditor } from "./MenuOpeningEditor";
import { MenuGraphicBindingEditor } from "./MenuGraphicBindingEditor";
import { MenuInventoryEditor } from "./MenuInventoryEditor";
import { SceneObjectInspector } from "./SceneObjectInspector";
import { FramePreviewCanvas, FramebufferCanvas } from "./FramebufferCanvas";
import { MapActorPreview } from "./MapActorPreview";
import { mapActorAnimation } from "./mapViewModel";
import { primitiveBoundsFromPoints, lineDirectionFromPoints, type PlacementPoint, type PlacementPrimitiveKind } from "./placementGeometry";

type Tool = "select" | "sprite" | "animation" | "text" | "rectangle" | "circle" | "line";
type Appearance = "normal" | "focused" | "chosen" | "disabled";
type Command = Record<string, unknown>;

/** Static object audition only. The existing backend preview owns menu execution. */
export function GraphicalMenuWorkspace({ value, scene, document, selection, onSelect, onChange, disabled, onApply, supports,
  runtimeTextProfile, inversion, inspectorTarget, fields, onLocateOpening, onLocateObject, runtimePreview }: {
  value: MenuComponent; scene: SceneDocument; document: ProjectDocument; selection: MenuSelection; onSelect: (s: MenuSelection) => void;
  onChange: (m: MenuComponent) => void; disabled: boolean; onApply: (commands: Command[], menuDraft?: MenuComponent) => Promise<boolean>; supports: (kind: string) => boolean;
  runtimeTextProfile?: RuntimeTextProfile | null; inversion?: ObjectInversionCapability;
  inspectorTarget?: HTMLElement | null; fields: ReactNode; onLocateOpening?: (id?: string) => void; onLocateObject?: (scene: string, object: string) => void;
  runtimePreview?: PreviewSnapshot | null;
}) {
  const pageId = selection.kind === "menu" ? value.root_page : selection.pageId;
  const page = value.pages.find(p => p.page_id === pageId) ?? value.pages[0];
  const bindings = value.presentation.kind === "objects" ? value.presentation.bindings : [];
  const [graphic, setGraphic] = useState<string | null>(null), [tool, setTool] = useState<Tool>("select");
  const [frameId, setFrame] = useState(""), [clipId, setClip] = useState(""), [assetId, setAsset] = useState("");
  const [zoom, setZoom] = useState(3), [appearance, setAppearance] = useState<Appearance>("normal"), [showHidden, setShowHidden] = useState(false);
  const [live, setLive] = useState(false), showLive = live && !!runtimePreview;
  const [temporary, setTemporary] = useState<{ id?: string; x: number; y: number; width?: number; height?: number } | null>(null);
  const [adding, setAdding] = useState(false), [error, setError] = useState("");
  const gesture = useRef<{ start: PlacementPoint; object?: SceneObject; origin?: PlacementPoint; binding?: MenuObjectBinding; appearance?: Appearance } | null>(null);
  const canvas = useRef<HTMLDivElement>(null), latest = useRef(value); latest.current = value;
  useEffect(() => { if (bindings.find(b => b.object_ref === graphic)?.page_ref !== pageId) setGraphic(null); setTemporary(null); gesture.current = null; }, [pageId]);
  const selectedObject = scene.objects?.find(o => o.object_id === graphic), selectedBinding = bindings.find(b => b.object_ref === graphic);
  const entryId = selection.kind === "entry" ? selection.entryId : selectedBinding?.entry_ref;
  const choose = (s: MenuSelection) => { setLive(false); setGraphic(null); onSelect(s); };
  const selectGraphic = (id: string) => { const binding = bindings.find(b => b.object_ref === id); if (binding) onSelect(binding.entry_ref ? { kind: "entry", pageId: binding.page_ref, entryId: binding.entry_ref } : { kind: "page", pageId: binding.page_ref }); setGraphic(id); };
  const busy = disabled || adding || showLive;
  const point = (e: PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); return { x: Math.round(Math.max(0, Math.min(167, (e.clientX - r.left) / zoom))), y: Math.round(Math.max(0, Math.min(143, (e.clientY - r.top) / zoom))) }; };
  const frames = document.compiled_asset_frames ?? [], clips = document.animations ?? [];
  const selectedFrame = frames.find(f => f.frame_id === (tool === "animation" ? clips.find(c => c.animation_id === clipId)?.frame_refs[0] : frameId));
  const primitive: PlacementPrimitiveKind = tool === "circle" ? "ellipse" : tool === "line" ? "line" : "outline_rect";
  const create = async (start: PlacementPoint, end: PlacementPoint) => {
    if (!page || tool === "select" || busy || !supports("object.add")) return;
    setError(""); setAdding(true);
    try {
      const id = menuId("menu_graphic", scene.objects?.map(o => o.object_id) ?? []);
      let object: SceneObject;
      const base = { object_id: id, display_name: tool === "animation" ? "Animation" : tool[0].toUpperCase() + tool.slice(1), layer: "UI" as const, z_order: Math.max(0, ...(scene.objects ?? []).map(o => o.z_order)) + 1 };
      if (tool === "sprite" || tool === "animation") {
        if (!selectedFrame) throw new Error("Choose artwork from the imported assets, then click the page.");
        object = { ...base, kind: "sprite", width: selectedFrame.width, height: selectedFrame.height, defaults: { ...start, visible: true, visual_ref: selectedFrame.frame_id } };
      } else {
        const { x, y, width, height } = primitiveBoundsFromPoints(primitive, start, end);
        object = tool === "text" ? { ...base, kind: "text", text: "Text", font_id: runtimeTextProfile?.font_ids[0], scale: runtimeTextProfile?.scale.minimum ?? 1, alignment: "left",
          width: Math.max(32, width), height: Math.max(8, height), defaults: { x, y, visible: true } }
          : { ...base, kind: primitive, width, height, defaults: { x, y, visible: true }, ...(tool === "line" ? { line_direction: lineDirectionFromPoints(start, end) } : {}) };
      }
      const commands: Command[] = [{ kind: "object.add", scene_id: scene.scene_id, object }];
      if (tool === "animation") commands.push({ kind: "object.bind_animation", scene_id: scene.scene_id, object_id: id, animation_ref: clipId });
      const transaction = menuGraphicCreation(scene, latest.current, commands, { object_ref: id, page_ref: page.page_id });
      if (await onApply(transaction.commands, transaction.menuDraft)) {
        setGraphic(id); setTool("select");
      }
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setAdding(false); }
  };
  const applyObject = async (commands: Command[]) => {
    const removed = commands.filter(c => c.kind === "object.delete").map(c => String(c.object_id));
    const authored = scene.menu_component;
    const cleanup: Command[] = authored?.presentation.kind === "objects" && removed.length ? [
      ...authored.presentation.bindings.filter(b => removed.includes(b.object_ref)).map(b => ({ kind: "scene.menu.binding.remove", scene_id: scene.scene_id, object_ref: b.object_ref })),
      { kind: "scene.menu.scope.set", scene_id: scene.scene_id, scope: { machines: authored.scope?.machines ?? [], objects: authored.scope?.objects.filter(id => !removed.includes(id)) ?? [] } },
    ] : [];
    const menuDraft = removed.length && value.presentation.kind === "objects" && JSON.stringify(value) !== JSON.stringify(authored)
      ? { ...value, scope: { machines: value.scope?.machines ?? [], objects: value.scope?.objects.filter(id => !removed.includes(id)) ?? [] }, presentation: { ...value.presentation, bindings: bindings.filter(b => !removed.includes(b.object_ref)) } } : undefined;
    if (!await onApply([...cleanup, ...commands], menuDraft)) return false;
    if (removed.length) setGraphic(null);
    return true;
  };
  const inspector = <>{selectedObject && selectedBinding ? <>
    <button onClick={() => setGraphic(null)}>Page / entry properties</button>
    <MenuGraphicBindingEditor menu={value} binding={selectedBinding} object={selectedObject} document={document} disabled={busy}
      onChange={b => onChange(bindMenuGraphic(value, b))} onSelectEntry={(pageId, entryId) => choose({ kind: "entry", pageId, entryId })} />
    <SceneObjectInspector scene={scene} object={selectedObject} label={selectedObject.display_name ?? selectedObject.object_id} stateIds={[]} ownership={null}
      frames={frames} clips={clips} assets={document.assets ?? []} busy={busy} supports={supports} onApply={applyObject} runtimeTextProfile={runtimeTextProfile} inversion={inversion} document={document} />
    {!["sprite", "text"].includes(selectedObject.kind) && <small>This shape's size is chosen while drawing. Resizing existing shapes is not available yet.</small>}
    </> : fields}
    <MenuInventoryEditor document={document} disabled={busy} onApply={onApply} onLocate={onLocateObject} />
    <details><summary>Menu ownership</summary><p>Page graphics belong to this Menu. Gameplay objects and variable owners stay outside it.</p>
      {scene.machine_logic?.machines.map(m => <label key={m.machine_id}><input type="checkbox" disabled={busy} checked={value.scope?.machines.includes(m.machine_id) ?? false} onChange={e => onChange({ ...value, scope: { objects: value.scope?.objects ?? [], machines: e.target.checked ? [...(value.scope?.machines ?? []), m.machine_id] : value.scope?.machines.filter(id => id !== m.machine_id) ?? [] } })} />{m.display_name}</label>)}
    </details>
  </>;
  return <section className="graphical-menu-workspace">
    <header><strong>{page?.title || "Menu"}</strong><span>168 × 144</span><label>Zoom <select value={zoom} onChange={e => setZoom(Number(e.target.value))}>{[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n * 100}%</option>)}</select></label>
      <label>Appearance <select value={appearance} onChange={e => setAppearance(e.target.value as Appearance)}><option value="normal">Normal</option><option value="focused">Focused</option><option value="chosen">Chosen (pending)</option><option value="disabled">Unavailable</option></select></label>
      <label><input type="checkbox" checked={showHidden} onChange={e => setShowHidden(e.target.checked)} />Show hidden graphics</label>
      <label><input type="checkbox" checked={showLive} disabled={!runtimePreview} onChange={e => setLive(e.target.checked)} />Live device</label><small>{showLive ? "Backend framebuffer · use emulator controls" : "Design preview · Run uses the backend"}</small>
    </header>
    {runtimePreview && <MenuRuntimeStatus menu={value} preview={runtimePreview} />}
    <MenuOpeningEditor scene={scene} menuId={value.menu_id} disabled={busy} onApply={onApply} onLocate={onLocateOpening} />
    <div className="graphical-menu-body">
      <nav className="menu-page-tree" aria-label="Menu page hierarchy"><button onClick={() => choose({ kind: "menu" })}>Menu settings</button>
        {menuPageHierarchy(value).map(({ page: p, depth, unlinked }) => <div key={p.page_id} style={{ marginLeft: Math.min(depth, 4) * 10 }} className={p.page_id === page?.page_id ? "current" : ""}>
          <button aria-pressed={selection.kind === "page" && selection.pageId === p.page_id} onClick={() => choose({ kind: "page", pageId: p.page_id })}><strong>{p.title}</strong>{p.page_id === value.root_page ? <small>Root</small> : unlinked && <small>Not linked from a parent</small>}</button>
          {p.entries.map(e => <button key={e.entry_id} className="menu-tree-entry" aria-pressed={selection.kind === "entry" && selection.entryId === e.entry_id && selection.pageId === p.page_id} onClick={() => choose({ kind: "entry", pageId: p.page_id, entryId: e.entry_id })}>{e.label || "Unnamed entry"}{e.kind === "submenu" && <small>→ {value.pages.find(a => a.page_id === e.page_ref)?.title || "Choose page"}</small>}</button>)}
        </div>)}
        <button disabled={busy} onClick={() => { const p = newMenuPage(value); onChange({ ...value, pages: [...value.pages, p] }); choose({ kind: "page", pageId: p.page_id }); }}>+ Page</button>
        {page && <label>Add entry<select value="" disabled={busy} onChange={e => { if (!e.target.value) return; const entry = newMenuEntry(page, e.target.value as "choice"); onChange({ ...value, pages: value.pages.map(p => p.page_id === page.page_id ? { ...p, entries: [...p.entries, entry] } : p) }); choose({ kind: "entry", pageId: page.page_id, entryId: entry.entry_id }); }}>
          <option value="">Choose type…</option><option value="choice">Equipment choice</option><option value="submenu">Submenu</option><option value="inventory">Inventory item</option><option value="action">Apply / Cancel</option><option value="event">Custom event</option>
        </select></label>}
        <details><summary>Page graphics</summary>{bindings.filter(b => b.page_ref === page?.page_id).map(b => <button key={b.object_ref} aria-pressed={graphic === b.object_ref} onClick={() => selectGraphic(b.object_ref)}>{scene.objects?.find(o => o.object_id === b.object_ref)?.display_name ?? b.object_ref}{b.entry_ref ? "" : " · decoration"}</button>)}</details>
        {bindings.some(b => !value.pages.some(p => p.page_id === b.page_ref)) && <details open><summary>Graphics needing a page</summary>{bindings.filter(b => !value.pages.some(p => p.page_id === b.page_ref)).map(b => <button key={b.object_ref} onClick={() => selectGraphic(b.object_ref)}>{scene.objects?.find(o => o.object_id === b.object_ref)?.display_name ?? b.object_ref}</button>)}</details>}
        <label>Use existing Scene object<select value="" disabled={busy || !page} onChange={e => { if (!e.target.value || !page) return; onChange(bindMenuGraphic(value, { object_ref: e.target.value, page_ref: page.page_id })); setGraphic(e.target.value); }}><option value="">Choose object…</option>
          {scene.objects?.filter(o => !bindings.some(b => b.object_ref === o.object_id) && !scene.machine_logic?.world_positions?.some(p => p.object_ref === o.object_id)).map(o => <option key={o.object_id} value={o.object_id}>{o.display_name ?? o.object_id}</option>)}
        </select></label>
      </nav>
      <div className="menu-page-design">
        <div className="placement-tool-palette menu-placement-palette" aria-label="Page placement tools">
          {(["select", "sprite", "animation", "text", "rectangle", "circle", "line"] as const).map(t => <button key={t} aria-label={t === "select" ? "Select and move objects" : `Add ${t}`} title={t === "select" ? "Select and move objects" : `Add ${t}`} className={tool === t ? "active" : ""}
            disabled={busy || !page || (t !== "select" && !supports("object.add")) || (t === "text" && !runtimeTextProfile?.supported)} onClick={() => { setTool(t); setTemporary(null); gesture.current = null; }}>
            {t === "select" ? <SquareMousePointer className="placement-select-icon" /> : <img className="studio-ui-icon" src={`/ui-icons/${t}.png`} alt="" />}</button>)}
        </div>
        {(tool === "sprite" || tool === "animation") && <div className="menu-artwork-picker"><label>Imported artwork<select value={assetId} onChange={e => setAsset(e.target.value)}><option value="">All assets</option>{document.assets?.map(a => <option key={a.asset_id} value={a.asset_id}>{a.display_name ?? a.asset_id}</option>)}</select></label>
          <div>{(tool === "sprite" ? frames.filter(f => !assetId || f.asset_id === assetId).map(f => ({ id: f.frame_id, frame: f, label: document.assets?.find(a => a.asset_id === f.asset_id)?.display_name ?? f.frame_id })) : clips.map(c => ({ id: c.animation_id, frame: frames.find(f => f.frame_id === c.frame_refs[0]), label: c.animation_id })).filter(c => c.frame && (!assetId || c.frame.asset_id === assetId))).map(({ id, frame, label }) => frame && <button key={id} title={label} aria-label={label} aria-pressed={(tool === "sprite" ? frameId : clipId) === id} onClick={() => tool === "sprite" ? setFrame(id) : setClip(id)}><FramePreviewCanvas frame={frame} /></button>)}</div>
          {!frames.length && <p>Import artwork in Assets, then place it here.</p>}
        </div>}
        <div className="menu-device-stage"><div className={`menu-device-canvas tool-${tool}`} ref={canvas} style={{ width: 168 * zoom, height: 144 * zoom }} role="group" aria-label={`${page?.title ?? "Empty page"} device canvas`}
          onPointerDown={e => { if (e.button !== 0 || busy) return; if (tool === "select" && !gesture.current && page) choose({ kind: "page", pageId: page.page_id }); if (!gesture.current) gesture.current = { start: point(e) }; e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault(); }}
          onPointerMove={e => { const g = gesture.current; if (!g) return; const p = point(e); if (g.object) setTemporary({ id: g.object.object_id, x: g.origin!.x + p.x - g.start.x, y: g.origin!.y + p.y - g.start.y }); else if (!["select", "sprite", "animation"].includes(tool)) setTemporary(primitiveBoundsFromPoints(primitive, g.start, p)); }}
          onPointerCancel={() => { gesture.current = null; setTemporary(null); }}
          onPointerUp={e => { const g = gesture.current; gesture.current = null; setTemporary(null); if (!g) return; const p = point(e);
            if (g.object) { const x = g.origin!.x + p.x - g.start.x, y = g.origin!.y + p.y - g.start.y; if (x !== g.origin!.x || y !== g.origin!.y) {
              if (g.binding && g.appearance !== "normal") { const key = g.appearance === "focused" ? "when_selected" : g.appearance === "chosen" ? "when_chosen" : "when_disabled";
                onChange(bindMenuGraphic(value, { ...g.binding, [key]: { ...g.binding[key], x, y } }));
              } else void onApply([{ kind: "object.set_defaults", scene_id: scene.scene_id, object_id: g.object.object_id, properties: { x, y } }]);
            } }
            else void create(g.start, p);
          }}>
          {showLive ? <div className="menu-device-live"><FramebufferCanvas framebuffer={runtimePreview!.framebuffer} /></div> : bindings.filter(b => b.page_ref === page?.page_id).map(binding => ({ binding, object: scene.objects?.find(o => o.object_id === binding.object_ref) })).filter(a => a.object).sort((a, b) => {
            const layers = { BACKGROUND: 0, SCENE: 1, UI: 2 }; return layers[a.object!.layer ?? "SCENE"] - layers[b.object!.layer ?? "SCENE"] || a.object!.z_order - b.object!.z_order;
          }).map(({ binding, object: found }) => {
            const object = found!, properties = menuGraphicAppearance(object, binding, binding.entry_ref === entryId ? appearance : "normal");
            if (!properties.visible && !showHidden && object.object_id !== graphic) return null;
            const pos = temporary?.id === object.object_id ? temporary : properties;
            const highlighted = object.object_id === graphic || !!entryId && binding.entry_ref === entryId;
            return <div key={object.object_id} role="button" tabIndex={0} aria-label={object.display_name ?? object.object_id} aria-pressed={highlighted} className={`menu-page-object${highlighted ? " selected" : ""}${!properties.visible ? " hidden-graphic" : ""}`}
              style={{ left: pos.x * zoom, top: pos.y * zoom, width: object.width * zoom, height: object.height * zoom, pointerEvents: tool === "select" ? "auto" : "none" }}
              onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectGraphic(object.object_id); } if (e.key === "Delete" && !busy) void applyObject([{ kind: "object.delete", scene_id: scene.scene_id, object_id: object.object_id }]); }}
              onPointerDown={e => { if (e.button !== 0 || busy || tool !== "select") return; e.currentTarget.focus(); selectGraphic(object.object_id);
                const mode = binding.entry_ref === entryId && binding.entry_ref && (appearance !== "chosen" || page?.entries.find(a => a.entry_id === binding.entry_ref)?.kind === "choice") ? appearance : "normal";
                gesture.current = { start: point(e), object, origin: { x: properties.x, y: properties.y }, binding, appearance: mode }; }}>
              <MenuObjectArtwork object={object} binding={binding} document={document} inverted={properties.inverted} zoom={zoom} />
            </div>;
          })}
          {temporary && !temporary.id && <div className="menu-draw-outline" style={{ left: temporary.x * zoom, top: temporary.y * zoom, width: (temporary.width ?? 1) * zoom, height: (temporary.height ?? 1) * zoom }} />}
        </div></div>
        <footer>{tool === "select" ? "Select a graphic to bind it · drag to move" : `Place ${tool} as page decoration, then bind it to an entry in the inspector`}
          {!showLive && bindings.some(b => b.page_ref === page?.page_id && scene.objects?.some(o => o.object_id === b.object_ref && o.kind === "text")) && <small> · Text spacing is approximate here; Live device shows the exact screen.</small>}{error && <p role="alert">{error}</p>}</footer>
      </div>
    </div>
    {inspectorTarget && createPortal(inspector, inspectorTarget)}
  </section>;
}

export function MenuRuntimeStatus({ menu, preview }: { menu: MenuComponent; preview: PreviewSnapshot }) {
  const live = preview.menu_component, page = menu.pages.find(p => p.page_id === live?.page_id);
  const choice = (id: string, value: unknown) => menu.pages.flatMap(p => p.entries).find(e => e.kind === "choice" && e.draft_ref === id && e.value === value)?.label ?? (value === undefined ? "—" : String(value));
  return <div className="menu-runtime-status"><strong>{live?.visible ? `Live · ${page?.title ?? live.page_id}` : "Live · Menu closed"}</strong>
    {live?.visible && <span>Focused: {page?.entries.find(e => e.entry_id === live.selected_entry)?.label ?? "None"}</span>}
    {menu.drafts.map(d => <span key={d.draft_id}>{d.draft_id} · {live?.visible && <>Chosen: {choice(d.draft_id, live.drafts[d.draft_id])} · </>}Applied: {choice(d.draft_id, d.source.variable_scope === "package" ? preview.package_variables?.[d.source.variable_ref] : preview.variables[d.source.variable_ref])}</span>)}
  </div>;
}

function MenuObjectArtwork({ object, binding, document, inverted, zoom }: { object: SceneObject; binding: MenuObjectBinding; document: ProjectDocument; inverted?: boolean; zoom: number }) {
  if (object.kind === "sprite") {
    const frame = document.compiled_asset_frames?.find(f => f.frame_id === object.defaults.visual_ref) ?? document.compiled_asset_frames?.find(f => f.frame_id === document.animations?.find(c => c.animation_id === object.animation_ref)?.frame_refs[0]);
    return frame ? <MapActorPreview frame={frame} animation={mapActorAnimation(document, object.animation_ref)} inverted={inverted} zoom={zoom} /> : <span>Missing artwork</span>;
  }
  const ink = inverted ? "#f2f4f0" : "#111412", width = object.width, height = object.height;
  if (object.kind === "text") {
    const text = binding.quantity_item_ref ? String(document.project?.inventory?.items.find(i => i.item_id === binding.quantity_item_ref)?.initial_count ?? "?") : typeof object.text === "string" ? object.text : "Bound text";
    return <span className="menu-author-text" title="Authoring text approximation; Run renders the device font" style={{ fontSize: 8 * (object.scale ?? 1) * zoom, lineHeight: 1, color: ink, textAlign: object.alignment }}>{text}</span>;
  }
  return <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} style={{ display: "block" }} fill={object.kind.startsWith("filled_") ? ink : "none"} stroke={ink} strokeWidth={1} shapeRendering="crispEdges">
    {object.kind === "line" ? <line x1={0.5} y1={object.line_direction === "up_right" ? height - 0.5 : 0.5} x2={width - 0.5} y2={object.line_direction === "up_right" ? 0.5 : height - 0.5} />
      : object.kind.includes("circle") || object.kind.includes("ellipse") ? <ellipse cx={width / 2} cy={height / 2} rx={Math.max(0, (width - 1) / 2)} ry={Math.max(0, (height - 1) / 2)} /> : <rect x={0.5} y={0.5} width={Math.max(0, width - 1)} height={Math.max(0, height - 1)} />}
  </svg>;
}
