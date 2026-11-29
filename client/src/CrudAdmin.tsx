import { useEffect, useState, type FormEvent } from "react";

export type Field = { key: string; label: string; type?: "text" | "textarea" | "number" | "select"; options?: string[]; required?: boolean; placeholder?: string };
type Row = { _id: string; [k: string]: unknown };
type Props = {
  call: (path: string, init?: RequestInit) => Promise<any>; fail: (e: unknown) => void; notify: (text: string) => void;
  title: string; path: string; fields: Field[]; line: (r: Row) => [string, string]; seed?: Record<string, unknown>[];
};

export const timelineConfig = {
  title: "Timeline entry", path: "/api/timeline",
  fields: [
    { key: "kind", label: "Type", type: "select", options: ["work", "education", "milestone"] },
    { key: "title", label: "Title", required: true },
    { key: "org", label: "Company or school" },
    { key: "dates", label: "Dates", placeholder: "2020 – 2024" },
    { key: "text", label: "Short description", type: "textarea" },
    { key: "order", label: "Display order (lowest first)", type: "number" },
  ] as Field[],
  line: (r: Row): [string, string] => [String(r.title), [r.dates, r.org].filter(Boolean).join(", ")],
};
export const testimonialConfig = {
  title: "Testimonial", path: "/api/testimonials",
  fields: [
    { key: "name", label: "Name", required: true },
    { key: "role", label: "Role and company", placeholder: "Engineering Manager, AVO Automation" },
    { key: "quote", label: "Quote (use only with their permission)", type: "textarea", required: true },
    { key: "order", label: "Display order (lowest first)", type: "number" },
  ] as Field[],
  line: (r: Row): [string, string] => [String(r.name), String(r.quote ?? "").slice(0, 80)],
};

const input = "mt-1 w-full rounded-lg border border-ink/20 bg-paper px-3 py-2.5 outline-none transition focus:border-cobalt focus:ring-2 focus:ring-cobalt/30";
const card = "rounded-2xl border border-ink/10 bg-card p-6 shadow-sm";
const primary = "rounded-lg bg-cobalt px-5 py-2.5 font-medium text-oncobalt transition hover:opacity-90 disabled:opacity-50";
const ghost = "rounded-lg border border-ink/25 px-4 py-2.5 font-medium transition hover:bg-ink/5 disabled:opacity-50";

export default function CrudAdmin({ call, fail, notify, title, path, fields, line, seed }: Props) {
  const blank = Object.fromEntries(fields.map((f) => [f.key, f.type === "select" ? f.options![0] : f.type === "number" ? "0" : ""]));
  const [rows, setRows] = useState<Row[] | null>(null);
  const [form, setForm] = useState<Record<string, string>>(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = async () => setRows(await call(path));
  useEffect(() => { refresh().catch(fail); }, []);

  const send = async (body: object, id: string | null) => {
    await call(id ? `${path}/${id}` : path, { method: id ? "PUT" : "POST", body: JSON.stringify(body) });
    await refresh();
  };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    const body = Object.fromEntries(fields.map((f) => [f.key, f.type === "number" ? Number(form[f.key]) || 0 : form[f.key]]));
    try { await send(body, editId); notify(editId ? "Changes saved" : "Added"); setForm(blank); setEditId(null); }
    catch (err) { fail(err); } finally { setBusy(false); }
  };
  const importSeed = async () => {
    setBusy(true);
    try { for (const s of seed ?? []) await call(path, { method: "POST", body: JSON.stringify(s) }); notify("Imported"); await refresh(); }
    catch (err) { fail(err); } finally { setBusy(false); }
  };
  const edit = (r: Row) => {
    setEditId(r._id); setConfirmId(null);
    setForm(Object.fromEntries(fields.map((f) => [f.key, String(r[f.key] ?? blank[f.key])])));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const remove = async (r: Row) => {
    setBusy(true);
    try { await call(`${path}/${r._id}`, { method: "DELETE" }); setConfirmId(null); notify("Deleted"); await refresh(); }
    catch (err) { fail(err); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={save} className={`${card} space-y-4`}>
        <h2 className="font-display text-xl font-extrabold">{editId ? `Edit ${title.toLowerCase()}` : `Add ${title.toLowerCase()}`}</h2>
        {fields.map((f) => (
          <label key={f.key} className="block text-sm font-medium">{f.label}
            {f.type === "textarea" ? <textarea className={input} rows={4} value={form[f.key]} required={f.required} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              : f.type === "select" ? <select className={input} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>{f.options!.map((o) => <option key={o}>{o}</option>)}</select>
              : <input className={input} type={f.type === "number" ? "number" : "text"} min={f.type === "number" ? 0 : undefined} placeholder={f.placeholder} value={form[f.key]} required={f.required} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />}
          </label>
        ))}
        <div className="flex gap-3">
          <button className={primary} disabled={busy}>{busy ? "Saving…" : editId ? "Save changes" : "Add"}</button>
          {editId && <button type="button" className={ghost} onClick={() => { setEditId(null); setForm(blank); }}>Cancel</button>}
        </div>
      </form>
      <section aria-label={`${title} list`}>
        <h2 className="mb-4 font-display text-xl font-extrabold">Saved{rows ? ` (${rows.length})` : ""}</h2>
        {rows === null ? <p className="text-mute">Loading…</p> : rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-ink/30 p-6">
            <p className="text-mute">Nothing saved yet.{seed ? " Your site shows built-in entries until you save one. Import them once to edit them here." : ""}</p>
            {seed && <button className={`${ghost} mt-4`} disabled={busy} onClick={importSeed}>Import current entries</button>}
          </div>
        ) : (
          <ul className="space-y-3">
            {rows.map((r) => { const [a, b] = line(r); return (
              <li key={r._id} className={`${card} !p-5`}>
                <p className="font-display text-lg font-medium">{a}</p><p className="text-sm text-mute">{b}</p>
                <div className="mt-3 flex items-center gap-2 text-sm">
                  {confirmId === r._id ? (
                    <><button className="rounded-lg bg-red-600 px-3 py-1.5 font-medium text-white" disabled={busy} onClick={() => remove(r)}>Confirm delete</button><button className="px-2 py-1.5" onClick={() => setConfirmId(null)}>Cancel</button></>
                  ) : (
                    <><button className={`${ghost} !px-3 !py-1.5`} onClick={() => edit(r)}>Edit</button><button className="px-2 py-1.5 text-mute hover:text-ink" onClick={() => setConfirmId(r._id)}>Delete</button></>
                  )}
                </div>
              </li>); })}
          </ul>
        )}
      </section>
    </div>
  );
}