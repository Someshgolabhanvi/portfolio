import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { profile, type Project } from "./data/profile";
import ExperienceAdmin from "./ExperienceAdmin";
import MessagesAdmin from "./MessagesAdmin";
import StatsAdmin from "./StatsAdmin";
import ResumeAdmin from "./ResumeAdmin";
import UnansweredAdmin from "./UnansweredAdmin";
import CrudAdmin, { timelineConfig, testimonialConfig } from "./CrudAdmin";
import { timelineSeed } from "./seeds";
import SettingsAdmin from "./SettingsAdmin";

type Row = Project & { _id: string };
type Form = { title: string; problem: string; live: string; repo: string; tags: string[] };
const API = import.meta.env.VITE_API_URL ?? "";
const empty: Form = { title: "", problem: "", live: "", repo: "", tags: [] };
const field = "mt-1 w-full rounded-lg border border-ink/20 bg-paper px-3 py-2.5 outline-none transition focus:border-cobalt focus:ring-2 focus:ring-cobalt/30";
const card = "rounded-2xl border border-ink/10 bg-card p-6 shadow-sm";
const primary = "rounded-lg bg-cobalt px-5 py-2.5 font-medium text-oncobalt transition hover:opacity-90 disabled:opacity-50";
const ghost = "rounded-lg border border-ink/25 px-4 py-2.5 font-medium transition hover:bg-ink/5 disabled:opacity-50";

const labels = { projects: "Projects", experience: "Experience", timeline: "Timeline", testimonials: "Testimonials", messages: "Messages", unanswered: "Unanswered", content: "Site content", resume: "Resume", stats: "Stats" } as const;

