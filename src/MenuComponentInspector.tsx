import { useState } from "react";
import { createPortal } from "react-dom";
import { MenuPagesWorkspace } from "./MenuPagesWorkspace";
import { GraphicalMenuWorkspace } from "./GraphicalMenuWorkspace";
import { menuPageSetupCommands } from "./graphicalMenu";
import type { ProjectDocument, SceneDocument, RuntimeTextProfile, ObjectInversionCapability, PreviewSnapshot } from "./types";
import type { SceneLayout } from "../electron/studioLayout";
import type { AutomaticEditorContext, AutomaticSaveResult } from "./automaticEditorQueue";
import { useAutomaticEditor } from "./useAutomaticEditor";
import { ActionDraftSelect } from "./actionDraft";
import { presentationVariables } from "./presentationBindings";
import { MenuConditionFields } from "./MenuConditionFields";
import { newMenuComponent, newMenuPage, newMenuEntry, changeMenuEntryKind, moveMenuEntry, menuId, menuInputLabel, sceneMenuComponent,
  type MenuComponent, type MenuComponentCapability, type MenuComponentSnapshot, type MenuPage, type MenuEntry, type MenuSelection } from "./menuComponent";

export function MenuComponentInspector({ scene, document, layout, capability, disabled, saveContext, onSave, onDirty, preview, workspace = false, inspectorTarget, onLocateOpening, onApply, supports, runtimeTextProfile, inversion, onLocateObject, runtimePreview }: {
  scene: SceneDocument; document: ProjectDocument; layout: SceneLayout; capability?: MenuComponentCapability; disabled: boolean;
  saveContext: AutomaticEditorContext; onSave: (layout: SceneLayout) => Promise<AutomaticSaveResult>; onDirty: (pending: boolean) => void;
  preview?: MenuComponentSnapshot | null;
  workspace?: boolean; inspectorTarget?: HTMLElement | null; onLocateOpening?: (routeId?: string) => void;
  onApply?: (commands: Record<string, unknown>[], menuDraft?: MenuComponent) => Promise<boolean>; supports?: (kind: string) => boolean;
  runtimeTextProfile?: RuntimeTextProfile | null; inversion?: ObjectInversionCapability; onLocateObject?: (scene: string, object: string) => void;
  runtimePreview?: PreviewSnapshot | null;
}) {
  const source = sceneMenuComponent(scene, layout.menuDraft);
  const { value, edit, error, pending } = useAutomaticEditor(source, next => onSave({ ...layout, menuDraft: { value: next } }), saveContext, onDirty);
  const allowed = !!capability && [1, 2].includes(capability.source_version) && capability.host_editing;
  const [selection, setSelection] = useState<MenuSelection>({ kind: "menu" });
  const add = async () => { const menu = newMenuComponent(capability?.source_versions?.includes(2) || capability?.source_version === 2 ? 2 : 1);
    const setup = menu.version === 2 ? menuPageSetupCommands(scene) : [];
    if (setup.length && (!onApply || !await onApply(setup))) return;
    if (!capability?.opening) menu.open = { action_ref: "" }; edit(menu); setSelection({ kind: "page", pageId: menu.root_page }); };
  const fields = <section className="inspector-section menu-component-editor" id="menu-component-inspector">
    <h3>{value?.pages.find(p => p.page_id === value.root_page)?.title || "Menu"} · Menu component</h3>
    {!value ? <button disabled={disabled || !allowed || !!scene.machine_logic?.execution_scopes} onClick={add}>Add Menu component</button>
      : <MenuComponentFields value={value} scene={scene} document={document} capability={capability} disabled={disabled || !allowed} onChange={edit} preview={workspace ? null : preview}
          propertiesOnly={workspace} selection={workspace ? selection : undefined} onSelect={workspace ? setSelection : undefined} />}
    {layout.menuDraft && <p role="status">{layout.menuDraft.problem ?? "Incomplete menu edits are kept; complete its pages and bindings before Run."}</p>}
    {error && <p role="alert">Edit not stored: {error}</p>}
  </section>;
  if (!workspace) return fields;
  if (value?.version === 2 && value.presentation.kind === "objects" && onApply && supports) return <GraphicalMenuWorkspace
    value={value} scene={scene} document={document} selection={selection} onSelect={setSelection} onChange={edit} disabled={disabled || !allowed || pending}
    onApply={onApply} supports={supports} runtimeTextProfile={runtimeTextProfile} inversion={inversion} inspectorTarget={inspectorTarget} fields={fields}
    onLocateOpening={onLocateOpening} onLocateObject={onLocateObject} runtimePreview={runtimePreview} />;
  return <section className="menu-workspace">
    {value ? <MenuPagesWorkspace value={value} scene={scene} capability={capability} disabled={disabled || !allowed}
      selection={selection} onSelect={setSelection} onChange={edit} preview={preview} onLocateOpening={onLocateOpening} />
      : <div className="menu-workspace-empty"><h2>Menu</h2><p>Create pages and entries, then connect an Open Menu action from a State input.</p><button disabled={disabled || !allowed || !!scene.machine_logic?.execution_scopes} onClick={add}>Add Menu component</button></div>}
    {inspectorTarget && createPortal(fields, inspectorTarget)}
  </section>;
}

