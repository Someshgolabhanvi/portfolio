import { useEffect, useRef, useState } from "react";

export type Cmd = { label: string; group: string; run: () => void };

export default function CommandPalette({ items }: { items: Cmd[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const shown = items.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()));

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
      else if (e.key === "Escape") setOpen(false);
    };
    const show = () => setOpen(true);
    window.addEventListener("keydown", key);
    window.addEventListener("open-palette", show);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("open-palette", show); };
  }, []);
  useEffect(() => { if (open) { setQ(""); setI(0); setTimeout(() => input.current?.focus(), 0); } }, [open]);

  const run = (c?: Cmd) => { if (c) { setOpen(false); c.run(); } };
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-30 flex items-start justify-center bg-ink/40 p-4 pt-[15vh]" onMouseDown={() => setOpen(false)}>
      <div role="dialog" aria-modal="true" aria-label="Command palette" onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-ink/15 bg-card shadow-2xl">
        <input ref={input} role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-activedescendant={`cmd-${i}`}
          className="w-full bg-transparent px-4 py-3.5 outline-none" placeholder="Type a command or search…" value={q}
          onChange={(e) => { setQ(e.target.value); setI(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(x + 1, shown.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(x - 1, 0)); }
            else if (e.key === "Enter") run(shown[i]);
          }} />
        <ul id="cmd-list" role="listbox" className="max-h-72 overflow-auto border-t border-ink/10 p-2">
          {shown.map((c, n) => (
            <li key={c.label} id={`cmd-${n}`} role="option" aria-selected={n === i} onMouseEnter={() => setI(n)} onClick={() => run(c)}
              className={`flex cursor-pointer justify-between rounded-lg px-3 py-2 ${n === i ? "bg-cobalt/15" : ""}`}>
              <span>{c.label}</span><span className="text-sm text-mute">{c.group}</span>
            </li>
          ))}
          {shown.length === 0 && <li className="px-3 py-2 text-mute">No matches</li>}
        </ul>
      </div>
    </div>
  );
}