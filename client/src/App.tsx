import { useEffect, useRef, useState, type ReactNode, type MouseEvent, type FormEvent } from "react";
import { profile as p, type Project } from "./data/profile";
import CommandPalette, { type Cmd } from "./CommandPalette";
import GitHubStrip from "./GitHubStrip";
import { Magnetic, Tilt } from "./Effects";
import ChatWidget from "./ChatWidget";
import { timelineSeed } from "./seeds";

type ApiProject = Project & { _id?: string };
type TL = { _id?: string; kind: string; title: string; org: string; dates: string; text: string };
type Quote = { _id: string; name: string; role: string; quote: string };
type Job = { _id?: string; role: string; company: string; dates: string; points: string[] };

const stages = [
  { k: "R", n: "React", x: 56 },
  { k: "E", n: "Express", x: 172 },
  { k: "N", n: "Node.js", x: 288 },
  { k: "M", n: "MongoDB", x: 404 },
];
const seq = [0, 1, 2, 3, 2, 1];
const notes = [
  "React sends a request when you click something.",
  "Express receives it and routes it to the right handler.",
  "Node.js runs the logic: auth, validation and business rules.",
  "MongoDB stores the data and returns what was asked for.",
  "Node.js shapes the result into a response.",
  "Express sends JSON back, and React updates the screen.",
];

const Diagram = () => {
  const [step, setStep] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setStep((s) => (s + 1) % seq.length), 1500);
    return () => clearInterval(t);
  }, [hold]);
  const a = seq[step];
  return (
    <div>
      <svg viewBox="0 0 460 200" role="group" aria-label="A request travelling through the MERN stack">
        <line x1="56" y1="30" x2="404" y2="30" className="flow stroke-cobalt" strokeWidth="2" strokeLinecap="round" />
        {stages.map((s) => (
          <line key={s.k} x1={s.x} y1="30" x2={s.x} y2="60" className="stroke-ink" strokeOpacity=".2" strokeWidth="2" />
        ))}
        <g className="transition-transform duration-700 ease-in-out" style={{ transform: `translate(${stages[a].x}px, 30px)` }}>
          <circle r="9" className="pulse fill-cobalt" />
          <circle r="9" className="fill-cobalt" />
        </g>
        {stages.map((s, i) => (
          <g key={s.k} tabIndex={0} role="button" aria-label={`${s.n}: ${notes[seq.indexOf(i)]}`} className="cursor-pointer"
            style={{ transform: a === i ? "scale(1.06)" : "none", transformBox: "fill-box", transformOrigin: "center", transition: "transform .3s" }}
            onMouseEnter={() => { setHold(true); setStep(seq.indexOf(i)); }} onMouseLeave={() => setHold(false)}
            onFocus={() => { setHold(true); setStep(seq.indexOf(i)); }} onBlur={() => setHold(false)}
            onClick={() => { setHold(true); setStep(seq.indexOf(i)); }}>
            <rect x={s.x - 46} y="60" width="92" height="90" rx="12" className="fill-card"
              stroke={a === i ? "var(--cobalt)" : "var(--ink)"} strokeOpacity={a === i ? 1 : 0.2} strokeWidth={a === i ? 3 : 1} />
            <text x={s.x} y="102" textAnchor="middle" fontSize="38" fontWeight="800" fontFamily="var(--font-display)"
              className={a === i ? "fill-cobalt" : "fill-ink"} fillOpacity={a === i ? 1 : 0.55}>{s.k}</text>
            <text x={s.x} y="130" textAnchor="middle" fontSize="12.5" fontWeight="500" className="fill-ink">{s.n}</text>
          </g>
        ))}
        <g fontSize="11" textAnchor="middle" className="fill-mute">
          <text x="56" y="178">Browser</text><text x="230" y="178">Server</text><text x="404" y="178">Database</text>
        </g>
      </svg>
      <p className="min-h-12 px-2 pb-2 text-center text-sm text-mute" aria-live={hold ? "polite" : "off"}>{notes[step]}</p>
    </div>
  );
};

function Reveal({ id, className = "", children }: { id?: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <section ref={ref} id={id} className={`reveal ${className}`}>{children}</section>;
}

const H2 = ({ children }: { children: string }) => (
  <h2 className="mb-6 font-display text-3xl font-extrabold tracking-tight">{children}</h2>
);

const track = (type: "view" | "resume") => {
  fetch(`${import.meta.env.VITE_API_URL ?? ""}/api/track`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type }), keepalive: true,
  }).catch(() => {});
};

