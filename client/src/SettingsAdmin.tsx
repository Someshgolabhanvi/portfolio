import { useEffect, useState, type FormEvent } from "react";

type Props = {
  call: (path: string, init?: RequestInit) => Promise<any>; fail: (e: unknown) => void; notify: (text: string) => void;
  seed: { about: string[]; skills: Record<string, string[]> };
};
const field = "mt-1 w-full rounded-lg border border-ink/20 bg-paper px-3 py-2.5 outline-none transition focus:border-cobalt focus:ring-2 focus:ring-cobalt/30";

export default function SettingsAdmin({ call, fail, notify, seed }: Props) {
  const [about, setAbout] = useState(seed.about.join("\n\n"));
  const [skills, setSkills] = useState(Object.entries(seed.skills).map(([g, v]) => `${g}: ${v.join(", ")}`).join("\n"));
  const [busy, setBusy] = useState(false);
  const [start, setStart] = useState("2024-08");

  useEffect(() => {
    call("/api/settings").then((d: { about?: string[]; careerStart?: string; skills?: { group: string; items: string[] }[] }) => {
      if (d.careerStart) setStart(d.careerStart);
      if (d.about?.length) setAbout(d.about.join("\n\n"));
      if (d.skills?.length) setSkills(d.skills.map((s) => `${s.group}: ${s.items.join(", ")}`).join("\n"));
    }).catch(fail);
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const body = {
        careerStart: start,
        about: about.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean),
        skills: skills.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
          const i = l.indexOf(":");
          if (i < 1) throw new Error(`Each skills line needs the form "Group: item, item". Check: ${l}`);
          return { group: l.slice(0, i).trim(), items: l.slice(i + 1).split(",").map((s) => s.trim()).filter(Boolean) };
        }),
      };
      await call("/api/settings", { method: "PUT", body: JSON.stringify(body) });
      notify("Site content saved");
    } catch (err) { fail(err); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={save} className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-ink/10 bg-card p-6 shadow-sm">
      <h2 className="font-display text-xl font-extrabold">Site content</h2>
      <label className="block text-sm font-medium">Career start (month your work experience begins; used to count your total experience)
        <input className={field} type="month" placeholder="YYYY-MM" pattern="\d{4}-(0[1-9]|1[0-2])" value={start} onChange={(e) => setStart(e.target.value)} required />
      </label>
      <label className="block text-sm font-medium">About text (separate paragraphs with a blank line)
        <textarea className={field} rows={10} value={about} onChange={(e) => setAbout(e.target.value)} />
      </label>
      <label className="block text-sm font-medium">Skills (one group per line, like "Backend: Node.js, Express.js")
        <textarea className={field} rows={8} value={skills} onChange={(e) => setSkills(e.target.value)} />
      </label>
      <button className="rounded-lg bg-cobalt px-5 py-2.5 font-medium text-oncobalt disabled:opacity-50" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}