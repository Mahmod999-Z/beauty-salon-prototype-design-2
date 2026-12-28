"use client";

import { useEffect, useRef } from "react";

/**
 * Daylight on the wall behind a section: a pattern of light and shadow painted once, behind the
 * content. Scrolling gives it a push and it sways back to rest on a spring (a breeze through the
 * leaves, a blind settling), so a page that sits still draws nothing at all.
 *
 * Put it as the first child of an `isolate` section. Reduced motion keeps the light, without the sway.
 */

type Kind = "leaves" | "blinds" | "window";

const SWAY: Record<Kind, (p: number) => string> = {
  leaves: (p) => `translate3d(${p * 0.5}px, ${p * 0.15}px, 0) rotate(${p * 0.05}deg)`,
  blinds: (p) => `translate3d(0, ${p * 0.55}px, 0)`,
  window: (p) => `translate3d(${p * 0.45}px, ${p * 0.25}px, 0)`,
};

const K = 28; // spring stiffness
const C = 4.2; // damping: a little under critical, so it overshoots once and settles
const GAIN = 0.8;
const MAX = 26;

const layers = new Map<HTMLElement, Kind>();
let raf = 0;
let pos = 0;
let vel = 0;
let lastY = 0;
let last = 0;
let bound = false;

function frame(t: number) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
  last = t;
  vel += (-K * pos - C * vel) * dt;
  pos = Math.max(-MAX, Math.min(MAX, pos + vel * dt));
  for (const [el, kind] of layers) el.style.transform = SWAY[kind](pos);
  if (Math.abs(pos) < 0.05 && Math.abs(vel) < 0.05) {
    pos = vel = 0;
    for (const [el, kind] of layers) el.style.transform = SWAY[kind](0);
    raf = 0;
    return;
  }
  raf = requestAnimationFrame(frame);
}

function onScroll() {
  const y = window.scrollY;
  const dy = y - lastY;
  lastY = y;
  if (layers.size === 0) return;
  vel += Math.max(-60, Math.min(60, dy)) * GAIN;
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
}

export function SunLight({ kind, className = "" }: { kind: Kind; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    // only the layers on screen are moved
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) layers.set(el, kind);
      else layers.delete(el);
    });
    io.observe(el);
    if (!bound) {
      bound = true;
      lastY = window.scrollY;
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    return () => {
      io.disconnect();
      layers.delete(el);
    };
  }, [kind]);

  return (
    <div aria-hidden="true" className={`sun pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}>
      <div ref={ref} className={`sun-img sun-${kind}`} />
    </div>
  );
}
