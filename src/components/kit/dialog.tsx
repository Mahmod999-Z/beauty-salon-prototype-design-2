"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type KitTheme = {
  bg: string;
  fg: string;
  muted: string;
  line: string;
  soft: string;
  accent: string;
  accentFg: string;
  radius: string;
  head: string;
};

export const themeVars = (t: KitTheme) =>
  ({
    "--k-bg": t.bg,
    "--k-fg": t.fg,
    "--k-muted": t.muted,
    "--k-line": t.line,
    "--k-soft": t.soft,
    "--k-accent": t.accent,
    "--k-accent-fg": t.accentFg,
    "--k-radius": t.radius,
    "--k-head": t.head,
  }) as CSSProperties;

/**
 * The shell every kit dialog shares: slides up as a sheet on phones and sits centred on
 * bigger screens, locks the page behind it, keeps keyboard focus inside, closes on Escape
 * or a click outside, and animates out before it unmounts.
 */
export function KitDialog({ theme, labelledBy, onClosed, children }: { theme: KitTheme; labelledBy: string; onClosed: () => void; children: (close: () => void) => ReactNode }) {
  const [shown, setShown] = useState(false);
  const [closing, setClosing] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setShown(false);
    setClosing(true);
  }, []);

  // let the slide-out finish, then unmount
  useEffect(() => {
    if (!closing) return;
    const t = window.setTimeout(onClosed, 300);
    return () => window.clearTimeout(t);
  }, [closing, onClosed]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => setShown(true));
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key !== "Tab" || !panel.current) return;
      const items = panel.current.querySelectorAll<HTMLElement>("button:not(:disabled), input, textarea, select, a[href]");
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, [close]);

  return (
    <div className="k-root k-overlay" style={themeVars(theme)} data-open={shown} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={panel} className="k-panel" role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1}>
        {children(close)}
      </div>
    </div>
  );
}

/** Header with the step line and a close button, shared by the kit dialogs. */
export function KitHead({ id, label, title, progress, onClose }: { id: string; label: string; title: string; progress: number; onClose: () => void }) {
  return (
    <>
      <div className="k-head">
        <div>
          <p className="k-step-label">{label}</p>
          <h2 id={id} className="k-title">
            {title}
          </h2>
        </div>
        <button type="button" className="k-close" onClick={onClose} aria-label="Sluiten">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div className="k-progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${Math.max(0.04, Math.min(1, progress))})` }} />
      </div>
    </>
  );
}
