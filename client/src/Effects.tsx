import { useRef, type MouseEvent, type ReactNode } from "react";

// Only on devices with a real pointer, and never when the visitor prefers reduced motion
const fine = () => window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;

export function Tilt({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: MouseEvent) => {
    if (!fine()) return;
    const el = ref.current!, r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(800px) rotateX(${-y * 6}deg) rotateY(${x * 6}deg) translateY(-2px)`;
  };
  return (
    <div ref={ref} className="transition-transform duration-200 ease-out" onMouseMove={move} onMouseLeave={() => { ref.current!.style.transform = ""; }}>
      {children}
    </div>
  );
}

export function Magnetic({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLSpanElement>(null);
  const move = (e: MouseEvent<HTMLSpanElement>) => {
    if (!fine()) return;
    const r = e.currentTarget.getBoundingClientRect();
    inner.current!.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.25}px, ${(e.clientY - (r.top + r.height / 2)) * 0.25}px)`;
  };
  return (
    <span className="inline-block" onMouseMove={move} onMouseLeave={() => { inner.current!.style.transform = ""; }}>
      <span ref={inner} className="inline-block transition-transform duration-200 ease-out">{children}</span>
    </span>
  );
}