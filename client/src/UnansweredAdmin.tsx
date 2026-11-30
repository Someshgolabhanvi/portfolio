import { useEffect, useState } from "react";

type Q = { _id: string; question: string; snippet: string; count: number; lastAt: string };
type Props = { call: (path: string, init?: RequestInit) => Promise<any>; fail: (e: unknown) => void; notify: (text: string) => void };

export default function UnansweredAdmin({ call, fail, notify }: Props) {
  const [rows, setRows] = useState<Q[] | null>(null);
  const refresh = async () => setRows(await call("/api/unanswered"));
  useEffect(() => { refresh().catch(fail); }, []);
  const resolve = async (q: Q) => {
    try { await call(`/api/unanswered/${q._id}`, { method: "DELETE" }); notify("Marked as resolved"); await refresh(); }
    catch (e) { fail(e); }
  };
  return (
    <section aria-label="Unanswered questions" className="mx-auto max-w-3xl">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-display text-xl font-extrabold">Unanswered questions{rows ? ` (${rows.length})` : ""}</h2>
        <button className="text-sm hover:underline" onClick={() => refresh().catch(fail)}>Refresh</button>
      </div>
      <p className="mb-4 text-sm text-mute">Questions the assistant could not answer from your content. Add the missing detail in the Experience, Projects, Timeline or Site content tab, then click Resolved. Entries delete themselves after 90 days, and some may be false alarms.</p>
      {rows === null ? <p className="text-mute">Loading…</p> : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/30 p-8 text-center text-mute">Nothing unanswered so far.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((q) => (
            <li key={q._id} className="rounded-2xl border border-ink/10 bg-card p-5 shadow-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-lg font-medium">{q.question}</p>
                <span className="rounded-full bg-cobalt/15 px-3 py-0.5 text-sm text-cobalt">asked {q.count}×</span>
              </div>
              <p className="mt-1 text-sm text-mute">Last asked {new Date(q.lastAt).toLocaleString()}</p>
              <p className="mt-3 text-sm"><span className="text-mute">Assistant said: </span>{q.snippet}</p>
              <button className="mt-4 rounded-lg border border-ink/25 px-3 py-1.5 text-sm font-medium hover:bg-ink/5" onClick={() => resolve(q)}>Resolved</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}