export default function Admin() {
  const [token, setToken] = useState(""); // memory only: a refresh logs you out
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [tagText, setTagText] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"login" | "forgot" | "reset">(location.pathname === "/admin/reset" ? "reset" : "login");
  const [pw2, setPw2] = useState("");
  const [sent, setSent] = useState(false);
  const [tab, setTab] = useState<keyof typeof labels>("projects");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    document.title = "Admin";
    const robots = document.createElement("meta");
    robots.name = "robots"; robots.content = "noindex";
    document.head.appendChild(robots);
    document.documentElement.dataset.theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);

  const call = async (path: string, init: RequestInit = {}) => {
    const r = await fetch(`${API}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...((init.headers as Record<string, string> | undefined) ?? {}) },
    });
    if (r.status === 401 && token) { setToken(""); throw new Error("Session expired. Please log in again."); }
    if (!r.ok) {
      const d: { error?: string; details?: string[] } = await r.json().catch(() => ({}));
      throw new Error([d.error, ...(d.details ?? [])].filter(Boolean).join(": ") || "Request failed");
    }
    return r.status === 204 ? null : r.json();
  };
  const fail = (e: unknown) => setToast({ text: (e as Error).message, ok: false });
  const refresh = async () => setRows(await call("/api/projects"));
  useEffect(() => { if (token) refresh().catch(fail); }, [token]);

  const login = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const d = await call("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      setToken(d.token); setPassword("");
    } catch (err) { fail(err); } finally { setBusy(false); }
  };

  const forgot = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try { await call("/api/auth/forgot", { method: "POST", body: JSON.stringify({ email }) }); setSent(true); }
    catch (err) { fail(err); } finally { setBusy(false); }
  };

  const reset = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== pw2) return setToast({ text: "Passwords do not match", ok: false });
    setBusy(true);
    try {
      const token = new URLSearchParams(location.search).get("token");
      await call("/api/auth/reset", { method: "POST", body: JSON.stringify({ token, password }) });
      history.replaceState(null, "", "/admin");
      setPassword(""); setPw2(""); setMode("login");
      setToast({ text: "Password updated. Please log in.", ok: true });
    } catch (err) { fail(err); } finally { setBusy(false); }
  };

  const addTag = (raw: string) => {
    const t = raw.trim();
    if (t && !form.tags.includes(t) && form.tags.length < 20) setForm((f) => ({ ...f, tags: [...f.tags, t] }));
    setTagText("");
  };
  const onTagKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(tagText); }
    else if (e.key === "Backspace" && !tagText) setForm((f) => ({ ...f, tags: f.tags.slice(0, -1) }));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    const body = { title: form.title, problem: form.problem, stack: form.tags,
      ...(form.live ? { live: form.live } : {}), ...(form.repo ? { repo: form.repo } : {}) };
    try {
      await call(editId ? `/api/projects/${editId}` : "/api/projects", { method: editId ? "PUT" : "POST", body: JSON.stringify(body) });
      setToast({ text: editId ? "Changes saved" : "Project added", ok: true });
      setForm(empty); setEditId(null); await refresh();
    } catch (err) { fail(err); } finally { setBusy(false); }
  };

  const edit = (r: Row) => {
    setEditId(r._id); setConfirmId(null);
    setForm({ title: r.title, problem: r.problem ?? "", live: r.live ?? "", repo: r.repo ?? "", tags: r.stack ?? [] });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const remove = async (r: Row) => {
    setBusy(true);
    try { await call(`/api/projects/${r._id}`, { method: "DELETE" }); setConfirmId(null); setToast({ text: "Project deleted", ok: true }); await refresh(); }
    catch (err) { fail(err); } finally { setBusy(false); }
  };

  const dots = { backgroundImage: "radial-gradient(color-mix(in srgb, var(--ink) 14%, transparent) 1px, transparent 1px)", backgroundSize: "22px 22px" };

  return (
    <div className="min-h-screen" style={dots}>
      <header className="border-b border-ink/10 bg-paper/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-cobalt font-display text-sm font-extrabold text-oncobalt" aria-hidden="true">{"</>"}</span>
            <span className="font-display text-lg font-extrabold">Portfolio admin</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            {token && <span className="flex items-center gap-2 text-mute"><span className="h-2 w-2 rounded-full bg-green-500" aria-hidden="true" />Signed in</span>}
            <a href="/" className="hover:underline">View site</a>
            {token && <button onClick={() => setToken("")} className="hover:underline">Log out</button>}
          </div>
        </div>
      </header>

      {toast && (
        <p role="status" className={`fixed right-5 top-20 z-10 rounded-lg px-4 py-3 text-sm font-medium shadow-lg ${toast.ok ? "bg-cobalt text-oncobalt" : "bg-red-600 text-white"}`}>{toast.text}</p>
      )}

      <main className="mx-auto max-w-6xl px-5 py-10">
        {!token ? (
          mode === "forgot" ? (
            <form onSubmit={forgot} className={`${card} mx-auto max-w-sm space-y-4`}>
              <div><h1 className="font-display text-2xl font-extrabold">Reset your password</h1><p className="text-mute">Enter the admin email and a reset link will be sent.</p></div>
              {sent ? (
                <p role="status" className="rounded-lg bg-cobalt/15 px-3 py-2">If that email belongs to the admin account, a reset link is on its way. It works for 15 minutes.</p>
              ) : (
                <>
                  <label className="block text-sm font-medium">Email<input className={field} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
                  <button className={`${primary} w-full`} disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
                </>
              )}
              <button type="button" onClick={() => setMode("login")} className="text-sm text-mute hover:underline">Back to log in</button>
            </form>
          ) : mode === "reset" ? (
            <form onSubmit={reset} className={`${card} mx-auto max-w-sm space-y-4`}>
              <div><h1 className="font-display text-2xl font-extrabold">Choose a new password</h1><p className="text-mute">Use at least 12 characters.</p></div>
              <label className="block text-sm font-medium">New password<input className={field} type="password" autoComplete="new-password" minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
              <label className="block text-sm font-medium">Confirm password<input className={field} type="password" autoComplete="new-password" minLength={12} value={pw2} onChange={(e) => setPw2(e.target.value)} required /></label>
              <button className={`${primary} w-full`} disabled={busy}>{busy ? "Saving…" : "Update password"}</button>
            </form>
          ) : (
          <form onSubmit={login} className={`${card} mx-auto max-w-sm space-y-4`}>
            <div><h1 className="font-display text-2xl font-extrabold">Welcome back</h1><p className="text-mute">Log in to manage your portfolio.</p></div>
            <label className="block text-sm font-medium">Email<input className={field} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label className="block text-sm font-medium">Password
              <span className="relative block">
                <input className={`${field} pr-16`} type={showPw ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-mute">{showPw ? "Hide" : "Show"}</button>
              </span>
            </label>
            <button type="button" onClick={() => { setMode("forgot"); setSent(false); }} className="text-sm text-cobalt hover:underline">Forgot password?</button>
            <button className={`${primary} w-full`} disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
          </form>
          )
        ) : (
          <>
            <div role="tablist" className="mb-6 flex flex-wrap gap-2">
              {(Object.keys(labels) as (keyof typeof labels)[]).map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === t ? "bg-cobalt text-oncobalt" : "border border-ink/25"}`}>{labels[t]}</button>
              ))}
            </div>
            {tab === "resume" ? (
              <ResumeAdmin call={call} fail={fail} notify={(text) => setToast({ text, ok: true })} />
            ) : tab === "unanswered" ? (
              <UnansweredAdmin call={call} fail={fail} notify={(text) => setToast({ text, ok: true })} />
            ) : tab === "timeline" ? (
              <CrudAdmin {...timelineConfig} call={call} fail={fail} notify={(text) => setToast({ text, ok: true })} seed={timelineSeed} />
            ) : tab === "testimonials" ? (
              <CrudAdmin {...testimonialConfig} call={call} fail={fail} notify={(text) => setToast({ text, ok: true })} />
            ) : tab === "stats" ? (
              <StatsAdmin call={call} fail={fail} />
            ) : tab === "messages" ? (
              <MessagesAdmin call={call} fail={fail} notify={(text) => setToast({ text, ok: true })} />
            ) : tab === "content" ? (
              <SettingsAdmin call={call} fail={fail} notify={(text) => setToast({ text, ok: true })} seed={{ about: profile.about, skills: profile.skills }} />
            ) : tab === "experience" ? (
              <ExperienceAdmin call={call} fail={fail} notify={(text) => setToast({ text, ok: true })} seed={profile.job} />
            ) : (
          <>
            <div className="grid gap-6 lg:grid-cols-2">
              <form ref={formRef} onSubmit={save} className={`${card} space-y-4`}>
                <h2 className="font-display text-xl font-extrabold">{editId ? "Edit project" : "Add a project"}</h2>
                <label className="block text-sm font-medium">Title<input className={field} value={form.title} maxLength={120} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
                <label className="block text-sm font-medium">What problem it solves<textarea className={field} rows={3} maxLength={1000} value={form.problem} onChange={(e) => setForm({ ...form, problem: e.target.value })} /></label>
                <div>
                  <label htmlFor="tags" className="text-sm font-medium">Tech used</label>
                  <div className={`${field} flex flex-wrap items-center gap-2`}>
                    {form.tags.map((t) => (
                      <span key={t} className="flex items-center gap-1 rounded-full bg-cobalt/15 px-3 py-0.5 text-sm text-cobalt">
                        {t}<button type="button" aria-label={`Remove ${t}`} onClick={() => setForm({ ...form, tags: form.tags.filter((x) => x !== t) })}>×</button>
                      </span>
                    ))}
                    <input id="tags" className="min-w-24 flex-1 bg-transparent outline-none" value={tagText} maxLength={40} placeholder="Type and press Enter"
                      onChange={(e) => setTagText(e.target.value)} onKeyDown={onTagKey} onBlur={() => addTag(tagText)} />
                  </div>
                </div>
                <label className="block text-sm font-medium">Live link<input className={field} type="url" placeholder="https://" value={form.live} onChange={(e) => setForm({ ...form, live: e.target.value })} /></label>
                <label className="block text-sm font-medium">Source code link<input className={field} type="url" placeholder="https://" value={form.repo} onChange={(e) => setForm({ ...form, repo: e.target.value })} /></label>
                <div className="flex gap-3">
                  <button className={primary} disabled={busy}>{busy ? "Saving…" : editId ? "Save changes" : "Add project"}</button>
                  {editId && <button type="button" className={ghost} onClick={() => { setEditId(null); setForm(empty); }}>Cancel</button>}
                </div>
              </form>

              <aside className="lg:sticky lg:top-6 lg:self-start" aria-label="Live preview">
                <p className="mb-2 text-sm font-medium text-mute">Live preview, as it appears on your site</p>
                <article className="rounded-lg bg-card p-6 shadow-sm">
                  <h3 className="font-display text-xl font-medium">{form.title || "Project title"}</h3>
                  <p className="mt-2 text-mute">{form.problem || "A short description of the problem it solves."}</p>
                  <p className="mt-3 text-sm">{form.tags.length ? form.tags.join(", ") : "Tech, used, here"}</p>
                  <div className="mt-4 flex gap-4 text-sm font-medium text-cobalt">{form.live && <span>Live demo</span>}{form.repo && <span>Source code</span>}</div>
                </article>
              </aside>
            </div>

            <h2 className="mb-4 mt-12 font-display text-xl font-extrabold">Your projects{rows ? ` (${rows.length})` : ""}</h2>
            {rows === null ? <p className="text-mute">Loading…</p> : rows.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-ink/30 p-8 text-center text-mute">No projects yet. Add your first one above.</p>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {rows.map((r) => (
                  <li key={r._id} className={`${card} flex flex-col justify-between gap-4 !p-5`}>
                    <div><p className="font-display text-lg font-medium">{r.title}</p><p className="text-sm text-mute">{r.stack?.join(", ") || "No tech listed"}</p></div>
                    <div className="flex items-center gap-2 text-sm">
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
          </>
            )}
          </>
        )}
      </main>
    </div>
  );
}