export function MenuComponentFields({ value, scene, document, capability, disabled, onChange, preview, selection, onSelect, propertiesOnly = false }: {
  value: MenuComponent; scene: SceneDocument; document: ProjectDocument; capability?: MenuComponentCapability; disabled: boolean;
  onChange: (next: MenuComponent | null) => void; preview?: MenuComponentSnapshot | null;
  selection?: MenuSelection; onSelect?: (selection: MenuSelection) => void; propertiesOnly?: boolean;
}) {
  const [localSelection, setLocalSelection] = useState<MenuSelection>({ kind: "page", pageId: value.root_page });
  const selected = selection ?? localSelection, select = onSelect ?? setLocalSelection;
  const pageId = selected.kind === "menu" ? value.root_page : selected.pageId, entryId = selected.kind === "entry" ? selected.entryId : "";
  const page = value.pages.find(p => p.page_id === pageId) ?? value.pages[0];
  const entry = page?.entries.find(e => e.entry_id === entryId);
  const listPresentation = value.presentation.kind === "objects" ? null : value.presentation;
  const variables = presentationVariables(document, scene), inputs = scene.input_actions ?? [];
  const editPage = (next: MenuPage) => onChange({ ...value, pages: value.pages.map(p => p.page_id === next.page_id ? next : p) });
  const editEntry = (next: MenuEntry) => editPage({ ...page, entries: page.entries.map(e => e.entry_id === next.entry_id ? next : e) });
  const draftVariable = (id: string) => { const d = value.drafts.find(d => d.draft_id === id); return variables.find(v => v.variable_scope === d?.source.variable_scope && v.variable_id === d.source.variable_ref); };
  const addEntry = (kind: MenuEntry["kind"]) => { const next = newMenuEntry(page, kind); editPage({ ...page, entries: [...page.entries, next] }); select({ kind: "entry", pageId: page.page_id, entryId: next.entry_id }); };
  const limit = capability?.source_limits;
  const full = !!limit && (page?.entries.length >= limit.entries_per_page || value.pages.reduce((n, p) => n + p.entries.length, 0) >= limit.entries);
  const pageOptions = value.pages.map(p => <option key={p.page_id} value={p.page_id}>{p.title || p.page_id}</option>);
  return <>
    <MenuComponentPreview value={value} preview={preview} />
    <fieldset disabled={disabled} className="menu-component-fields">
      {!propertiesOnly && <><p>Choices → staged selection → Confirm → bound variable. Back at the root cancels changes.</p>
      <div className="menu-pages" aria-label="Menu pages">{value.pages.map(p => <button key={p.page_id} aria-pressed={p.page_id === page?.page_id} onClick={() => select({ kind: "page", pageId: p.page_id })}>{p.title || "Untitled page"}{p.page_id === value.root_page ? " · Root" : ""}</button>)}
        <button disabled={!!limit && value.pages.length >= limit.pages} onClick={() => { const p = newMenuPage(value); onChange({ ...value, pages: [...value.pages, p] }); select({ kind: "page", pageId: p.page_id }); }}>Add page</button>
      </div>
      {value.pages.some(p => p.page_id !== value.root_page && !value.pages.some(parent => parent.entries.some(e => e.kind === "submenu" && e.page_ref === p.page_id))) && <p>A new page joins the menu when a submenu entry points to it, or when you select it as the root page.</p>}</>}
      {page && (!propertiesOnly || selected.kind !== "menu") && <>
        {(!propertiesOnly || selected.kind === "page") && <label>Page title<input value={page.title} onChange={e => editPage({ ...page, title: e.target.value })} /></label>}
        {!propertiesOnly && <>
        <ol className="menu-entry-list">{page.entries.map((e, i) => <li key={e.entry_id} className={entryId === e.entry_id ? "selected" : ""}>
          <button aria-pressed={entryId === e.entry_id} onClick={() => select({ kind: "entry", pageId: page.page_id, entryId: e.entry_id })}><strong>{e.label || "Untitled entry"}</strong><small>{e.kind === "submenu" ? `Open ${value.pages.find(p => p.page_id === e.page_ref)?.title ?? "(choose page)"}` : e.kind === "action" ? e.operation === "confirm" ? "Confirm and close" : "Cancel and close" : "Choice"}</small></button>
          <button title="Move entry up" aria-label={`Move ${e.label} up`} disabled={i === 0} onClick={() => editPage(moveMenuEntry(page, e.entry_id, -1))}>↑</button>
          <button title="Move entry down" aria-label={`Move ${e.label} down`} disabled={i === page.entries.length - 1} onClick={() => editPage(moveMenuEntry(page, e.entry_id, 1))}>↓</button>
        </li>)}</ol>
        <div className="flow-inline-tools"><button disabled={full} onClick={() => addEntry("choice")}>Add choice</button><button disabled={full} onClick={() => addEntry("submenu")}>Add submenu entry</button><button disabled={full} onClick={() => addEntry("action")}>Add Confirm/Cancel entry</button></div></>}
        {entry && <fieldset className="menu-entry-editor"><legend>{entry.label || "New entry"}</legend>
          <label>{listPresentation ? "Label" : "Entry name (editor only)"}<input value={entry.label} onChange={e => editEntry({ ...entry, label: e.target.value })} /></label>
          <label>Item type<select value={entry.kind} onChange={e => editEntry(changeMenuEntryKind(entry, e.target.value as MenuEntry["kind"]))}>{(capability?.entry_kinds_by_version?.[value.version] ?? capability?.entry_kinds ?? [entry.kind]).map(k => <option key={k} value={k}>{k === "action" ? "Apply / Cancel" : k === "submenu" ? "Submenu" : k === "event" ? "Custom event" : k === "inventory" ? "Inventory item" : "Equipment choice"}</option>)}</select></label>
          {entry.kind === "submenu" && <label>Destination page<ActionDraftSelect aria-label="Submenu page" value={entry.page_ref} onChange={e => editEntry({ ...entry, page_ref: e.target.value })}>{pageOptions}</ActionDraftSelect></label>}
          {entry.kind === "choice" && <>
            <label>Staged selection<ActionDraftSelect aria-label="Choice binding" value={entry.draft_ref} onChange={e => editEntry({ ...entry, draft_ref: e.target.value, value: draftVariable(e.target.value)?.value_type === "int32" ? 0 : false })}>{value.drafts.map(d => <option key={d.draft_id} value={d.draft_id}>{d.draft_id} → {d.source.variable_ref || "(unbound)"}</option>)}</ActionDraftSelect></label>
            <details open={!entry.draft_ref}><summary>Value mapping</summary><p>{entry.label} → {entry.draft_ref || "Choose staged selection"}</p>
              {draftVariable(entry.draft_ref)?.value_type === "int32" ? <label>Value<input type="number" step={1} value={Number(entry.value)} onChange={e => { if (e.target.value && Number.isInteger(Number(e.target.value))) editEntry({ ...entry, value: Number(e.target.value) }); }} /></label>
                : <label>Value<select value={String(entry.value)} onChange={e => editEntry({ ...entry, value: e.target.value === "true" })}><option value="false">False</option><option value="true">True</option></select></label>}
            </details>
          </>}
          {entry.kind === "action" && <label>On Activate<select value={entry.operation} onChange={e => editEntry({ ...entry, operation: e.target.value as "confirm" | "cancel" })}>{(capability?.action_operations ?? [entry.operation]).map(op => <option key={op} value={op}>{op === "confirm" ? "Confirm all choices and close" : "Cancel changes and close"}</option>)}</select></label>}
          {entry.kind === "event" && <fieldset><legend>Custom activation</legend>
            <ActionDraftSelect aria-label="Menu-owned machine" value={entry.machine_ref} onChange={e => editEntry({ ...entry, machine_ref: e.target.value })}>{scene.machine_logic?.machines.filter(m => value.scope?.machines.includes(m.machine_id)).map(m => <option key={m.machine_id} value={m.machine_id}>{m.display_name}</option>)}</ActionDraftSelect>
            <ActionDraftSelect aria-label="Activation event" value={entry.event_ref} onChange={e => editEntry({ ...entry, event_ref: e.target.value })}>{scene.machine_logic?.events.map(e => <option key={e.event_id} value={e.event_id}>{e.display_name}</option>)}</ActionDraftSelect>
          </fieldset>}
          {value.version === 2 && (entry.kind === "choice" || entry.kind === "inventory") && <fieldset><legend>Inventory availability</legend>
            <label>Inventory item<select value={entry.inventory_item_ref ?? ""} onChange={e => { const next = { ...entry }; if (e.target.value || entry.kind === "inventory") next.inventory_item_ref = e.target.value; else delete next.inventory_item_ref; editEntry(next); }}>
              <option value="">No inventory restriction</option>{document.project?.inventory?.items.map(item => <option key={item.item_id} value={item.item_id}>{item.display_name}</option>)}
            </select></label><small>Hidden while this item's count is zero. Graphics and activation are configured separately; additional conditions can restrict visibility or selection.</small>
            {entry.kind === "inventory" && <p>This catalog entry displays inventory; Activate has no authored operation.</p>}
          </fieldset>}
          <details><summary>Visibility and availability</summary>{(["visible_when", "enabled_when"] as const).map(key => <fieldset key={key}><legend>{key === "visible_when" ? "Visible when" : "Enabled when"}</legend><MenuConditionFields value={entry[key] ?? true} scene={scene} document={document} onChange={condition => { const next = { ...entry }; if (condition === true) delete next[key]; else next[key] = condition; editEntry(next); }} /></fieldset>)}
            <label>Disabled reason<input value={entry.disabled_reason ?? ""} onChange={e => { const next = { ...entry }; if (e.target.value) next.disabled_reason = e.target.value; else delete next.disabled_reason; editEntry(next); }} /></label>
          </details>
          {value.version === 2 && <details><summary>Directional neighbors</summary><p>These connections are independent of graphic positions.</p>
            {(["left", "right", "up", "down"] as const).map(direction => <label key={direction}>{direction}<select value={page.neighbors?.[entry.entry_id]?.[direction] ?? ""} onChange={e => {
              const neighbors = structuredClone(page.neighbors ?? {}), edges = { ...neighbors[entry.entry_id] };
              if (e.target.value) edges[direction] = e.target.value; else delete edges[direction]; neighbors[entry.entry_id] = edges; editPage({ ...page, neighbors });
            }}><option value="">Default navigation policy</option>{page.entries.map(e => <option key={e.entry_id} value={e.entry_id}>{e.label}</option>)}</select></label>)}
          </details>}
          <button onClick={() => { editPage({ ...page, entries: page.entries.filter(e => e.entry_id !== entry.entry_id) }); select({ kind: "page", pageId: page.page_id }); }}>Remove entry</button>
        </fieldset>}
        {(!propertiesOnly || selected.kind === "page") && <>
        <details><summary>Selection and confirmation</summary>
          {page.choice_mode === "stage_on_navigation" && page.entries.some(e => e.kind !== "choice") && <p>Staging on navigation requires a page of choices only. Use Highlight only for a mixed page, or put its submenus on a separate parent page.</p>}
          <label>Initial selection<select value={page.initial_draft ? `draft:${page.initial_draft}` : page.initial_entry ? `entry:${page.initial_entry}` : "first"} onChange={e => { const { initial_entry, initial_draft, ...p } = page; editPage(e.target.value.startsWith("draft:") ? { ...p, initial_draft: e.target.value.slice(6) } : e.target.value.startsWith("entry:") ? { ...p, initial_entry: e.target.value.slice(6) } : p); }}>
            <option value="first">First available entry</option>{value.drafts.map(d => <option key={d.draft_id} value={`draft:${d.draft_id}`}>Current {d.source.variable_ref || d.draft_id}</option>)}{page.entries.map(e => <option key={e.entry_id} value={`entry:${e.entry_id}`}>{e.label}</option>)}
          </select></label>
          <label>Navigation<select value={page.choice_mode ?? "highlight"} onChange={e => editPage({ ...page, choice_mode: e.target.value as MenuPage["choice_mode"] })}>{(capability?.choice_modes ?? [page.choice_mode ?? "highlight"]).map(m => <option key={m} value={m}>{m === "highlight" ? "Highlight only; Activate stages choice" : "Stage the highlighted choice"}</option>)}</select></label>
          <label>Activate a choice<select value={page.choice_result ?? "stay"} onChange={e => editPage({ ...page, choice_result: e.target.value as MenuPage["choice_result"] })}>{(capability?.choice_results ?? [page.choice_result ?? "stay"]).map(r => <option key={r} value={r}>{r === "confirm" ? "Confirm and close" : r === "back" ? "Stage and return to parent" : "Stage and stay on page"}</option>)}</select></label>
        </details>
        <button disabled={page.page_id === value.root_page} title="Removes this page and entries that open it; its child pages remain as drafts" onClick={() => { onChange({ ...value, pages: value.pages.filter(p => p.page_id !== page.page_id).map(p => ({ ...p, entries: p.entries.filter(e => e.kind !== "submenu" || e.page_ref !== page.page_id) })) }); select({ kind: "menu" }); }}>Remove page</button></>}
      </>}
      {(!propertiesOnly || selected.kind === "menu") && <>
      <details><summary>Shared controls and opening</summary>
        <label>Root page<select value={value.root_page} onChange={e => onChange({ ...value, root_page: e.target.value })}>{pageOptions}</select></label>
        {value.open ? <><label>Legacy opening input<ActionDraftSelect aria-label="Opening input" value={value.open.action_ref} onChange={e => onChange({ ...value, open: { ...value.open, action_ref: e.target.value } })}>{inputs.map(i => <option key={i.action_id} value={i.action_id}>{menuInputLabel(i)}</option>)}</ActionDraftSelect></label>
        <fieldset><legend>Open when</legend><MenuConditionFields value={value.open.when ?? true} scene={scene} document={document} onChange={when => { const { when: old, ...open } = value.open!; onChange({ ...value, open: when === true ? open : { ...open, when } }); }} /></fieldset></>
        : <p>Opening is connected in States: add an Open Menu action to an input response. The State and its checks determine when it opens.</p>}
        {(["previous", "next", "activate", "back"] as const).map(control => <fieldset key={control}><legend>{control[0].toUpperCase() + control.slice(1)}</legend>{inputs.map(i => <label key={i.action_id}><input type="checkbox" checked={value.input_map[control].includes(i.action_id)} onChange={e => onChange({ ...value, input_map: { ...value.input_map, [control]: e.target.checked ? [...value.input_map[control], i.action_id] : value.input_map[control].filter(id => id !== i.action_id) } })} />{menuInputLabel(i)}</label>)}</fieldset>)}
        <label>List ends<select value={String(value.wrap)} onChange={e => onChange({ ...value, wrap: e.target.value === "true" })}><option value="false">Clamp</option><option value="true">Wrap</option></select></label>
        <label><input type="checkbox" checked={value.hide_world} onChange={e => onChange({ ...value, hide_world: e.target.checked })} />Hide world while paused</label>
        <p>Menu controls apply while the Menu has focus. Back returns to the parent page; Back at the root cancels.</p>
      </details>
      <details><summary>Staged choices and ownership</summary>
        {value.drafts.map((d, i) => <fieldset key={d.draft_id}><legend>{d.draft_id}</legend>
          <p>{value.pages.flatMap(p => p.entries).filter((e): e is Extract<MenuEntry, { kind: "choice" }> => e.kind === "choice" && e.draft_ref === d.draft_id).map(e => e.label).join(" / ") || "No choices bound"} → staged selection → Confirm → {d.source.variable_ref || "Choose variable"}</p>
          <label>Confirmed variable<ActionDraftSelect aria-label="Confirmed variable" value={`${d.source.variable_scope}:${d.source.variable_ref}`} onChange={e => { const v = variables.find(v => `${v.variable_scope}:${v.variable_id}` === e.target.value)!; onChange({ ...value, drafts: value.drafts.map((a, n) => n === i ? { ...a, source: { variable_scope: v.variable_scope, variable_ref: v.variable_id } } : a) }); }}>{variables.map(v => <option key={`${v.variable_scope}:${v.variable_id}`} value={`${v.variable_scope}:${v.variable_id}`}>{v.variable_scope === "package" ? "Project" : "Scene"}: {v.variable_id}</option>)}</ActionDraftSelect></label>
          <button onClick={() => onChange({ ...value, drafts: value.drafts.filter((_, n) => n !== i) })}>Remove choice binding</button>
        </fieldset>)}
        <button disabled={!!limit && value.drafts.length >= limit.drafts} onClick={() => onChange({ ...value, drafts: [...value.drafts, { draft_id: menuId("selection", value.drafts.map(d => d.draft_id)), source: { variable_scope: "package", variable_ref: "" } }] })}>Add staged choice binding</button>
        <label>Variable owner<ActionDraftSelect aria-label="Apply owner" value={value.apply_owner ?? ""} onChange={e => { const { apply_owner, ...rest } = value; onChange(e.target.value ? { ...rest, apply_owner: e.target.value } : rest); }}><option value="">No owner</option>{scene.machine_logic?.machines.filter(m => !value.scope?.machines.includes(m.machine_id)).map(m => <option key={m.machine_id} value={m.machine_id}>{m.display_name}</option>)}</ActionDraftSelect></label>
        <p>The owner authorizes variable writes. Confirm applies staged values; Cancel keeps the originals. This binding does not send an event.</p>
      </details>
      <details><summary>{listPresentation ? "Legacy list presentation and feedback" : "Navigation feedback"}</summary>
        {listPresentation && <><div className="menu-geometry">{(["x", "y", "width", "height", "row_height", "visible_rows"] as const).map(key => <label key={key}>{key.replaceAll("_", " ")}<input type="number" step={1} value={listPresentation[key]} onChange={e => { if (e.target.value && Number.isInteger(Number(e.target.value))) onChange({ ...value, presentation: { ...listPresentation, [key]: Number(e.target.value) } }); }} /></label>)}</div>
        <label>Font<select value={listPresentation.font_id} onChange={e => onChange({ ...value, presentation: { ...listPresentation, font_id: e.target.value } })}><option value="peepshow.system.8x8.basic.v1">System 8 × 8</option></select></label></>}
        <label>Navigation sound<select disabled={!capability?.preview_adapter?.navigation_sfx} value={value.navigation_sfx ?? ""} onChange={e => { const { navigation_sfx, ...rest } = value; onChange(e.target.value ? { ...rest, navigation_sfx: e.target.value } : rest); }}><option value="">None</option>{document.audio_cues?.map(c => <option key={c.cue_id} value={c.cue_id}>{c.display_name || c.cue_id}</option>)}</select></label>
        <small>Plays on successful selection or page changes. An unchanged selection at a clamped end is silent.</small>
      </details>
      <details><summary>Component identity and input bindings</summary><p>Menu: {value.menu_id} · Page: {page?.page_id} · Entry: {entry?.entry_id ?? "none selected"}</p>
        {value.open && <p>Legacy opening input: {value.open.action_ref || "Unassigned"}</p>}{Object.entries(value.input_map).map(([role, ids]) => <p key={role}>{role}: {ids.join(", ") || "Unassigned"}</p>)}
        <button onClick={() => onChange(null)}>Remove Menu component</button></details></>}
    </fieldset>
  </>;
}

