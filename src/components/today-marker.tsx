"use client";

import { useEffect, useState } from "react";
import { getOpenStatus, getTodaySlot } from "@/lib/open-status";

export function TodayMarker({ day }: { day: string }) {
  const [state, setState] = useState<{ isToday: boolean; open: boolean } | null>(
    null,
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setState({
        isToday: getTodaySlot()?.day === day,
        open: getOpenStatus().open,
      });
    });
    return () => cancelAnimationFrame(id);
  }, [day]);

  if (!state?.isToday) return null;

  return (
    <span className="ml-2 align-middle font-sans text-[0.65rem] font-semibold tracking-[0.12em] uppercase opacity-60">
      vandaag{state.open ? ", nu open" : ""}
    </span>
  );
}
