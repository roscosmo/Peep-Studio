import { useState } from "react";
import type { ProjectDocument } from "./types";
import { menuId } from "./menuComponent";

export function MenuInventoryEditor({ document, disabled, onApply, onLocate }: {
  document: ProjectDocument; disabled: boolean; onApply: (commands: Record<string, unknown>[]) => Promise<boolean>;
  onLocate?: (sceneId: string, objectId: string) => void;
}) {
  const inventory = document.project?.inventory;
  const [selected, setSelected] = useState(""), [name, setName] = useState("");
  const [pickupScene, setPickupScene] = useState(""), [pickupObject, setPickupObject] = useState(""), [collector, setCollector] = useState(""), [quantity, setQuantity] = useState(1);
  const selectedScene = document.scenes?.find(s => s.scene_id === pickupScene);
  const placedObjects = selectedScene?.objects?.filter(o => selectedScene.machine_logic?.world_positions?.some(p => p.object_ref === o.object_id)) ?? [];
  const item = inventory?.items.find(i => i.item_id === selected);
  const pickups = (document.scenes ?? []).flatMap(scene => (scene.pickups ?? []).filter(p => p.item_ref === item?.item_id).map(p => ({ scene, pickup: p })));
  const menus = (document.scenes ?? []).flatMap(scene => scene.menu_component?.pages.flatMap(page => page.entries.filter(e => e.inventory_item_ref === item?.item_id).map(entry => ({ scene, page, entry }))) ?? []);
  const quantities = (document.scenes ?? []).flatMap(scene => scene.menu_component?.presentation.kind === "objects" ? scene.menu_component.presentation.bindings.filter(b => b.quantity_item_ref === item?.item_id).map(binding => ({ scene, binding })) : []);
  return <details className="menu-inventory-editor"><summary>Inventory catalog and pickups</summary><fieldset disabled={disabled}>
    <p>Entries and graphics are authored beforehand. Inventory controls availability and counts; it does not create or arrange menu slots.</p>
    <label>Item<select value={selected} onChange={e => setSelected(e.target.value)}><option value="">Choose item…</option>{inventory?.items.map(i => <option key={i.item_id} value={i.item_id}>{i.display_name}</option>)}</select></label>
    <div className="flow-inline-tools"><input aria-label="New inventory item name" value={name} placeholder="New item name" onChange={e => setName(e.target.value)} /><button disabled={!name.trim()} onClick={async () => {
      const id = menuId(name.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_") || "item", inventory?.items.map(i => i.item_id) ?? []);
      const commands: Record<string, unknown>[] = inventory ? [] : [{ kind: "project.inventory.configure", inventory_id: "inventory", reset_on_restart: true, reset_variables: [] }];
      commands.push({ kind: "project.inventory.item.upsert", item: { item_id: id, display_name: name.trim(), initial_count: 0, max_count: 99 } });
      if (await onApply(commands)) { setSelected(id); setName(""); }
    }}>Add item</button></div>
    {item && <><label>Name<input key={`${item.item_id}:${item.display_name}`} defaultValue={item.display_name} onBlur={e => { if (e.target.value !== item.display_name) void onApply([{ kind: "project.inventory.item.upsert", item: { ...item, display_name: e.target.value } }]); }} /></label>
      {(["initial_count", "max_count"] as const).map(key => <label key={key}>{key === "initial_count" ? "Starting count" : "Capacity"}<input type="number" min={key === "initial_count" ? 0 : 1} max={65535} step={1} key={`${item.item_id}:${key}:${item[key]}`} defaultValue={item[key]} onBlur={e => {
        const n = Number(e.target.value); if (e.target.value && Number.isInteger(n) && n !== item[key]) void onApply([{ kind: "project.inventory.item.upsert", item: { ...item, [key]: n } }]);
      }} /></label>)}
      <strong>Related authored objects</strong>{menus.map(({ scene, page, entry }) => <p key={`${scene.scene_id}:${page.page_id}:${entry.entry_id}`}>{scene.display_name} → {page.title} → {entry.label} · availability</p>)}
      {quantities.map(({ scene, binding }) => <button key={`${scene.scene_id}:${binding.object_ref}`} onClick={() => onLocate?.(scene.scene_id, binding.object_ref)}>{scene.display_name} → {scene.objects?.find(o => o.object_id === binding.object_ref)?.display_name ?? binding.object_ref} · quantity text</button>)}
      {pickups.map(({ scene, pickup }) => <fieldset key={`${scene.scene_id}:${pickup.pickup_id}`}><legend>Pickup · {scene.objects?.find(o => o.object_id === pickup.object_ref)?.display_name ?? pickup.object_ref}</legend>
        <button onClick={() => onLocate?.(scene.scene_id, pickup.object_ref)}>Locate pickup in {scene.display_name}</button>
        <label>Quantity<input key={`${pickup.pickup_id}:${pickup.quantity}`} type="number" min={1} max={65535} step={1} defaultValue={pickup.quantity} onBlur={e => { const n = Number(e.target.value); if (e.target.value && Number.isInteger(n) && n !== pickup.quantity) void onApply([{ kind: "scene.pickup.upsert", scene_id: scene.scene_id, pickup: { ...pickup, quantity: n } }]); }} /></label>
        <label>Collector<select value={pickup.collector_ref} onChange={e => void onApply([{ kind: "scene.pickup.upsert", scene_id: scene.scene_id, pickup: { ...pickup, collector_ref: e.target.value } }])}>{scene.objects?.filter(o => scene.machine_logic?.world_positions?.some(p => p.object_ref === o.object_id)).map(o => <option key={o.object_id} value={o.object_id}>{o.display_name ?? o.object_id}</option>)}</select></label>
      </fieldset>)}{!pickups.length && <small>No pickup supplies this item yet.</small>}
      <details><summary>Bind a placed pickup</summary>
        <label>Scene<select value={pickupScene} onChange={e => { setPickupScene(e.target.value); setPickupObject(""); setCollector(""); }}><option value="">Choose Scene…</option>{document.scenes?.map(s => <option key={s.scene_id} value={s.scene_id}>{s.display_name}</option>)}</select></label>
        <label>Pickup graphic<select value={pickupObject} onChange={e => setPickupObject(e.target.value)}><option value="">Choose world object…</option>{placedObjects.filter(o => !selectedScene?.pickups?.some(p => p.object_ref === o.object_id)).map(o => <option key={o.object_id} value={o.object_id}>{o.display_name ?? o.object_id}</option>)}</select></label>
        <label>Collected by<select value={collector} onChange={e => setCollector(e.target.value)}><option value="">Choose collector…</option>{placedObjects.filter(o => o.object_id !== pickupObject).map(o => <option key={o.object_id} value={o.object_id}>{o.display_name ?? o.object_id}</option>)}</select></label>
        <label>Quantity<input type="number" min={1} max={item.max_count} step={1} value={quantity} onChange={e => setQuantity(Number(e.target.value))} /></label>
        <button disabled={!selectedScene || !pickupObject || !collector || !Number.isInteger(quantity) || quantity < 1 || quantity > item.max_count} onClick={async () => {
          if (!selectedScene) return;
          if (await onApply([{ kind: "scene.pickup.upsert", scene_id: selectedScene.scene_id, pickup: { pickup_id: menuId("pickup", selectedScene.pickups?.map(p => p.pickup_id) ?? []), object_ref: pickupObject, collector_ref: collector, item_ref: item.item_id, quantity } }])) setPickupObject("");
        }}>Bind pickup to {item.display_name}</button><small>Place the pickup and collector in Map first. This connects the inventory item; it does not copy the pickup's artwork into the Menu.</small>
      </details>
    </>}
  </fieldset></details>;
}
