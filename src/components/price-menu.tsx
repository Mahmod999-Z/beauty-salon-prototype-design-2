"use client";

import Image from "next/image";
import { AnimatePresence, LazyMotion, domAnimation, m, useInView, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { useRef, useState } from "react";
import { BookButton } from "@/components/kit/booking";
import { RollText } from "@/components/roll-text";
import { formatEuroPrice, parseEuroPrice, salon, serviceId, serviceMinutes, whatsappHref } from "@/lib/salon";

/**
 * The barber's menu. Every service is one big row; open a row and it unfolds into what
 * happens in the chair, how long it takes on a one-hour track, and a booking button. The
 * combination deal writes out its own sum. On a desktop a photo of the service hangs from
 * the cursor on a spring and leans into the movement; prices roll in like a till.
 */

const DETAIL: Record<string, { text: string; photo: string; alt: string }> = {
  "Haar knippen": {
    text: "Schaar en tondeuse, afgestemd op je gezichtsvorm en hoe je haar valt. Je gaat gestyled de deur uit.",
    photo: "/media/style-short.jpg",
    alt: "Kort, strak geknipt herenkapsel",
  },
  "Kort baard": {
    text: "Je baard in model met tondeuse en schaar, met strakke lijnen langs wang en hals.",
    photo: "/media/gallery-portrait.jpg",
    alt: "Barbier werkt een baard bij",
  },
  "Lang baard": {
    text: "Voor een volle baard: in vorm knippen, uitdunnen waar het moet en afmaken met baardolie.",
    photo: "/media/gallery-interior.jpg",
    alt: "Een lange baard wordt verzorgd in de stoel",
  },
  "Haar met baard": {
    text: "Knippen en een korte baard in één afspraak, en goedkoper dan los.",
    photo: "/media/gallery-portrait.jpg",
    alt: "Knippen en baard in één afspraak",
  },
  "Haar wassen": {
    text: "Wassen met een korte hoofdhuidmassage. Los te boeken of bij een knipbeurt.",
    photo: "/media/gallery-interior.jpg",
    alt: "De wasbak in de zaak",
  },
  Contouren: {
    text: "Nek, oren en lijnen bijwerken tussen twee knipbeurten, zodat het strak blijft.",
    photo: "/media/style-short.jpg",
    alt: "Strakke contouren in de nek",
  },
};

const EASE = [0.16, 1, 0.3, 1] as const;
const PHOTO_W = 208; // w-52
const PHOTO_GAP = 28; // distance from the cursor
const TRACK = 60; // minutes on the time track

function bundle(service: (typeof salon.services)[number]) {
  if (!service.bundleOf) return null;
  const parts = service.bundleOf.map((name) => salon.services.find((s) => s.name === name)).filter((s) => s !== undefined);
  const separate = parts.reduce((sum, s) => sum + parseEuroPrice(s.price), 0);
  const savings = separate - parseEuroPrice(service.price);
  return savings > 0 ? { parts, separate, savings } : null;
}

export function PriceMenu() {
  const reduce = useReducedMotion() ?? false;
  const list = useRef<HTMLOListElement>(null);
  const seen = useInView(list, { once: true, margin: "0px 0px -15% 0px" });
  const [open, setOpen] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const [armed, setArmed] = useState(false);
  const fence = useRef(Infinity); // left edge of the minutes/price column, in viewport px

  const measureFence = () => {
    // every row has its own grid, so take the leftmost minutes (or, on small screens, price) column
    let left = Infinity;
    list.current?.querySelectorAll<HTMLElement>("[data-fence], [data-price]").forEach((el) => {
      const box = el.getBoundingClientRect();
      if (box.width > 0) left = Math.min(left, box.left);
    });
    fence.current = left;
  };

  // the photo that follows the cursor: position on a spring, tilt from horizontal speed
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, { stiffness: 260, damping: 28, mass: 0.6 });
  const y = useSpring(py, { stiffness: 260, damping: 28, mass: 0.6 });
  const vx = useVelocity(x);
  const tilt = useTransform(vx, [-1600, 0, 1600], [-9, 0, 9], { clamp: true });

  const fine = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  return (
    <LazyMotion features={domAnimation} strict>
      <ol
        ref={list}
        className="relative mt-2"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          // the photo never crosses into the minutes/price column, so a price is never covered
          px.set(Math.min(e.clientX, fence.current - PHOTO_W - PHOTO_GAP - 24));
          py.set(e.clientY);
        }}
        onPointerLeave={() => setHover(null)}
      >
        {salon.services.map((service, index) => {
          const isOpen = open === index;
          const minutes = serviceMinutes(service.name);
          const deal = bundle(service);
          const detail = DETAIL[service.name];
          const panel = `menu-${serviceId(service.name)}`;
          return (
            <m.li
              key={service.name}
              className={`menu-row group/row relative border-b border-ink/10 last:border-b-0 ${isOpen ? "is-open" : ""}`}
              initial={reduce ? false : { opacity: 0, y: 26 }}
              animate={seen || reduce ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.7, ease: EASE, delay: index * 0.07 }}
            >
              {/* barber-pole stripe that runs under the row you point at */}
              <span aria-hidden="true" className="menu-stripe pointer-events-none absolute inset-x-0 -bottom-px h-[2px]" />
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panel}
                  onClick={() => setOpen(isOpen ? -1 : index)}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "mouse" || !fine()) return;
                    measureFence();
                    if (!armed) {
                      // start the photo at the cursor instead of flying in from the corner
                      x.jump(Math.min(e.clientX, fence.current - PHOTO_W - PHOTO_GAP - 24));
                      y.jump(e.clientY);
                      setArmed(true);
                    }
                    setHover(index);
                  }}
                  onPointerLeave={() => setHover(null)}
                  className="grid w-full cursor-pointer grid-cols-[1.8rem_minmax(0,1fr)_auto] items-baseline gap-x-3 px-2 py-5 text-left sm:grid-cols-[2.5rem_minmax(0,1fr)_auto_auto] sm:gap-x-6 sm:py-6"
                >
                  <span className="font-serif text-sm font-semibold text-steel tabular-nums transition-colors duration-300 group-hover/row:text-stripe group-[.is-open]/row:text-stripe">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="menu-name min-w-0 font-display text-[clamp(1.35rem,3.6vw,2.4rem)] leading-[1.02] font-bold tracking-[-0.035em] text-ink transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/row:translate-x-2">
                    {service.name}
                  </span>
                  <span data-fence className="hidden font-sans text-xs font-semibold tracking-[0.14em] text-ink/45 uppercase tabular-nums sm:inline">{minutes} min</span>
                  <span data-price className="flex items-baseline gap-3">
                    <RollText
                      text={service.price}
                      on={seen || reduce}
                      delay={0.15 + index * 0.08}
                      className="font-serif text-[clamp(1.3rem,3vw,2.1rem)] leading-none font-semibold text-stripe tabular-nums"
                    />
                    <span aria-hidden="true" className="menu-plus relative ml-1 hidden size-3 self-center sm:block" />
                  </span>
                </button>
              </h3>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <m.div
                    id={panel}
                    key="panel"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ height: { duration: 0.55, ease: EASE }, opacity: { duration: 0.3 } }}
                    className="overflow-hidden"
                  >
                    <div className="grid grid-cols-[1.8rem_minmax(0,1fr)] gap-x-3 px-2 pb-7 sm:grid-cols-[2.5rem_minmax(0,1fr)] sm:gap-x-6">
                      <span aria-hidden="true" />
                      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] md:gap-12">
                        <div className="flex gap-4">
                          {/* on touch screens the photo sits in the row instead of at the cursor */}
                          <div className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden bg-bone [@media(hover:hover)_and_(pointer:fine)]:hidden">
                            <Image src={detail.photo} alt={detail.alt} fill sizes="80px" className="object-cover" />
                          </div>
                          <div className="min-w-0">
                            <p className="max-w-md text-[0.95rem] leading-relaxed text-ink/75">{detail.text}</p>
                            {deal && <Sum parts={deal.parts} separate={deal.separate} total={service.price} savings={deal.savings} />}
                          </div>
                        </div>
                        <div>
                          <TimeTrack minutes={minutes} />
                          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                            <BookButton
                              service={serviceId(service.name)}
                              className="inline-flex min-h-11 cursor-pointer items-center gap-2 bg-ink px-5 font-display text-sm font-bold tracking-tight text-paper transition-colors hover:bg-pole"
                            >
                              Boek {service.name.toLowerCase()} <span aria-hidden="true">→</span>
                            </BookButton>
                            <a
                              href={whatsappHref(`Hoi, ik wil graag "${service.name}" boeken bij ${salon.name}.`)}
                              target="_blank"
                              rel="noreferrer"
                              className="link-sweep font-sans text-xs font-semibold tracking-wide text-ink/60 hover:text-ink"
                            >
                              Of via WhatsApp
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </m.div>
                )}
              </AnimatePresence>
            </m.li>
          );
        })}

        {/* the photo on the cursor: every service photo is stacked, the one you point at shows */}
        {armed && !reduce && (
          <m.div
            aria-hidden="true"
            className="pointer-events-none fixed top-0 left-0 z-40 hidden w-52 [@media(hover:hover)_and_(pointer:fine)]:block"
            style={{ x, y, rotate: tilt, translateX: PHOTO_GAP, translateY: "-62%" }}
            initial={false}
            animate={{ opacity: hover === null ? 0 : 1, scale: hover === null ? 0.86 : 1 }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            <div className="relative aspect-[4/5] overflow-hidden bg-bone shadow-e3">
              {salon.services.map((s, i) => (
                <m.div
                  key={s.name}
                  className="absolute inset-0"
                  initial={false}
                  animate={{ clipPath: hover === i ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)", scale: hover === i ? 1 : 1.12 }}
                  transition={{ duration: 0.6, ease: EASE }}
                  style={{ zIndex: hover === i ? 2 : 1 }}
                >
                  <Image src={DETAIL[s.name].photo} alt="" fill sizes="208px" className="object-cover" />
                </m.div>
              ))}
              <span className="absolute bottom-0 left-0 z-10 bg-paper px-2 py-1 font-sans text-[0.65rem] font-bold tracking-[0.14em] text-ink uppercase">
                {hover !== null ? `${serviceMinutes(salon.services[hover].name)} min` : ""}
              </span>
            </div>
          </m.div>
        )}
      </ol>
    </LazyMotion>
  );
}

