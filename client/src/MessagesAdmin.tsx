import { useEffect, useState } from "react";

type Msg = { _id: string; name: string; email: string; message: string; createdAt: string };
type Props = { call: (path: string, init?: RequestInit) => Promise<any>; fail: (e: unknown) => void; notify: (text: string) => void };
const card = "rounded-2xl border border-ink/10 bg-card p-5 shadow-sm";

export default function MessagesAdmin({ call, fail, notify }: Props) {
  const [rows, setRows] = useState<Msg[] | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const refresh = async () => setRows(await call("/api/messages"));
  useEffect(() => { refresh().catch(fail); }, []);
  const remove = async (m: Msg) => {
    try { await call(`/api/messages/${m._id}`, { method: "DELETE" }); setConfirmId(null); notify("Message deleted"); await refresh(); }
    catch (e) { fail(e); }
  };
  return (
    <section aria-label="Messages" className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-xl font-extrabold">Messages{rows ? ` (${rows.length})` : ""}</h2>
        <button className="text-sm hover:underline" onClick={() => refresh().catch(fail)}>Refresh</button>
      </div>
      {rows === null ? <p className="text-mute">Loading…</p> : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/30 p-8 text-center text-mute">No messages yet.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((m) => (
            <li key={m._id} className={card}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-lg font-medium">{m.name}</p>
                <time className="text-sm text-mute" dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleString()}</time>
              </div>
              <a className="text-sm text-cobalt hover:underline" href={`mailto:${m.email}`}>{m.email}</a>
              <p className="mt-3 whitespace-pre-wrap">{m.message}</p>
              <div className="mt-4 flex items-center gap-3 text-sm">
                <a className="rounded-lg border border-ink/25 px-3 py-1.5 font-medium hover:bg-ink/5" href={`mailto:${m.email}?subject=Re: your message`}>Reply</a>
                {confirmId === m._id ? (
                  <>
                    <button className="rounded-lg bg-red-600 px-3 py-1.5 font-medium text-white" onClick={() => remove(m)}>Confirm delete</button>
                    <button onClick={() => setConfirmId(null)}>Cancel</button>
                  </>
                ) : <button className="text-mute hover:text-ink" onClick={() => setConfirmId(m._id)}>Delete</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}