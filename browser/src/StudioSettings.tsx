import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import {DiagnosticsPanel} from './DiagnosticsPanel';

/** Application preferences only; opening Settings does not change editing context. */
export function StudioSettings({
  darkMode,
  changeDarkMode,
  colour,
  changeColour,
}: {
  darkMode: boolean;
  changeDarkMode: (value:boolean)=>void;
  colour: string;
  changeColour: (value: string) => void;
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
            <label className="settings-colour">
              Application colour
              <input
                type="color"
                value={colour}
                onChange={(event) => changeColour(event.target.value)}
              />
            </label>
            <DiagnosticsPanel/>
          </aside>,
          document.body,
        )}
    </>
  );
}
