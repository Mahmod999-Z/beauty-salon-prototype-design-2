/**
 * Time helpers for the salon kit: opening hours, open-now status, free booking slots and a
 * calendar file. Everything is calculated in Amsterdam time, whatever the visitor's clock.
 */

/** Opening hours per weekday, indexed like Date.getDay(): 0 is Sunday. null = closed. */
export type Week = (readonly [string, string] | null)[];

const DAY_SHORT = ["zo", "ma", "di", "wo", "do", "vr", "za"];
const DAY_LONG = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
const MONTH_SHORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** The wall-clock date and time in Amsterdam right now. */
export function amsterdamNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Amsterdam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const date = new Date(Date.UTC(get("year"), get("month") - 1, get("day")));
  return { date, minutes: get("hour") * 60 + get("minute"), day: date.getUTCDay() };
}

/** A calendar day (UTC midnight) n days after `date`. */
export const addDays = (date: Date, n: number) => new Date(date.getTime() + n * 86_400_000);

export const dayKey = (date: Date) => date.toISOString().slice(0, 10);

export const formatDay = (date: Date) => ({
  short: DAY_SHORT[date.getUTCDay()],
  long: DAY_LONG[date.getUTCDay()],
  num: date.getUTCDate(),
  month: MONTH_SHORT[date.getUTCMonth()],
});

export type OpenStatus = {
  open: boolean;
  /** 0..1 through today's opening hours */
  progress: number;
  /** "tot 18:00" or "opent dinsdag 09:00" */
  label: string;
};

export function openStatus(week: Week, now = new Date()): OpenStatus {
  const { day, minutes } = amsterdamNow(now);
  const today = week[day];
  if (today) {
    const [a, b] = [toMinutes(today[0]), toMinutes(today[1])];
    if (minutes >= a && minutes < b) return { open: true, progress: (minutes - a) / (b - a), label: `tot ${today[1]}` };
    if (minutes < a) return { open: false, progress: 0, label: `opent vandaag ${today[0]}` };
  }
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    const hours = week[d];
    if (hours) return { open: false, progress: 0, label: `opent ${i === 1 ? "morgen" : DAY_LONG[d]} ${hours[0]}` };
  }
  return { open: false, progress: 0, label: "" };
}

/** Small deterministic random numbers, so the same day always shows the same busy times. */
function seeded(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export type Slot = { minutes: number; free: boolean };

/**
 * Start times on a day for a treatment of `length` minutes, every `step` minutes inside the
 * opening hours. About a third is already taken (more on Saturdays), and on today nothing
 * starts in the past or within the next half hour.
 */
export function slotsFor(week: Week, date: Date, length: number, step = 15, now = new Date()): Slot[] {
  const hours = week[date.getUTCDay()];
  if (!hours) return [];
  const [a, b] = [toMinutes(hours[0]), toMinutes(hours[1])];
  const rnd = seeded(`${dayKey(date)}:${length}`);
  const busy = date.getUTCDay() === 6 ? 0.5 : 0.32;
  const { date: today, minutes: nowMin } = amsterdamNow(now);
  const isToday = dayKey(date) === dayKey(today);
  const slots: Slot[] = [];
  for (let m = a; m + length <= b; m += step) {
    if (isToday && m < nowMin + 30) continue;
    slots.push({ minutes: m, free: rnd() > busy });
  }
  return slots;
}

/** The next `count` days the salon is open, starting today. */
export function openDays(week: Week, count: number, now = new Date()) {
  const { date, minutes } = amsterdamNow(now);
  const days: Date[] = [];
  for (let i = 0; days.length < count && i < 60; i++) {
    const d = addDays(date, i);
    const hours = week[d.getUTCDay()];
    if (!hours) continue;
    // today only while there's still time to book before closing
    if (i === 0 && minutes + 30 > toMinutes(hours[1]) - 15) continue;
    days.push(d);
  }
  return days;
}

/** A calendar file for the appointment, built from Amsterdam wall-clock time. */
export function icsFile({ title, date, minutes, length, location }: { title: string; date: Date; minutes: number; length: number; location: string }) {
  const stamp = (d: Date, m: number) => `${dayKey(d).replace(/-/g, "")}T${clock(m).replace(":", "")}00`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//X Built Studio//Concept//NL",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@concept.xbuiltstudio.com`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;TZID=Europe/Amsterdam:${stamp(date, minutes)}`,
    `DTEND;TZID=Europe/Amsterdam:${stamp(date, minutes + length)}`,
    `SUMMARY:${title}`,
    `LOCATION:${location}`,
    "DESCRIPTION:Concept-afspraak (voorbeeld). Er is niets echt geboekt.",
    "BEGIN:VALARM",
    "TRIGGER:-PT24H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${title}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
}
