"use client";

import { useEffect, useState } from "react";
import { openStatus, type OpenStatus, type Week } from "./time";

/**
 * "Nu open · tot 18:00" as a short hairline with light running through it while the salon
 * is open, and a still line when it's closed. Rendered after mount (it depends on the
 * visitor's clock), and refreshed every half minute.
 */
export function LiveLine({ week, className, openText = "Nu open", closedText = "Gesloten" }: { week: Week; className?: string; openText?: string; closedText?: string }) {
  const [status, setStatus] = useState<OpenStatus | null>(null);

  useEffect(() => {
    const update = () => setStatus(openStatus(week));
    update();
    const id = window.setInterval(update, 30_000);
    return () => window.clearInterval(id);
  }, [week]);

  return (
    <span className={`k-live ${className ?? ""}`} data-open={status?.open ?? false} aria-live="polite">
      <span className="k-live-line" aria-hidden="true" />
      <span suppressHydrationWarning>{status ? `${status.open ? openText : closedText} · ${status.label}` : "\u00a0"}</span>
    </span>
  );
}
