import { useEffect, useState, type FormEvent } from "react";

type Job = { _id: string; role: string; company: string; dates: string; points: string[]; order: number };
type Seed = { role: string; company: string; dates: string; points: string[] };
type Props = { call: (path: string, init?: RequestInit) => Promise<any>; fail: (e: unknown) => void; notify: (text: string) => void; seed: Seed };
const empty = { role: "", company: "", dates: "", order: "0", points: "" };
const field = "mt-1 w-full rounded-lg border border-ink/20 bg-paper px-3 py-2.5 outline-none transition focus:border-cobalt focus:ring-2 focus:ring-cobalt/30";
const card = "rounded-2xl border border-ink/10 bg-card p-6 shadow-sm";
const primary = "rounded-lg bg-cobalt px-5 py-2.5 font-medium text-oncobalt transition hover:opacity-90 disabled:opacity-50";
const ghost = "rounded-lg border border-ink/25 px-4 py-2.5 font-medium transition hover:bg-ink/5 disabled:opacity-50";

export default function ExperienceAdmin({ call, fail, notify, seed }: Props) {
  const [rows, setRows] = useState<Job[] | null>(null);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = async () => setRows(await call("/api/experience"));
  useEffect(() => { refresh().catch(fail); }, []);

  const send = async (body: object, id: string | null) => {
    await call(id ? `/api/experience/${id}` : "/api/experience", { method: id ? "PUT" : "POST", body: JSON.stringify(body) });
    await refresh();
  };
  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    const body = { role: form.role, company: form.company, dates: form.dates, order: Number(form.order) || 0,
      points: form.points.split("\n").map((s) => s.trim()).filter(Boolean) };
    try { await send(body, editId); notify(editId ? "Changes saved" : "Experience added"); setForm(empty); setEditId(null); }
    catch (err) { fail(err); } finally { setBusy(false); }
  };
  const importCurrent = async () => {
    setBusy(true);
    try { await send({ ...seed, order: 0 }, null); notify("Imported from your site"); } catch (err) { fail(err); } finally { setBusy(false); }
  };
  const edit = (r: Job) => {
    setEditId(r._id); setConfirmId(null);
    setForm({ role: r.role, company: r.company, dates: r.dates ?? "", order: String(r.order ?? 0), points: (r.points ?? []).join("\n") });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const remove = async (r: Job) => {
    setBusy(true);
    try { await call(`/api/experience/${r._id}`, { method: "DELETE" }); setConfirmId(null); notify("Deleted"); await refresh(); }
    catch (err) { fail(err); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={save} className={`${card} space-y-4`}>
        <h2 className="font-display text-xl font-extrabold">{editId ? "Edit experience" : "Add experience"}</h2>
        <label className="block text-sm font-medium">Job title<input className={field} value={form.role} maxLength={120} onChange={(e) => setForm({ ...form, role: e.target.value })} required /></label>
        <label className="block text-sm font-medium">Company<input className={field} value={form.company} maxLength={120} onChange={(e) => setForm({ ...form, company: e.target.value })} required /></label>
        <label className="block text-sm font-medium">Dates<input className={field} placeholder="August 2024 – Present" value={form.dates} maxLength={60} onChange={(e) => setForm({ ...form, dates: e.target.value })} /></label>
        <label className="block text-sm font-medium">What you did (one point per line)<textarea className={field} rows={10} value={form.points} onChange={(e) => setForm({ ...form, points: e.target.value })} /></label>
        <label className="block text-sm font-medium">Display order (lowest shows first)<input className={field} type="number" min={0} max={999} value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} /></label>
        <div className="flex gap-3">
          <button className={primary} disabled={busy}>{busy ? "Saving…" : editId ? "Save changes" : "Add experience"}</button>
          {editId && <button type="button" className={ghost} onClick={() => { setEditId(null); setForm(empty); }}>Cancel</button>}
        </div>
      </form>

      <section aria-label="Your experience">
        <h2 className="mb-4 font-display text-xl font-extrabold">Your experience{rows ? ` (${rows.length})` : ""}</h2>
        {rows === null ? <p className="text-mute">Loading…</p> : rows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-ink/30 p-6">
            <p className="text-mute">Nothing saved yet, so your site shows the experience written in the code. Import it once to edit it here.</p>
            <button className={`${ghost} mt-4`} disabled={busy} onClick={importCurrent}>Import my current experience</button>
          </div>
        ) : (
          <ul className="space-y-3">
            {rows.map((r) => (
              <li key={r._id} className={`${card} !p-5`}>
                <p className="font-display text-lg font-medium">{r.role}</p>
                <p className="text-sm text-mute">{r.company}{r.dates ? `, ${r.dates}` : ""} · {r.points?.length ?? 0} points</p>
                <div className="mt-3 flex items-center gap-2 text-sm">
                  {confirmId === r._id ? (
                    <>
                      <button className="rounded-lg bg-red-600 px-3 py-1.5 font-medium text-white" disabled={busy} onClick={() => remove(r)}>Confirm delete</button>
                      <button className="px-2 py-1.5" onClick={() => setConfirmId(null)}>Cancel</button>
                    </>
                  ) : (
                    <>
                      <button className={`${ghost} !px-3 !py-1.5`} onClick={() => edit(r)}>Edit</button>
                      <button className="px-2 py-1.5 text-mute hover:text-ink" onClick={() => setConfirmId(r._id)}>Delete</button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}