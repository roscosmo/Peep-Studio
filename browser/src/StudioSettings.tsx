import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import {DiagnosticsPanel} from './DiagnosticsPanel';

/** Application preferences only; opening Settings does not change editing context. */
export function StudioSettings({
  darkMode,
  changeDarkMode,
  colours,
  changeColour,
}: {
  darkMode: boolean;
  changeDarkMode: (value:boolean)=>void;
  colours: {light:string;dark:string};
  changeColour: (mode:"light"|"dark", value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={toggle}
        className="toolbar-icon"
        aria-label="Settings"
        title="Settings"
        aria-expanded={open}
        aria-controls="studio-settings"
        onClick={() => setOpen(!open)}
      >
        <img
          src={`${import.meta.env.BASE_URL}topbar-icons/settings.png`}
          alt=""
        />
      </button>
      {open &&
        createPortal(
          <aside
            className="settings-panel"
            id="studio-settings"
            aria-label="Settings"
          >
            <header>
              <h2>Settings</h2>
              <button
                onClick={() => {
                  setOpen(false);
                  toggle.current?.focus();
                }}
              >
                Close
              </button>
            </header>
            <label className="settings-theme">
              <span>Dark mode</span>
              <input type="checkbox" role="switch" checked={darkMode} onChange={e=>changeDarkMode(e.target.checked)}/>
            </label>
            {(['light','dark'] as const).map(mode=><label className="settings-colour" key={mode}>
              {mode==='light'?'Light mode colour':'Dark mode colour'}
              <input type="color" aria-label={mode==='light'?'Light mode colour':'Dark mode colour'} value={colours[mode]} onChange={event=>changeColour(mode,event.target.value)}/>
            </label>)}
            <DiagnosticsPanel/>
          </aside>,
          document.body,
        )}
    </>
  );
}
