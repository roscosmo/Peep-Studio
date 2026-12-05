import type {Scene} from './model';
import type { Layout } from './layout';
import { moveControlLayer, moveTriggerLayer } from './logicLayers';

export type TriggerPick = { stateId: string; routeId: string };
// A response can be shown on several States; unused controls are State-specific.
export const triggerPickKey = (pick: TriggerPick) => pick.routeId.startsWith('draft:') ? `${pick.stateId}:${pick.routeId}` : pick.routeId;
export function toggleTriggerPick(current: TriggerPick[], pick: TriggerPick): TriggerPick[] {
  const key = triggerPickKey(pick);
  return current.some(item => triggerPickKey(item) === key) ? current.filter(item => triggerPickKey(item) !== key) : [...current, pick];
}
export function moveTriggerSelection(layout: Layout, scene: string, picks: TriggerPick[], layer: string, document?:Scene): Layout {
  return picks.reduce((next, pick) => pick.routeId.startsWith('draft:')
    ? moveControlLayer(next, scene, pick.stateId, pick.routeId, layer,document)
    : moveTriggerLayer(next, scene, pick.routeId, layer,document), layout);
}