function CountUp({ value }: { value: string }) {
  const m = value.match(/^(\D*)([\d,]+)(.*)$/);
  const ref = useRef<HTMLDivElement>(null);
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    if (!m || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = Number(m[2].replace(/,/g, ""));
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min((t - t0) / 1200, 1);
        setN(Math.round(target * (1 - Math.pow(1 - k, 3))));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(ref.current!);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value]);
  const text = m && n !== null ? `${m[1]}${m[2].includes(",") ? n.toLocaleString("en-US") : n}${m[3]}` : value;
  return <div ref={ref} className="font-display text-4xl font-extrabold">{text}</div>;
}

function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", message: "", website: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [err, setErr] = useState("");
  const send = async (e: FormEvent) => {
    e.preventDefault(); setState("sending");
    try {
      const r = await fetch(`${import.meta.env.VITE_API_URL ?? ""}/api/contact`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f),
      });
      if (!r.ok) {
        const d: { error?: string; details?: string[] } = await r.json().catch(() => ({}));
        throw new Error(d.details?.[0] ?? d.error ?? "Could not send your message");
      }
      setF({ name: "", email: "", message: "", website: "" }); setState("sent");
    } catch (x) { setErr((x as Error).message); setState("error"); }
  };
  const box = "mt-1 w-full rounded-lg border border-ink/20 bg-card px-3 py-2.5 outline-none focus:border-cobalt focus:ring-2 focus:ring-cobalt/30";
  return (
    <form onSubmit={send} className="mt-8 max-w-xl space-y-4">
      <h3 className="font-display text-lg font-medium">Or send me a message</h3>
      <label className="block text-sm font-medium">Name<input className={box} value={f.name} maxLength={100} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
      <label className="block text-sm font-medium">Email<input className={box} type="email" value={f.email} maxLength={200} onChange={(e) => setF({ ...f, email: e.target.value })} required /></label>
      <label className="block text-sm font-medium">Message<textarea className={box} rows={5} minLength={10} maxLength={2000} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} required /></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px]" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
      <button disabled={state === "sending"} className="rounded-md bg-cobalt px-5 py-3 font-medium text-oncobalt disabled:opacity-50">{state === "sending" ? "Sending…" : "Send message"}</button>
      {state === "sent" && <p role="status" className="text-mute">Thanks, your message was sent. I will reply soon.</p>}
      {state === "error" && <p role="alert" className="text-red-600">{err}</p>}
    </form>
  );
}


