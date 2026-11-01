import type { InputAction, SceneCapabilities, ServiceHello, SceneDocument, SceneMachineRoute } from "./types";

export type MenuPredicate = { machine_ref: string; state_ref: string }
  | { variable_scope: "scene" | "package"; variable_ref: string; operator: string; value: boolean | number }
  | { all: MenuPredicate[] } | { any: MenuPredicate[] } | { not: MenuPredicate };
export type MenuCondition = boolean | MenuPredicate;
export type MenuEntry = { entry_id: string; label: string; visible_when?: MenuCondition; enabled_when?: MenuCondition; disabled_reason?: string }
  & ({ kind: "submenu"; page_ref: string } | { kind: "choice"; draft_ref: string; value: boolean | number } | { kind: "action"; operation: "confirm" | "cancel" });
export type MenuPage = { page_id: string; title: string; entries: MenuEntry[]; initial_entry?: string; initial_draft?: string;
  choice_mode?: "highlight" | "stage_on_navigation"; choice_result?: "stay" | "back" | "confirm" };
export type MenuComponent = {
  version: 1; menu_id: string; mode: "pause"; root_page: string;
  open?: { action_ref: string; when?: MenuCondition }; input_map: Record<"previous" | "next" | "activate" | "back", string[]>;
  hide_world: boolean; wrap: boolean; root_back: "cancel"; apply_owner?: string; navigation_sfx?: string;
  presentation: { x: number; y: number; width: number; height: number; row_height: number; visible_rows: number; font_id: string };
  drafts: Array<{ draft_id: string; source: { variable_scope: "scene" | "package"; variable_ref: string } }>; pages: MenuPage[];
};
export type MenuComponentCapability = {
  source_version: number; status: string; host_editing: boolean; host_preview: boolean; export: boolean; commands: string[];
  entry_kinds: string[]; action_operations: string[]; choice_modes: string[]; choice_results: string[];
  source_limits: { pages: number; entries: number; entries_per_page: number; depth: number; drafts: number; label_characters: number; visible_rows: number };
  preview_adapter?: { version: number; host_preview: boolean; navigation_sfx?: boolean; snapshot?: string };
  opening?: { action_kind: string; target_field: string; placement: string; sole_route_action: boolean;
    state_or_scene_change: boolean; flow_or_queued_event: boolean; legacy_input_binding: boolean };
};
export type MenuComponentSnapshot = { menu_id: string; visible: boolean; page_id: string | null; title: string;
  stack: string[]; selected_entry: string | null; scroll_offset: number; visible_entry_count: number;
  can_scroll_previous: boolean; can_scroll_next: boolean; drafts: Record<string, number | boolean>;
  rows: Array<{ entry_id: string; label: string; enabled: boolean; selected: boolean; chosen: boolean; disabled_reason: string | null }> };

export function sceneMenuComponent(scene: SceneDocument, draft?: { value: Record<string, unknown> | null }): MenuComponent | null {
  return draft ? draft.value as MenuComponent | null : scene.menu_component ?? null;
}
export function menuTitle(menu: MenuComponent | null) { return menu?.pages.find(p => p.page_id === menu.root_page)?.title || "Menu"; }

