import { useEffect, useRef, useState, type FormEvent } from "react";

type Msg = { role: "user" | "assistant"; content: string };
const API = import.meta.env.VITE_API_URL ?? "";
const pool = ["What has Somesh built?", "What are his main skills?", "Tell me about his experience", "What is Redux, and how has he used it?", "Tell me about his education", "What tools has he worked with?", "How can I contact him?"];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    try {
      const saved = (JSON.parse(sessionStorage.getItem("chat") ?? "[]") as Msg[]).filter((m) => m.content);
      if (saved.at(-1)?.role === "user") saved.pop(); // an unanswered question from before a refresh
      return saved;
    } catch { return []; }
  });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const ctrl = useRef<AbortController | null>(null);

  useEffect(() => {
    const show = () => setOpen(true);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("open-chat", show); window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("open-chat", show); window.removeEventListener("keydown", esc); };
  }, []);
  useEffect(() => { if (!busy) try { sessionStorage.setItem("chat", JSON.stringify(msgs)); } catch { /* storage blocked */ } }, [msgs, busy]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, open]);

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    const history: Msg[] = [...msgs, { role: "user", content: question }];
    setMsgs([...history, { role: "assistant", content: "" }]); setText(""); setErr(""); setBusy(true);
    const ac = new AbortController();
    ctrl.current = ac;
    try {
      const r = await fetch(`${API}/api/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: history.slice(-9) }), signal: ac.signal });
      if (!r.ok || !r.body) {
        const d: { error?: string } = await r.json().catch(() => ({}));
        throw new Error(d.error ?? "The assistant is unavailable right now.");
      }
      const reader = r.body.getReader(), dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMsgs([...history, { role: "assistant", content: acc }]);
      }
      if (!acc.trim()) throw new Error("The assistant sent an empty reply. Please try again.");
    } catch (e) { if ((e as Error).name !== "AbortError") { setMsgs(msgs); setErr((e as Error).message); } } finally { setBusy(false); }
  };
  const newChat = () => { ctrl.current?.abort(); setMsgs([]); setErr(""); setText(""); setBusy(false); };
  const asked = new Set(msgs.filter((m) => m.role === "user").map((m) => m.content));
  const next = pool.filter((q) => !asked.has(q)).slice(0, 3);
  const submit = (e: FormEvent) => { e.preventDefault(); ask(text); };

  if (!open) return (
    <button onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-20 rounded-full bg-cobalt px-5 py-3 font-medium text-oncobalt shadow-lg transition hover:opacity-90">Ask about Somesh</button>
  );
  return (
    <div role="dialog" aria-label="Ask about Somesh" className="fixed bottom-5 right-5 z-20 flex h-[70vh] max-h-[520px] w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border border-ink/15 bg-card shadow-2xl">
      <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
        <p className="font-display font-extrabold">Ask about Somesh</p>
        <div className="flex items-center gap-3">
          {msgs.length > 0 && <button onClick={newChat} className="text-sm text-mute hover:text-ink">New chat</button>}
          <button onClick={() => setOpen(false)} aria-label="Close chat" className="text-xl leading-none text-mute hover:text-ink">×</button>
        </div>
      </div>
      <div role="log" aria-live="polite" className="flex-1 space-y-3 overflow-auto p-4">
        {msgs.length === 0 && (
          <div className="space-y-2">
            <p className="text-sm text-mute">Ask about his work, projects, or skills. Answers come from this portfolio only.</p>
            {pool.slice(0, 3).map((q) => <button key={q} onClick={() => ask(q)} className="block w-full rounded-lg border border-ink/20 px-3 py-2 text-left text-sm hover:bg-ink/5">{q}</button>)}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : ""}>
            <p className={`inline-block max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-left text-sm ${m.role === "user" ? "bg-cobalt text-oncobalt" : "bg-paper"}`}>{m.content.replace(/\*\*/g, "") || "…"}</p>
            {m.role === "assistant" && /contact form/i.test(m.content) && (
              <button onClick={() => { setOpen(false); document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" }); }}
                className="mt-1 block text-xs font-medium text-cobalt hover:underline">Go to the contact form</button>
            )}
          </div>
        ))}
        {!busy && msgs.length > 0 && next.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1" aria-label="Suggested follow-up questions">
            {next.map((q) => <button key={q} onClick={() => ask(q)} className="rounded-full border border-ink/20 px-3 py-1.5 text-left text-xs hover:bg-ink/5">{q}</button>)}
          </div>
        )}
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <div ref={end} />
      </div>
      <form onSubmit={submit} className="border-t border-ink/10 p-3">
        <div className="flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Type your question" aria-label="Your question"
            className="min-w-0 flex-1 rounded-lg border border-ink/20 bg-paper px-3 py-2 text-sm outline-none focus:border-cobalt" />
          <button disabled={busy || !text.trim()} className="rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-oncobalt disabled:opacity-50">Send</button>
        </div>
        <p className="mt-2 text-xs text-mute">AI can make mistakes. For anything important, use the contact form.</p>
      </form>
    </div>
  );
}