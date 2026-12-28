import { salon } from "@/lib/salon";
import { BookButton } from "@/components/kit/booking";

export function CallBar() {
  const sunday = salon.hours.find((slot) => slot.sunday);

  return (
    <div className="callbar-in fixed inset-x-0 bottom-0 z-40 border-t border-paper/15 bg-ink px-4 py-3 sm:hidden">
      <div className="flex items-center justify-between gap-3">
        <p className="font-display text-xs leading-tight font-semibold text-paper">
          Zondag open
          <span className="block font-sans font-normal text-paper/65">
            {sunday?.time}
          </span>
        </p>
        <BookButton className="callbar-pulse inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center bg-paper px-4 font-display text-sm font-bold tracking-tight text-ink">
          Boek online
        </BookButton>
        <a
          href={`tel:${salon.phoneTel}`}
          aria-label={`Bel ${salon.phoneDisplay}`}
          className="inline-flex min-h-11 items-center justify-center border border-paper/30 px-4 font-display text-sm font-bold text-paper"
        >
          Bel
        </a>
      </div>
    </div>
  );
}