export function menuCommandSupported(service: ServiceHello | null, local: SceneCapabilities | undefined, command: string) {
  return service?.operations.includes("project.apply_commands") === true
    && [service.menu_component, local?.menu_component].every(c => c?.source_version === 1 && c.host_editing && c.commands.includes(command));
}
export function menuInputLabel(input: InputAction) {
  return `${input.logical_source.replace(/^BUTTON_/, "").replace(/^JOY_/, "").toLowerCase().replace(/^./, c => c.toUpperCase())}${input.event_kind && input.event_kind !== "press" ? ` · ${input.event_kind}` : ""}`;
}
export function newMenuComponent(): MenuComponent {
  return { version: 1, menu_id: "menu", mode: "pause", root_page: "root",
    input_map: { previous: [], next: [], activate: [], back: [] }, hide_world: true, wrap: false, root_back: "cancel",
    presentation: { x: 0, y: 0, width: 168, height: 144, row_height: 24, visible_rows: 4, font_id: "peepshow.system.8x8.basic.v1" },
    drafts: [], pages: [{ page_id: "root", title: "Menu", entries: [] }] };
}
// Placement discovery controls the picker, while the backend remains the validator.
// Leave incomplete and previously authored actions intact when they cannot run here.
export function componentMenuActionKinds(capability: MenuComponentCapability | undefined, scene: SceneDocument, route?: SceneMachineRoute): string[] {
  const opening = capability?.opening;
  return capability?.source_version === 1 && capability.host_editing && opening?.action_kind === "menu.open" && opening.target_field === "menu_ref"
    && opening.placement === "ordinary_machine_root_route" && !scene.machine_logic?.execution_scopes
    && route?.machine_ref && !route.outcomes && !route.target_state && !route.target_scene && !route.scene_exit_ref
    && scene.input_actions?.some(input => input.action_id === route.event_ref)
    && (route.actions?.length ?? 0) <= 1 && (route.actions ?? []).every(a => ["menu.open", "studio.unconfigured"].includes(a.kind))
    ? ["menu.open"] : [];
}
export type MenuSelection = { kind: "menu" } | { kind: "page"; pageId: string } | { kind: "entry"; pageId: string; entryId: string };
export function menuId(prefix: string, ids: string[]) { let n = 1; while (ids.includes(`${prefix}_${n}`)) n++; return `${prefix}_${n}`; }
export function newMenuPage(menu: MenuComponent): MenuPage { return { page_id: menuId("page", menu.pages.map(p => p.page_id)), title: "New page", entries: [] }; }
export function newMenuEntry(page: MenuPage, kind: MenuEntry["kind"]): MenuEntry {
  const base = { entry_id: menuId("entry", page.entries.map(e => e.entry_id)), label: kind === "submenu" ? "New submenu" : kind === "choice" ? "New choice" : "Cancel" };
  return kind === "submenu" ? { ...base, kind, page_ref: "" } : kind === "choice" ? { ...base, kind, draft_ref: "", value: false } : { ...base, kind, operation: "cancel" };
}
export function changeMenuEntryKind(entry: MenuEntry, kind: MenuEntry["kind"]): MenuEntry {
  const { page_ref, draft_ref, value, operation, ...base } = entry as MenuEntry & { page_ref?: string; draft_ref?: string; value?: boolean | number; operation?: string };
  return kind === "submenu" ? { ...base, kind, page_ref: "" } : kind === "choice" ? { ...base, kind, draft_ref: "", value: false } : { ...base, kind, operation: "cancel" };
}
export function moveMenuEntry(page: MenuPage, id: string, offset: number): MenuPage {
  const entries = [...page.entries], index = entries.findIndex(e => e.entry_id === id), next = index + offset;
  if (index < 0 || next < 0 || next >= entries.length) return page;
  [entries[index], entries[next]] = [entries[next], entries[index]];
  return { ...page, entries };
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
// Edit source through public operations. This never constructs navigation logic.
export function menuEditCommands(sceneId: string, before: MenuComponent | undefined, next: MenuComponent | null): Record<string, unknown>[] {
  const command = (kind: string, fields: Record<string, unknown> = {}) => ({ kind, scene_id: sceneId, ...fields });
  if (same(before ?? null, next)) return [];
  if (!next) return [command("scene.menu.clear")];
  if (!before) return [command("scene.menu.set", { menu: next })];
  const { pages: oldPages, ...oldSettings } = before, { pages, ...settings } = next;
  if (!same(oldSettings, settings) || !same(oldPages.filter(p => pages.some(n => n.page_id === p.page_id)).map(p => p.page_id), pages.filter(p => oldPages.some(n => n.page_id === p.page_id)).map(p => p.page_id))) return [command("scene.menu.set", { menu: next })];
  const commands: Record<string, unknown>[] = [];
  for (const p of oldPages) if (!pages.some(n => n.page_id === p.page_id)) commands.push(command("scene.menu.page.remove", { page_id: p.page_id }));
  for (const page of pages) {
    const previous = oldPages.find(p => p.page_id === page.page_id);
    if (same(previous, page)) continue;
    const { entries, ...header } = page, { entries: oldEntries, ...oldHeader } = previous ?? { entries: [] };
    if (!previous || !same(header, oldHeader)) { commands.push(command("scene.menu.page.upsert", { page })); continue; }
    for (const entry of oldEntries) if (!entries.some(e => e.entry_id === entry.entry_id)) commands.push(command("scene.menu.entry.remove", { page_id: page.page_id, entry_id: entry.entry_id }));
    for (const entry of entries) if (!same(entry, oldEntries.find(e => e.entry_id === entry.entry_id))) commands.push(command("scene.menu.entry.upsert", { page_id: page.page_id, entry }));
    const order = [...oldEntries.filter(e => entries.some(n => n.entry_id === e.entry_id)).map(e => e.entry_id), ...entries.filter(e => !oldEntries.some(o => o.entry_id === e.entry_id)).map(e => e.entry_id)];
    for (let i = entries.length - 1; i >= 0; i--) if (order[i] !== entries[i].entry_id) {
      const id = entries[i].entry_id, beforeEntry = entries[i + 1]?.entry_id ?? null;
      commands.push(command("scene.menu.entry.move", { page_id: page.page_id, entry_id: id, before_entry: beforeEntry }));
      order.splice(order.indexOf(id), 1); order.splice(beforeEntry ? order.indexOf(beforeEntry) : order.length, 0, id);
    }
  }
  return commands;
}
