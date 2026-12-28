import { BusyMeter } from "@/components/busy-meter";
import { BookButton } from "@/components/kit/booking";
import { PriceMenu } from "@/components/price-menu";
import { salon } from "@/lib/salon";
import { SunLight } from "@/components/sun-light";

export function PriceList() {
  return (
    <section id="diensten" className="relative isolate scroll-mt-20 bg-porcelain">
      <SunLight kind="blinds" />
      <div className="px-6 py-16 sm:px-10 sm:py-24 lg:px-20 lg:py-28">
        <div className="reveal flex flex-wrap items-end justify-between gap-6 pb-5">
          <div>
            <p className="font-display text-xs font-bold tracking-[0.22em] text-stripe uppercase">
              Barbiersmenu
            </p>
            <h2 className="mt-2.5 font-display text-[clamp(1.9rem,4.6vw,3.4rem)] leading-[0.95] font-bold tracking-[-0.04em]">
              Zes diensten,
              <br />
              één vakman.
            </h2>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-ink/70">
            Alle prijzen zijn vaste prijzen. Bellen mag, binnenlopen mag ook.
          </p>
        </div>
        <hr className="metal-rule reveal" />

        <PriceMenu />

        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start lg:gap-12">
          <div className="reveal flex flex-wrap items-center gap-x-6 gap-y-3">
            <BookButton className="inline-flex min-h-11 cursor-pointer items-center bg-ink px-5 font-display text-sm font-bold tracking-tight text-paper shadow-e1 transition-colors hover:bg-pole">
              Boek een stoel
            </BookButton>
            <p className="max-w-sm text-sm text-ink/70">{salon.walkIn}</p>
          </div>
          <div className="reveal reveal-d2">
            <BusyMeter />
          </div>
        </div>
      </div>
    </section>
  );
}