export function MenuComponentPreview({ value, preview }: { value: MenuComponent; preview?: MenuComponentSnapshot | null }) {
  if (!preview || preview.menu_id !== value.menu_id || !preview.visible) return null;
  return <details open className="menu-live-preview"><summary>Live preview · {preview.title}</summary>
    <p>{preview.stack.map(id => value.pages.find(p => p.page_id === id)?.title ?? id).join(" → ")}</p>
    <ol start={preview.scroll_offset + 1}>{preview.rows.map(row => <li key={row.entry_id} aria-current={row.selected ? "true" : undefined} className={row.selected ? "selected" : ""}>{row.label}{row.chosen ? " · Staged choice" : ""}{!row.enabled ? ` · ${row.disabled_reason || "Unavailable"}` : ""}</li>)}</ol>
    <small>Scroll {preview.scroll_offset} · {preview.visible_entry_count} entries{preview.can_scroll_previous ? " · More above" : ""}{preview.can_scroll_next ? " · More below" : ""}</small>
    {Object.entries(preview.drafts).map(([id, val]) => { const choices = value.pages.flatMap(p => p.entries).filter(e => e.kind === "choice" && e.draft_ref === id && e.value === val); return <p key={id}>{id}: {choices.map(e => e.label).join(" / ") || String(val)} <small>({String(val)})</small></p>; })}
  </details>;
}
