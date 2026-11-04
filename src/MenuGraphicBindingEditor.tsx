import type { MenuAppearance, MenuComponent, MenuObjectBinding } from "./menuComponent";
import type { ProjectDocument, SceneObject } from "./types";

export function MenuGraphicBindingEditor({ menu, binding, object, document, disabled, onChange, onSelectEntry }: {
  menu: MenuComponent; binding: MenuObjectBinding; object: SceneObject; document: ProjectDocument; disabled: boolean;
  onChange: (next: MenuObjectBinding) => void; onSelectEntry: (page: string, entry: string) => void;
}) {
  const page = menu.pages.find(p => p.page_id === binding.page_ref), entry = page?.entries.find(e => e.entry_id === binding.entry_ref);
  const override = (key: "when_selected" | "when_chosen" | "when_disabled", values: MenuAppearance) => {
    const next = { ...binding }; if (Object.keys(values).length) next[key] = values; else delete next[key]; onChange(next);
  };
  return <fieldset className="menu-graphic-binding" disabled={disabled}><legend>Menu graphic</legend>
    <label>Page<select value={binding.page_ref} onChange={e => onChange({ ...binding, page_ref: e.target.value })}>
      {!page && <option value={binding.page_ref}>Missing page · {binding.page_ref}</option>}
      {menu.pages.map(p => <option key={p.page_id} value={p.page_id}>{p.title}</option>)}
    </select></label>
    <label>Belongs to<select value={binding.entry_ref ?? ""} onChange={e => {
      const { entry_ref, when_chosen, when_selected, when_disabled, ...rest } = binding;
      onChange(e.target.value ? { ...rest, entry_ref: e.target.value, ...(when_selected ? { when_selected } : {}), ...(when_disabled ? { when_disabled } : {}), ...(page?.entries.find(a => a.entry_id === e.target.value)?.kind === "choice" && when_chosen ? { when_chosen } : {}) } : rest);
    }}><option value="">Page decoration · not selectable</option>{binding.entry_ref && !entry && <option value={binding.entry_ref}>Missing entry · {binding.entry_ref}</option>}{page?.entries.map(e => <option key={e.entry_id} value={e.entry_id}>{e.label}</option>)}</select></label>
    {entry && <button onClick={() => onSelectEntry(binding.page_ref, entry.entry_id)}>Inspect entry · {entry.label}</button>}
    {object.kind === "text" && <label>Quantity text<select value={binding.quantity_item_ref ?? ""} onChange={e => { const { quantity_item_ref, ...rest } = binding; onChange(e.target.value ? { ...rest, quantity_item_ref: e.target.value } : rest); }}>
      <option value="">Ordinary text</option>{document.project?.inventory?.items.map(i => <option key={i.item_id} value={i.item_id}>{i.display_name} · current count</option>)}
    </select><small>Displays the item's count directly. No variable or event is needed.{binding.quantity_item_ref && ` Allow room for ${document.project?.inventory?.items.find(i => i.item_id === binding.quantity_item_ref)?.max_count ?? "the maximum count"}.`}</small></label>}
    {entry && <><p>Normal appearance uses the Object settings below. Overrides apply only in the selected appearance.</p>
      {([ ["when_selected", "Focused · cursor here"], ["when_chosen", "Chosen · pending choice"], ["when_disabled", "Unavailable"] ] as const).filter(([key]) => key !== "when_chosen" || entry.kind === "choice").map(([key, label]) => <details key={key}><summary>{label}</summary>
        {(["visible", "inverted"] as const).map(property => <label key={property}>{property === "visible" ? "Visibility" : "Ink"}<select value={binding[key]?.[property] === undefined ? "inherit" : String(binding[key]![property])} onChange={e => {
          const values = { ...binding[key] }; if (e.target.value === "inherit") delete values[property]; else values[property] = e.target.value === "true"; override(key, values);
        }}><option value="inherit">Use normal appearance</option><option value="true">{property === "visible" ? "Show" : "Inverted"}</option><option value="false">{property === "visible" ? "Hide" : "Normal ink"}</option></select></label>)}
        {(["x", "y"] as const).map(axis => <label key={axis}>{axis.toUpperCase()} override<input type="number" step={1} value={binding[key]?.[axis] ?? ""} placeholder="Normal position" onChange={e => {
          const values = { ...binding[key] }; if (e.target.value === "") delete values[axis]; else if (Number.isInteger(Number(e.target.value))) values[axis] = Number(e.target.value); override(key, values);
        }} /></label>)}
      </details>)}<small>Chosen shows the draft. Apply writes it to the declared gameplay owner; Cancel leaves the applied value unchanged.</small></>}
  </fieldset>;
}