/** How long it takes, on a one-hour track with quarter-hour ticks. */
function TimeTrack({ minutes }: { minutes: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between font-sans text-[0.7rem] font-semibold tracking-[0.14em] text-ink/50 uppercase">
        <span>In de stoel</span>
        <span className="text-ink tabular-nums">{minutes} min</span>
      </div>
      <div className="relative mt-2 h-2 bg-ink/[0.06]">
        {[15, 30, 45].map((t) => (
          <span key={t} aria-hidden="true" className="absolute top-0 bottom-0 w-px bg-paper" style={{ left: `${(t / TRACK) * 100}%` }} />
        ))}
        <m.span
          aria-hidden="true"
          className="menu-time absolute inset-y-0 left-0 origin-left"
          style={{ width: `${Math.min(100, (minutes / TRACK) * 100)}%` }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
        />
      </div>
      <div aria-hidden="true" className="mt-1.5 flex justify-between font-sans text-[0.62rem] text-ink/35 tabular-nums">
        <span>0</span>
        <span>15</span>
        <span>30</span>
        <span>45</span>
        <span>60</span>
      </div>
    </div>
  );
}

/** The deal written out: the parts add up, the separate total is struck through, the price lands. */
function Sum({ parts, separate, total, savings }: { parts: readonly { name: string; price: string }[]; separate: number; total: string; savings: number }) {
  return (
    <p className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1 font-sans text-sm text-ink/70 tabular-nums">
      {parts.map((p, i) => (
        <span key={p.name} className="whitespace-nowrap">
          {i > 0 && <span className="mr-2 text-ink/35">+</span>}
          {p.name.toLowerCase()} {p.price}
        </span>
      ))}
      <span className="text-ink/35">=</span>
      <span className="relative whitespace-nowrap text-ink/45">
        {formatEuroPrice(separate)}
        <m.span
          aria-hidden="true"
          className="absolute top-1/2 right-[-2px] left-[-2px] h-[1.5px] origin-left bg-stripe"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.5, ease: EASE, delay: 0.45 }}
        />
      </span>
      <m.span
        className="font-semibold whitespace-nowrap text-ink"
        initial={{ opacity: 0, x: -6 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: EASE, delay: 0.75 }}
      >
        {total}, je bespaart {formatEuroPrice(savings)}
      </m.span>
    </p>
  );
}
