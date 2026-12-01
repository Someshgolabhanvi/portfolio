import { useEffect, useState, type FormEvent } from "react";

type Props = { call: (path: string, init?: RequestInit) => Promise<any>; fail: (e: unknown) => void; notify: (text: string) => void };
const API = import.meta.env.VITE_API_URL ?? "";
const card = "mx-auto max-w-xl rounded-2xl border border-ink/10 bg-card p-6 shadow-sm";
const primary = "rounded-lg bg-cobalt px-5 py-2.5 font-medium text-oncobalt transition hover:opacity-90 disabled:opacity-50";
const ghost = "rounded-lg border border-ink/25 px-4 py-2.5 font-medium transition hover:bg-ink/5 disabled:opacity-50";

export default function ResumeAdmin({ call, fail, notify }: Props) {
  const [at, setAt] = useState<string | null | undefined>(undefined); // undefined while loading
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const load = async () => { const d = await call("/api/settings"); setAt(d.resumeAt ?? null); };
  useEffect(() => { load().catch(fail); }, []);

  const upload = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return;
    if (file.type !== "application/pdf") return fail(new Error("Please choose a PDF file"));
    if (file.size > 2 * 1024 * 1024) return fail(new Error("The file is larger than 2 MB"));
    setBusy(true);
    try {
      await call("/api/resume", { method: "PUT", headers: { "Content-Type": "application/pdf" }, body: file });
      notify("Resume updated"); setFile(null); await load();
    } catch (err) { fail(err); } finally { setBusy(false); }
  };
  const useBuiltIn = async () => {
    setBusy(true);
    try { await call("/api/resume", { method: "DELETE" }); notify("Now using the built-in file"); await load(); }
    catch (err) { fail(err); } finally { setBusy(false); }
  };

  const viewUrl = at ? `${API}/api/resume?v=${encodeURIComponent(at)}` : "/resume.pdf";
  return (
    <section className={card} aria-label="Resume">
      <h2 className="font-display text-xl font-extrabold">Resume</h2>
      <p className="mt-2 text-mute">
        {at === undefined ? "Loading…" : at ? `Your site is using the PDF uploaded here (updated ${new Date(at).toLocaleString()}).` : "Your site is using the built-in file that came with the site's code. Upload a PDF to replace it."}
      </p>
      <a className="mt-3 inline-block text-sm text-cobalt hover:underline" href={viewUrl} target="_blank" rel="noopener noreferrer">View current resume</a>
      <form key={String(at)} onSubmit={upload} className="mt-6 space-y-4">
        <label className="block text-sm font-medium">New resume (PDF, up to 2 MB)
          <input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-1 block w-full rounded-lg border border-ink/20 bg-paper px-3 py-2.5 text-sm" />
        </label>
        <div className="flex gap-3">
          <button className={primary} disabled={busy || !file}>{busy ? "Uploading…" : "Upload and replace"}</button>
          {at && <button type="button" className={ghost} disabled={busy} onClick={useBuiltIn}>Use the built-in file</button>}
        </div>
      </form>
      <p className="mt-4 text-sm text-mute">Anyone can download this file from your site, so check that it contains only details you want public, such as your phone number.</p>
    </section>
  );
}