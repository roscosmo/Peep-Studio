import {DeleteLabel} from './DeleteLabel';
import {WorkspaceControl,ToolIcon} from './WorkspaceControls';
import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { removeLogicLayer, type LogicLayers } from './logicLayers';

type Props = {
  value: LogicLayers; active: string; busy: boolean;
  select: (id: string) => void; change: (value: LogicLayers) => void;
  follow: boolean; setFollow: (value: boolean) => void;
};
export function LogicLayerControls({ value, active, busy, select, change, follow, setFollow }: Props) {
  const name = value.layers.find(l => l.id === active)?.name ?? '';
  const [editing, setEditing] = useState(false);
  const tabs = useRef<HTMLDivElement>(null);
  const requested = useRef(active);
  requested.current = active;
  useEffect(() => {
    setEditing(false);
    tabs.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [active]);
  function choose(id: string) { if (id !== requested.current) { requested.current = id; select(id); } }
  return <WorkspaceControl><nav className="logic-layer-controls" aria-label="Logic layers">
    <div className="logic-layer-strip">
      <img className="logic-layer-symbol" src={`${import.meta.env.BASE_URL}tool-icons/layers.png`} alt="" />
      <div ref={tabs} className="logic-layer-tabs" role="tablist" aria-label="Logic layers" onKeyDown={e => {
        const index = value.layers.findIndex(l => l.id === active);
        const next = e.key === 'ArrowRight' ? (index + 1) % value.layers.length : e.key === 'ArrowLeft' ? (index + value.layers.length - 1) % value.layers.length : e.key === 'Home' ? 0 : e.key === 'End' ? value.layers.length - 1 : -1;
        if (next < 0) return;
        e.preventDefault(); choose(value.layers[next].id);
        tabs.current?.querySelector<HTMLButtonElement>(`[data-layer-id="${value.layers[next].id}"]`)?.focus();
      }}>
        {value.layers.map(l => <button className="workspace-tool workspace-tool-text" key={l.id} role="tab" data-layer-id={l.id}
          aria-selected={l.id === active} tabIndex={l.id === active ? 0 : -1}
          title={l.name} onClick={() => choose(l.id)} onDoubleClick={() => setEditing(true)}>{l.name}</button>)}
      </div>
      <button className="workspace-tool logic-layer-icon" aria-label="Add Logic layer" title="Add layer" disabled={busy || value.layers.length >= 64} onClick={() => {
        let i = 1; while (value.layers.some(l => l.id === 'layer_' + i)) i++;
        const id = 'layer_' + i;
        change({ ...value, layers: [...value.layers, { id, name: 'Layer ' + i }] }); select(id);
      }}><Plus size={28} /></button>
      <button className="workspace-tool logic-layer-icon" aria-label="Edit Logic layer" title="Rename or remove layer" aria-expanded={editing} onClick={() => setEditing(v => !v)}><ToolIcon name="edit"/></button>
    </div>
    {editing && <div className="logic-layer-details">
      <input key={active + name} aria-label="Layer name" disabled={busy} maxLength={64} defaultValue={name} autoFocus
        onFocus={e => e.currentTarget.select()}
        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.currentTarget.value = name; setEditing(false); } }}
        onBlur={e => {
          const renamed = e.target.value.trim();
          if (renamed && renamed !== name) change({ ...value, layers: value.layers.map(l => l.id === active ? { ...l, name: renamed } : l) });
          else e.target.value = name;
        }} />
      <button disabled={busy || active === 'base'} title={`Move this layer's logic to ${value.layers.find(l => l.id === 'base')?.name}`} onClick={() => {
        change(removeLogicLayer(value, active)); select('base');
      }}><Trash2 size={14} /><DeleteLabel icon="layers">Remove layer</DeleteLabel></button>
      <button className="logic-layer-icon" aria-label="Close layer settings" onClick={() => setEditing(false)}><X size={16} /></button>
    </div>}
  </nav></WorkspaceControl>;
}
