"use client";

import { createContext, useCallback, useContext, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { KitDialog, KitHead, type KitTheme } from "./dialog";
import { amsterdamNow, clock, dayKey, formatDay, icsFile, openDays, slotsFor, type Week } from "./time";

/**
 * Online booking for a concept salon: treatment, day and time, details, an optional iDEAL
 * deposit, and a confirmation with a calendar file. Nothing is sent or paid; the last step
 * says so. Any button on the page can open it through useBooking().open(serviceId).
 */

export type BookingService = {
  id: string;
  name: string;
  minutes: number;
  price: number | null;
  /** shown instead of the price, e.g. "vanaf €24,50" */
  priceLabel?: string;
  group?: string;
  /** a deposit asked when booking, paid with iDEAL */
  deposit?: number;
};

export type BookingSalon = { name: string; address: string; week: Week; who?: string };

export type BookingTheme = KitTheme;

const BookingContext = createContext<{ open: (serviceId?: string) => void }>({ open: () => {} });

export const useBooking = () => useContext(BookingContext);

export const euro = (n: number) => (Number.isInteger(n) ? `€${n}` : `€${n.toFixed(2).replace(".", ",")}`);

export function BookingProvider({ salon, services, theme, children }: { salon: BookingSalon; services: BookingService[]; theme: BookingTheme; children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; service?: string; n: number }>({ open: false, n: 0 });
  const open = useCallback((service?: string) => setState((s) => ({ open: true, service, n: s.n + 1 })), []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  const value = useMemo(() => ({ open }), [open]);
  return (
    <BookingContext.Provider value={value}>
      {children}
      {state.open && <BookingDialog key={state.n} salon={salon} services={services} theme={theme} initial={state.service} onClose={close} />}
    </BookingContext.Provider>
  );
}

/** A button that opens the booking, optionally with a treatment already chosen. */
export function BookButton({ service, className, children, style }: { service?: string; className?: string; children: ReactNode; style?: CSSProperties }) {
  const { open } = useBooking();
  return (
    <button type="button" className={className} style={style} onClick={() => open(service)}>
      {children}
    </button>
  );
}

type Step = "service" | "moment" | "details" | "deposit" | "paying" | "done";

const BANKS = ["ABN AMRO", "ASN Bank", "bunq", "ING", "Knab", "Rabobank", "Revolut", "SNS", "Triodos Bank", "Van Lanschot"];

function BookingDialog({ salon, services, theme, initial, onClose }: { salon: BookingSalon; services: BookingService[]; theme: BookingTheme; initial?: string; onClose: () => void }) {
  const [step, setStep] = useState<Step>(initial && services.some((s) => s.id === initial) ? "moment" : "service");
  const [serviceId, setServiceId] = useState<string | undefined>(initial);
  const service = services.find((s) => s.id === serviceId);
  const days = useMemo(() => openDays(salon.week, 14), [salon.week]);
  // the first day that still has room for a treatment
  const firstFree = (svc?: BookingService) => (svc ? Math.max(0, days.findIndex((d) => slotsFor(salon.week, d, svc.minutes).some((x) => x.free))) : 0);
  const [dayIndex, setDayIndex] = useState(() => firstFree(services.find((s) => s.id === initial)));
  const [slot, setSlot] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sms, setSms] = useState(true);
  const [bank, setBank] = useState<string | null>(null);
  const day = days[dayIndex];
  const todayKey = useMemo(() => dayKey(amsterdamNow().date), []);
  const slots = useMemo(() => (service && day ? slotsFor(salon.week, day, service.minutes) : []), [service, day, salon.week]);
  const free = slots.filter((s) => s.free).length;

  const withDeposit = Boolean(service?.deposit);
  const order: Step[] = withDeposit ? ["service", "moment", "details", "deposit"] : ["service", "moment", "details"];
  const index = Math.min(order.length, order.indexOf(step === "paying" ? "deposit" : step) + 1 || order.length + 1);
  const progress = step === "done" ? 1 : (index - 1) / order.length;

  const phoneOk = phone.replace(/\D/g, "").length >= 10;
  const detailsOk = name.trim().length >= 2 && phoneOk;

  const pay = () => {
    setStep("paying");
    window.setTimeout(() => setStep("done"), 1700);
  };

  const when = day && slot !== null ? `${formatDay(day).long} ${formatDay(day).num} ${formatDay(day).month}, ${clock(slot)}` : "";

  const download = () => {
    if (!service || !day || slot === null) return;
    const url = URL.createObjectURL(icsFile({ title: `${service.name} · ${salon.name}`, date: day, minutes: slot, length: service.minutes, location: salon.address }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `afspraak-${salon.name.toLowerCase().replace(/\s+/g, "-")}.ics`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const titles: Record<Step, string> = {
    service: "Kies je behandeling",
    moment: "Kies een moment",
    details: "Je gegevens",
    deposit: "Aanbetaling",
    paying: "Je bank opent",
    done: "Je afspraak staat",
  };

  const groups = Array.from(new Set(services.map((s) => s.group ?? "")));

  return (
    <KitDialog theme={theme} labelledBy="k-book-title" onClosed={onClose}>
      {(requestClose) => (
      <>
        <KitHead id="k-book-title" label={step === "done" ? salon.name : `Stap ${Math.min(index, order.length)} van ${order.length} · ${salon.name}`} title={titles[step]} progress={progress} onClose={requestClose} />

        <div className="k-body">
          {step === "service" && (
            <div className="k-step" role="radiogroup" aria-label="Behandeling">
              {groups.map((g) => (
                <div key={g} className="k-group">
                  {g && <p className="k-group-label">{g}</p>}
                  {services
                    .filter((s) => (s.group ?? "") === g)
                    .map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        role="radio"
                        aria-checked={serviceId === s.id}
                        className="k-option"
                        onClick={() => {
                          setServiceId(s.id);
                          setDayIndex(firstFree(s));
                          setSlot(null);
                          setStep("moment");
                        }}
                      >
                        <span className="k-option-name">{s.name}</span>
                        <span className="k-option-price">{s.priceLabel ?? (s.price !== null ? euro(s.price) : "")}</span>
                        <span className="k-option-meta">
                          {s.minutes} min{s.deposit ? ` · ${euro(s.deposit)} aanbetaling` : ""}
                        </span>
                      </button>
                    ))}
                </div>
              ))}
            </div>
          )}

          {step === "moment" && service && (
            <div className="k-step">
              <p className="k-note">
                {service.name} · {service.minutes} min{salon.who ? ` · bij ${salon.who}` : ""}
              </p>
              <div className="k-days" role="group" aria-label="Dag" style={{ marginTop: "1rem" }}>
                {days.map((d, i) => {
                  const f = formatDay(d);
                  return (
                    <button
                      key={d.toISOString()}
                      type="button"
                      className="k-day"
                      aria-pressed={i === dayIndex}
                      onClick={() => {
                        setDayIndex(i);
                        setSlot(null);
                      }}
                    >
                      <span className="k-day-name">{dayKey(d) === todayKey ? "vandaag" : f.short}</span>
                      <span className="k-day-num">{f.num}</span>
                      <span className="k-day-month">{f.month}</span>
                    </button>
                  );
                })}
              </div>
              <p className="k-note" aria-live="polite">
                {free > 0 ? `Nog ${free} ${free === 1 ? "plek" : "plekken"} op ${formatDay(day).long}.` : `Op ${formatDay(day).long} is alles bezet. Kies een andere dag.`}
              </p>
              <div className="k-slots" role="group" aria-label="Tijd">
                {slots.map((s) => (
                  <button key={s.minutes} type="button" className="k-slot" disabled={!s.free} aria-pressed={slot === s.minutes} onClick={() => setSlot(s.minutes)}>
                    {clock(s.minutes)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === "details" && service && (
            <form
              className="k-step"
              id="k-details"
              onSubmit={(e) => {
                e.preventDefault();
                if (!detailsOk) return;
                if (withDeposit) setStep("deposit");
                else setStep("done");
              }}
            >
              <p className="k-note">
                {service.name} · {when}
              </p>
              <div className="k-field" style={{ marginTop: "1.25rem" }}>
                <label className="k-label" htmlFor="k-name">
                  Naam
                </label>
                <input id="k-name" className="k-input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Voor- en achternaam" />
              </div>
              <div className="k-field">
                <label className="k-label" htmlFor="k-phone">
                  Mobiel nummer
                </label>
                <input id="k-phone" className="k-input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="06 …" />
              </div>
              <label className="k-check">
                <input type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} />
                <span>Stuur me een herinnering per sms, 24 uur van tevoren. Verzetten of afzeggen kan via de link in die sms.</span>
              </label>
            </form>
          )}

          {step === "deposit" && service?.deposit && (
            <div className="k-step">
              <p className="k-note">Voor {service.name.toLowerCase()} vragen we een aanbetaling. Die wordt verrekend met de prijs; kom je niet en zeg je niet af, dan houdt de salon hem.</p>
              <div className="k-amount" style={{ marginTop: "1.25rem" }}>
                <span>Aanbetaling</span>
                <strong>{euro(service.deposit)}</strong>
              </div>
              <p className="k-label" style={{ marginTop: "1.25rem" }}>
                Kies je bank (iDEAL)
              </p>
              <div className="k-banks" role="group" aria-label="Bank">
                {BANKS.map((b) => (
                  <button key={b} type="button" className="k-bank" aria-pressed={bank === b} onClick={() => setBank(b)}>
                    {b}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === "paying" && (
            <div className="k-step" style={{ padding: "2.5rem 0", textAlign: "center" }}>
              <p className="k-note">Je gaat naar {bank} om {service?.deposit ? euro(service.deposit) : ""} te betalen…</p>
              <span className="k-sweep" aria-hidden="true" />
            </div>
          )}

          {step === "done" && service && (
            <div className="k-step">
              <svg className="k-done-mark" viewBox="0 0 52 52" aria-hidden="true">
                <circle cx="26" cy="26" r="24" pathLength="1" />
                <path d="M15 27l7 7 15-16" pathLength="1" />
              </svg>
              <p style={{ fontSize: "0.9375rem", lineHeight: 1.55 }}>
                {name.trim().split(" ")[0] || "Top"}, tot {formatDay(day).long}! {sms ? "Je krijgt 24 uur van tevoren een sms met een link om te verzetten." : "Je ontvangt een bevestiging per sms."}
              </p>
              <dl className="k-summary">
                <div>
                  <dt>Behandeling</dt>
                  <dd>{service.name}</dd>
                </div>
                <div>
                  <dt>Wanneer</dt>
                  <dd>{when}</dd>
                </div>
                <div>
                  <dt>Waar</dt>
                  <dd>{salon.address}</dd>
                </div>
                {service.deposit ? (
                  <div>
                    <dt>Aanbetaling</dt>
                    <dd>{euro(service.deposit)} betaald via iDEAL</dd>
                  </div>
                ) : null}
              </dl>
              <p className="k-note" style={{ marginTop: "1.25rem" }}>
                Dit is een concept van X Built: er is niets echt geboekt, verstuurd of betaald. In de echte site komt de afspraak meteen in de agenda van de salon.
              </p>
            </div>
          )}
        </div>

        <div className="k-foot">
          {step === "moment" || step === "details" || step === "deposit" ? (
            <button type="button" className="k-back" onClick={() => setStep(step === "moment" ? "service" : step === "details" ? "moment" : "details")}>
              ← Terug
            </button>
          ) : (
            <span />
          )}
          {step === "service" && <span className="k-note">Kies een behandeling om verder te gaan</span>}
          {step === "moment" && (
            <button type="button" className="k-btn" disabled={slot === null} onClick={() => setStep("details")}>
              {slot === null ? "Kies een tijd" : `Verder met ${clock(slot)}`}
            </button>
          )}
          {step === "details" && (
            <button type="submit" form="k-details" className="k-btn" disabled={!detailsOk}>
              {withDeposit ? "Naar aanbetaling" : "Bevestig afspraak"}
            </button>
          )}
          {step === "deposit" && service?.deposit && (
            <button type="button" className="k-btn" disabled={!bank} onClick={pay}>
              Betaal {euro(service.deposit)} met iDEAL
            </button>
          )}
          {step === "done" && (
            <div style={{ display: "flex", gap: "0.5rem", marginLeft: "auto" }}>
              <button type="button" className="k-btn k-btn-ghost" onClick={download}>
                Zet in agenda
              </button>
              <button type="button" className="k-btn" onClick={requestClose}>
                Klaar
              </button>
            </div>
          )}
        </div>
      </>
      )}
    </KitDialog>
  );
}
