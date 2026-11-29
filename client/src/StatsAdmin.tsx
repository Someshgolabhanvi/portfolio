import { useEffect, useState } from "react";

type Row = { day: string; type: "view" | "resume"; count: number };
type Props = { call: (path: string, init?: RequestInit) => Promise<any>; fail: (e: unknown) => void };
const card = "rounded-2xl border border-ink/10 bg-card p-6 shadow-sm";

export default function StatsAdmin({ call, fail }: Props) {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { call("/api/stats").then(setRows).catch(fail); }, []);
  if (!rows) return <p className="text-mute">Loading…</p>;
  const days = Array.from({ length: 30 }, (_, i) => new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10));
  const sum = (type: string, day?: string) => rows.filter((r) => r.type === type && (!day || r.day === day)).reduce((a, r) => a + r.count, 0);
  const views = days.map((d) => sum("view", d));
  const max = Math.max(1, ...views);
  return (
    <section className="mx-auto max-w-3xl space-y-6" aria-label="Visitor stats">
      <div className="grid gap-4 sm:grid-cols-2">
        {[["Page views", sum("view")], ["Resume downloads", sum("resume")]].map(([label, n]) => (
          <div key={label} className={card}><p className="font-display text-4xl font-extrabold">{n}</p><p className="text-mute">{label}, last 30 days</p></div>
        ))}
      </div>
      <div className={card}>
        <h2 className="mb-4 font-display text-xl font-extrabold">Views per day</h2>
        <div className="flex h-32 items-end gap-1" role="img" aria-label={`Daily page views for the last 30 days, ${sum("view")} in total`}>
          {views.map((v, i) => <div key={days[i]} title={`${days[i]}: ${v}`} className="flex-1 rounded-t bg-cobalt" style={{ height: `${(v / max) * 100}%`, minHeight: v ? 4 : 1 }} />)}
        </div>
        <p className="mt-3 text-sm text-mute">No names, IP addresses, or cookies are stored, only daily totals.</p>
      </div>
    </section>
  );
}