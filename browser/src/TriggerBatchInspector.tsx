import type { LogicLayers } from './logicLayers';

type Item = { key: string; label: string; layer: string };
export function TriggerBatchInspector({ items, layers, busy, move, deselect }: {
  items: Item[]; layers: LogicLayers['layers']; busy: boolean;
  move: (layer: string) => void; deselect: (key: string) => void;
}) {
  const common = items.every(item => item.layer === items[0]?.layer) ? items[0]?.layer : '';
  return <>
    <h2>{items.length} {items.length === 1 ? 'trigger' : 'triggers'} selected</h2>
    <label>Trigger layer<select aria-label="Trigger layer" value={common} disabled={busy || !items.length} onChange={e => move(e.target.value)}>
      {!common && <option value="" disabled>Mixed layers</option>}
      {layers.map(layer => <option key={layer.id} value={layer.id}>{layer.name}</option>)}
    </select></label>
    <div className="selected-trigger-list" role="group" aria-label="Selected triggers">
      {items.map(item => <label key={item.key}><input type="checkbox" checked onChange={() => deselect(item.key)} />{item.label}</label>)}
    </div>
  </>;
}
