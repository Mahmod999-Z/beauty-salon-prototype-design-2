"use client";

import { useEffect, useState } from "react";
import { getOpenStatus } from "@/lib/open-status";

export function OpenStatus({ className }: { className?: string }) {
  const [status, setStatus] = useState<{
    open: boolean;
    detail: string;
  } | null>(null);

  useEffect(() => {
    const update = () => setStatus(getOpenStatus());
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, []);

  if (!status) return null;

  return (
    <span className={`k-live ${className ?? ""}`} data-open={status.open}>
      <span aria-hidden="true" className="k-live-line" />
      <span>{status.open ? "Nu open" : "Nu gesloten"}</span>
      <span className="opacity-60">· {status.detail}</span>
    </span>
  );
}
