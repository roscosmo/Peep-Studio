import { MenuComponentPreview } from "./MenuComponentInspector";
import { moveMenuEntry, newMenuEntry, newMenuPage, menuInputLabel, type MenuComponent, type MenuComponentCapability, type MenuComponentSnapshot, type MenuEntry, type MenuPage, type MenuSelection } from "./menuComponent";
import type { SceneDocument } from "./types";

export function MenuPagesWorkspace({ value, scene, capability, disabled, selection, onSelect, onChange, preview, onLocateOpening }: {
  value: MenuComponent; scene: SceneDocument; capability?: MenuComponentCapability; disabled: boolean;
  selection: MenuSelection; onSelect: (selection: MenuSelection) => void; onChange: (value: MenuComponent) => void;
  preview?: MenuComponentSnapshot | null; onLocateOpening?: (id: string) => void;
}) {
  const live = preview?.visible && preview.menu_id === value.menu_id ? preview : null;
  const limits = capability?.source_limits;
  const openings = scene.machine_logic?.routes.filter(r => r.actions?.some(a => a.kind === "menu.open" && a.menu_ref === value.menu_id)) ?? [];
  const editPage = (next: MenuPage) => onChange({ ...value, pages: value.pages.map(p => p.page_id === next.page_id ? next : p) });
  const addEntry = (page: MenuPage, kind: MenuEntry["kind"]) => {
    const entry = newMenuEntry(page, kind); editPage({ ...page, entries: [...page.entries, entry] });
    onSelect({ kind: "entry", pageId: page.page_id, entryId: entry.entry_id });
  };
  const selectPage = (id: string) => {
    onSelect({ kind: "page", pageId: id });
    document.getElementById(`menu-page-${id}`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  return <>
    <header className="menu-workspace-toolbar">
      <strong>{value.menu_id.replaceAll("_", " ").replace(/^./, c => c.toUpperCase())} · Menu</strong>
      <button aria-pressed={selection.kind === "menu"} onClick={() => onSelect({ kind: "menu" })}>Menu settings</button>
      <button disabled={disabled || (!!limits && value.pages.length >= limits.pages)} onClick={() => {
        const page = newMenuPage(value); onChange({ ...value, pages: [...value.pages, page] }); onSelect({ kind: "page", pageId: page.page_id });
      }}>Add page</button>
      <small>{live ? "Live Menu shown below" : "Select an entry to edit · Run and use the emulator to test navigation"}</small>
    </header>
    <div className="menu-opening-links" aria-label="Menu opening connections">
      <span>Opened by </span>{openings.length ? openings.map(route => {
        const input = scene.input_actions?.find(i => i.action_id === route.event_ref);
        const machine = scene.machine_logic?.machines.find(m => m.machine_id === route.machine_ref);
        const states = route.from_states.map(id => scene.states?.find(s => s.state_id === id)?.display_name ?? id).join(", ");
        return <button key={route.route_id} onClick={() => onLocateOpening?.(route.route_id)} disabled={!onLocateOpening}>
          {machine?.display_name ?? route.machine_ref} · {states} · {input ? menuInputLabel(input) : route.event_ref}{(route.guards ?? []).length ? " · checks" : ""}
        </button>;
      }) : <span>{value.open ? "the saved legacy input binding" : "an Open Menu action — not connected yet"}</span>}
    </div>
    <div className="menu-pages-scroll">
      <div className="menu-page-cards" aria-label="Menu pages">
        {value.pages.map(page => {
          const parents = value.pages.flatMap(p => p.entries.filter(e => e.kind === "submenu" && e.page_ref === page.page_id).map(e => ({ page: p, entry: e })));
          const full = !!limits && (page.entries.length >= limits.entries_per_page || value.pages.reduce((n, p) => n + p.entries.length, 0) >= limits.entries);
          return <article key={page.page_id} id={`menu-page-${page.page_id}`} className={`menu-page-card ${selection.kind !== "menu" && selection.pageId === page.page_id ? "selected" : ""} ${live?.page_id === page.page_id ? "live" : ""}`}>
            <header><button onClick={() => onSelect({ kind: "page", pageId: page.page_id })}><strong>{page.title || "Untitled page"}</strong><small>{page.page_id === value.root_page ? "Root page · Back cancels" : parents.length ? "Submenu · Back returns to parent" : "Unconnected page"}</small></button></header>
            {!!parents.length && <div className="menu-page-parents">From {parents.map(({ page: parent, entry }) => <button key={`${parent.page_id}:${entry.entry_id}`} onClick={() => selectPage(parent.page_id)}>{parent.title} → {entry.label}</button>)}</div>}
            <ol className="menu-entry-list">{page.entries.map((entry, i) => {
              const selected = selection.kind === "entry" && selection.pageId === page.page_id && selection.entryId === entry.entry_id;
              const receivingPage = entry.kind === "submenu" ? value.pages.find(p => p.page_id === entry.page_ref) : undefined;
              return <li key={entry.entry_id} className={`${selected ? "selected" : ""} ${live?.page_id === page.page_id && live.selected_entry === entry.entry_id ? "live" : ""}`}>
                <button aria-pressed={selected} onClick={() => onSelect({ kind: "entry", pageId: page.page_id, entryId: entry.entry_id })}>
                  <strong>{entry.label || "Untitled entry"}</strong><small>{entry.kind === "submenu" ? `Submenu → ${receivingPage?.title ?? "Choose page"}` : entry.kind === "action" ? entry.operation === "confirm" ? "Apply choices and resume" : "Discard choices and resume" : entry.kind === "choice" ? `Choice · ${entry.draft_ref || "Choose binding"}` : entry.kind === "inventory" ? "Inventory item" : "Custom activation"}</small>
                </button>
                <div className="menu-entry-order"><button aria-label={`Move ${entry.label} up`} disabled={disabled || i === 0} onClick={() => editPage(moveMenuEntry(page, entry.entry_id, -1))}>↑</button><button aria-label={`Move ${entry.label} down`} disabled={disabled || i === page.entries.length - 1} onClick={() => editPage(moveMenuEntry(page, entry.entry_id, 1))}>↓</button></div>
                {receivingPage && <button className="menu-page-link" aria-label={`Open page ${receivingPage.title}`} title={`Open page ${receivingPage.title}`} onClick={() => selectPage(receivingPage.page_id)}>→</button>}
              </li>;
            })}</ol>
            {!page.entries.length && <p className="field-help">Empty page. Add an entry below.</p>}
            <footer><button disabled={disabled || full} onClick={() => addEntry(page, "choice")}>+ Choice</button><button disabled={disabled || full} onClick={() => addEntry(page, "submenu")}>+ Submenu</button><button disabled={disabled || full} onClick={() => addEntry(page, "action")}>+ Confirm / Cancel</button></footer>
          </article>;
        })}
      </div>
      {live && <aside className="menu-workspace-preview"><MenuComponentPreview value={value} preview={live} /></aside>}
    </div>
  </>;
}