export default function App() {
  const [dark, setDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);

  // Load projects from the API; if it is unreachable or empty, keep the ones in profile.ts
  const [projects, setProjects] = useState<ApiProject[]>(p.projects);
  useEffect(() => {
    const base = import.meta.env.VITE_API_URL ?? "";
    fetch(`${base}/api/projects`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: ApiProject[]) => { if (Array.isArray(d) && d.length) setProjects(d); })
      .catch(() => {});
  }, []);

  // About text and skills from the API; if unreachable or empty, keep the ones in profile.ts
  const [about, setAbout] = useState<string[]>(p.about);
  const [resumeUrl, setResumeUrl] = useState(p.links.resume);
  const [skills, setSkills] = useState<[string, string[]][]>(Object.entries(p.skills));
  const chips = [...new Set(skills.flatMap(([, v]) => v))];
  useEffect(() => {
    const base = import.meta.env.VITE_API_URL ?? "";
    fetch(`${base}/api/settings`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { about?: string[]; resumeAt?: string; skills?: { group: string; items: string[] }[] }) => {
        if (d.resumeAt) setResumeUrl(`${base}/api/resume?v=${encodeURIComponent(d.resumeAt)}`);
        if (d.about?.length) setAbout(d.about);
        if (d.skills?.length) setSkills(d.skills.map((s) => [s.group, s.items]));
      })
      .catch(() => {});
  }, []);

  // Timeline and testimonials from the API; the timeline falls back to built-in entries
  const [timeline, setTimeline] = useState<TL[]>(timelineSeed);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  useEffect(() => {
    const base = import.meta.env.VITE_API_URL ?? "";
    const get = (path: string) => fetch(`${base}${path}`).then((r) => (r.ok ? r.json() : Promise.reject()));
    get("/api/timeline").then((d: TL[]) => { if (Array.isArray(d) && d.length) setTimeline(d); }).catch(() => {});
    get("/api/testimonials").then((d: Quote[]) => { if (Array.isArray(d)) setQuotes(d); }).catch(() => {});
  }, []);

  // Count one visit per browser session
  useEffect(() => {
    try { if (sessionStorage.getItem("seen")) return; sessionStorage.setItem("seen", "1"); } catch { /* storage blocked */ }
    track("view");
  }, []);

  // Thin progress bar at the top of the page
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const on = () => { const h = document.documentElement; setProgress((h.scrollTop / Math.max(h.scrollHeight - h.clientHeight, 1)) * 100); };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // Load experience from the API; if it is unreachable or empty, keep the one in profile.ts
  const [jobs, setJobs] = useState<Job[]>([p.job]);
  useEffect(() => {
    const base = import.meta.env.VITE_API_URL ?? "";
    fetch(`${base}/api/experience`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Job[]) => { if (Array.isArray(d) && d.length) setJobs(d); })
      .catch(() => {});
  }, []);

  const glow = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const go = (id: string) => () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  const open = (url: string) => () => window.open(url, "_blank", "noopener");
  const cmds: Cmd[] = [
    ...["about", "work", "journey", "projects", "skills", "contact"].map((id) => ({ label: `Go to ${id[0].toUpperCase() + id.slice(1)}`, group: "Navigate", run: go(id) })),
    { label: "Open resume", group: "Links", run: () => { track("resume"); window.open(resumeUrl, "_blank", "noopener"); } },
    { label: "Open GitHub", group: "Links", run: open(p.links.github) },
    { label: "Open LinkedIn", group: "Links", run: open(p.links.linkedin) },
    { label: "Ask the AI assistant", group: "Actions", run: () => window.dispatchEvent(new Event("open-chat")) },
    { label: "Copy email address", group: "Actions", run: () => { navigator.clipboard?.writeText(p.links.email); } },
    { label: dark ? "Switch to light theme" : "Switch to dark theme", group: "Actions", run: () => setDark(!dark) },
  ];

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-8">
      <div className="fixed left-0 top-0 z-20 h-1 bg-cobalt" style={{ width: `${progress}%` }} aria-hidden="true" />
      <CommandPalette items={cmds} />
      <ChatWidget />
      <header className="flex items-center justify-between py-6">
        <span className="font-display font-extrabold">{p.name}</span>
        <nav className="flex items-center gap-5 text-sm text-mute">
          {["About", "Work", "Projects", "Skills", "Contact"].map((s) => (
            <a key={s} href={`#${s.toLowerCase()}`} className="hover:text-ink">{s}</a>
          ))}
          <button onClick={() => window.dispatchEvent(new Event("open-palette"))} aria-label="Open command palette"
            className="hidden rounded-md border border-ink/25 px-3 py-1 text-ink sm:block">Search <kbd className="text-xs text-mute">Ctrl K</kbd></button>
          <button onClick={() => setDark(!dark)} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            className="rounded-md border border-ink/25 px-3 py-1 text-ink">{dark ? "Light" : "Dark"}</button>
        </nav>
      </header>

      <main>
        <section onMouseMove={glow} className="-mx-5 grid gap-10 rounded-2xl px-5 py-12 sm:-mx-8 sm:px-8 md:grid-cols-2 md:items-center"
          style={{ backgroundImage: "radial-gradient(480px circle at var(--mx,75%) var(--my,25%), color-mix(in srgb, var(--cobalt) 16%, transparent), transparent 70%)" }}>
          <div>
            <h1 className="font-display text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              {p.headline.split(" ").map((w, i) => (
                <span key={i} className="word" style={{ animationDelay: `${i * 80}ms` }}>{w}&nbsp;</span>
              ))}
            </h1>
            <p className="word mt-6 max-w-prose text-lg text-mute" style={{ animationDelay: "1s" }}>{p.intro}</p>
            <div className="fade-up mt-8 flex flex-wrap gap-6" style={{ animationDelay: "1.2s" }}>
              <Magnetic><a href="#contact" className="rounded-md bg-cobalt px-5 py-3 font-medium text-oncobalt">Get in touch</a></Magnetic>
              <Magnetic><a href={resumeUrl} target="_blank" rel="noopener noreferrer" onClick={() => track("resume")} className="rounded-md border border-ink/30 px-5 py-3 font-medium">Download resume</a></Magnetic>
            </div>
            <p className="mt-4 text-sm text-mute">{p.location}. {p.availability}.</p>
          </div>
          <div className="rounded-lg bg-card p-4 shadow-sm"><Diagram /></div>
        </section>

        <div className="marquee-wrap overflow-hidden py-4" aria-hidden="true"
          style={{ maskImage: "linear-gradient(90deg,transparent,#000 10%,#000 90%,transparent)" }}>
          <div className="marquee">
            {[...chips, ...chips].map((c, i) => (
              <span key={i} className="whitespace-nowrap rounded-full border border-ink/20 bg-card px-4 py-1.5 text-sm">{c}</span>
            ))}
          </div>
        </div>

        <Reveal className="grid gap-4 border-y border-ink/15 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {p.metrics.map((m) => (
            <div key={m.text}><CountUp value={m.value} /><div className="text-mute">{m.text}</div></div>
          ))}
        </Reveal>

        <Reveal id="about" className="py-16">
          <H2>About</H2>
          <div className="max-w-prose space-y-4 text-lg">{about.map((t) => <p key={t}>{t}</p>)}</div>
        </Reveal>

        <Reveal id="work" className="py-16">
          <H2>Work</H2>
          <div className="space-y-4">
            {jobs.map((j) => (
              <article key={j._id ?? j.role + j.company} className="max-w-3xl rounded-lg bg-card p-6 shadow-sm">
                <h3 className="font-display text-xl font-medium">{j.role}</h3>
                <p className="text-mute">{j.company}{j.dates ? `, ${j.dates}` : ""}</p>
                <ul className="mt-4 list-disc space-y-2 pl-5">{j.points.map((t) => <li key={t}>{t}</li>)}</ul>
              </article>
            ))}
          </div>
        </Reveal>

        <Reveal id="journey" className="py-16">
          <H2>Journey</H2>
          <ol className="relative max-w-3xl pl-8">
            <span className="tl-line absolute bottom-2 left-[7px] top-2 w-0.5 bg-cobalt/40" aria-hidden="true" />
            {timeline.map((t, i) => (
              <li key={t._id ?? t.title} className="tl-item relative pb-8 last:pb-0" style={{ transitionDelay: `${0.3 + i * 0.2}s` }}>
                <span className="absolute -left-8 top-1.5 h-4 w-4 rounded-full border-2 border-cobalt bg-paper" aria-hidden="true" />
                <p className="text-sm text-mute">{t.dates}</p>
                <h3 className="font-display text-xl font-medium">{t.title}</h3>
                {t.org && <p className="text-mute">{t.org}</p>}
                {t.text && <p className="mt-2">{t.text}</p>}
              </li>
            ))}
          </ol>
        </Reveal>

        <Reveal id="projects" className="py-16">
          <H2>Projects</H2>
          {projects.length === 0 ? (
            <p className="rounded-md border border-dashed border-ink/30 p-6 text-mute">AI and full-stack projects are being added. Check back soon.</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {projects.map((pr) => (
                <Tilt key={pr._id ?? pr.title}>
                <article className="h-full rounded-lg bg-card p-6">
                  <h3 className="font-display text-xl font-medium">{pr.title}</h3>
                  <p className="mt-2 text-mute">{pr.problem}</p>
                  <p className="mt-3 text-sm">{pr.stack.join(", ")}</p>
                  <div className="mt-4 flex gap-4 text-sm font-medium text-cobalt">
                    {pr.live && <a href={pr.live} target="_blank" rel="noopener noreferrer">Live demo</a>}{pr.repo && <a href={pr.repo} target="_blank" rel="noopener noreferrer">Source code</a>}
                  </div>
                </article>
                </Tilt>
              ))}
            </div>
          )}
          <GitHubStrip />
        </Reveal>

        <Reveal id="skills" className="py-16">
          <H2>Skills</H2>
          <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
            {skills.map(([k, v]) => (
              <div key={k}><dt className="font-display font-medium">{k}</dt><dd className="text-mute">{v.join(", ")}</dd></div>
            ))}
          </dl>
        </Reveal>

        {quotes.length > 0 && (
          <Reveal id="testimonials" className="py-16">
            <H2>Kind words</H2>
            <div className="grid gap-6 md:grid-cols-2">
              {quotes.map((q) => (
                <figure key={q._id} className="rounded-lg bg-card p-6 shadow-sm">
                  <blockquote>“{q.quote}”</blockquote>
                  <figcaption className="mt-4 text-sm text-mute"><strong className="text-ink">{q.name}</strong>{q.role ? `, ${q.role}` : ""}</figcaption>
                </figure>
              ))}
            </div>
          </Reveal>
        )}

        <Reveal id="contact" className="py-16">
          <H2>Contact</H2>
          <p className="mb-4 max-w-prose text-mute">Hiring for a backend or full-stack role with AI features? Email me and I will reply within a day.</p>
          <a href={`mailto:${p.links.email}`} className="font-display text-2xl font-medium text-cobalt underline underline-offset-4">{p.links.email}</a>
          <ContactForm />
          <p className="mt-6 flex gap-5 text-sm"><a href={p.links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a><a href={p.links.github} target="_blank" rel="noopener noreferrer">GitHub</a></p>
        </Reveal>
      </main>
      <footer className="border-t border-ink/15 py-6 text-sm text-mute">© 2026 {p.name}</footer>
    </div>
  );
}