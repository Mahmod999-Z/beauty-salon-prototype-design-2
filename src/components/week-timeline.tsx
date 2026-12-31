"use client";

import { useEffect, useState } from "react";
import { BookButton } from "@/components/kit/booking";
import { salon } from "@/lib/salon";

/**
 * The week as a timetable: each day a column on a 08:00–19:00 scale, the opening hours as a
 * bar, today marked with a hairline at the current time. Sunday stands out in the stripe
 * red, because in this town that's the reason to come here. Tapping a day opens booking.
 */
const FROM = 8;
const TO = 19;
const parse = (t: string) => {
  const m = t.match(/(\d{2}):(\d{2})–(\d{2}):(\d{2})/);
  return m ? [Number(m[1]) + Number(m[2]) / 60, Number(m[3]) + Number(m[4]) / 60] : null;
};

export function WeekTimeline() {
  // the visitor's "now" only exists in the browser
  const [now, setNow] = useState<{ day: number; hour: number } | null>(null);
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setNow({ day: (d.getDay() + 6) % 7, hour: d.getHours() + d.getMinutes() / 60 });
    };
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);
  const pct = (h: number) => ((h - FROM) / (TO - FROM)) * 100;

  return (
    <div className="reveal mt-10">
      <div className="grid grid-cols-[2.2rem_repeat(7,minmax(0,1fr))] gap-1.5">
        {/* the hours scale */}
        <div className="relative h-56 font-sans text-[0.6rem] tabular-nums text-ink/40">
          {[9, 12, 15, 18].map((h) => (
            <span key={h} className="absolute right-1 -translate-y-1/2" style={{ top: `${pct(h)}%` }}>
              {h}:00
            </span>
          ))}
        </div>
        {salon.hours.map((slot, i) => {
          const span = parse(slot.time);
          const today = now?.day === i;
          const bar = span ? (
            <span
              className={`absolute inset-x-0 transition-colors ${slot.sunday ? "bg-stripe" : "bg-ink group-hover:bg-pole"}`}
              style={{ top: `${pct(span[0])}%`, height: `${pct(span[1]) - pct(span[0])}%` }}
            />
          ) : null;
          return (
            <div key={slot.day} className="flex flex-col">
              {slot.closed ? (
                <div className="relative h-56 bg-[repeating-linear-gradient(135deg,transparent_0_6px,rgba(15,15,16,0.06)_6px_7px)]" aria-label={`${slot.day} gesloten`} />
              ) : (
                <BookButton className="group relative block h-56 w-full cursor-pointer bg-ink/[0.04]" style={{ borderRadius: 0 }}>
                  <span className="sr-only">
                    Boek op {slot.day.toLowerCase()}, {slot.time}
                  </span>
                  {bar}
                  {today && now && now.hour > FROM && now.hour < TO ? <span aria-hidden="true" className="absolute inset-x-[-3px] h-[2px] bg-paper ring-1 ring-ink" style={{ top: `${pct(now.hour)}%` }} /> : null}
                </BookButton>
              )}
              <span className={`mt-2 text-center font-display text-[0.7rem] font-bold uppercase tracking-[0.12em] ${slot.sunday ? "text-stripe" : today ? "text-ink" : "text-ink/45"}`}>
                {slot.day.slice(0, 2)}
              </span>
              {today ? <span className="mx-auto mt-1 h-px w-4 bg-ink" aria-hidden="true" /> : null}
            </div>
          );
        })}
      </div>
      <p className="mt-4 font-sans text-xs text-ink/50">Tik op een dag om een tijd te kiezen. Zondag open van 12:00 tot 16:00.</p>
    </div>
  );
}
