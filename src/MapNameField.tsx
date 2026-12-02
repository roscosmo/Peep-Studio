import { useEffect, useState } from "react";

export function MapNameField({ name, disabled, onRename }: {
  name: string; disabled: boolean; onRename: (name: string) => Promise<void>;
}) {
  const [text, setText] = useState(name);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => { setText(name); setError(""); }, [name]);
  const commit = async () => {
    if (disabled || pending || text.trim() === name) return;
    if (!text.trim()) { setError("Enter a map name."); return; }
    setPending(true); setError("");
    try { await onRename(text.trim()); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setPending(false); }
  };
  return <>
    <label>Name<input aria-label="Map name" value={text} maxLength={512} disabled={disabled || pending}
      onChange={e => setText(e.target.value)} onBlur={() => void commit()}
      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} /></label>
    {error && <p role="alert">{error}</p>}
  </>;
}
