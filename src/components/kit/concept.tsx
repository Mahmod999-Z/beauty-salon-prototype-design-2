"use client";

import { useEffect, useRef, useState } from "react";

/**
 * This salon doesn't exist, so its phone number and WhatsApp mustn't reach a stranger.
 * Every tel:, WhatsApp and mailto: link on the page is caught here and explained instead.
 * Also shows the small "concept by X Built" label that links back to the showroom.
 */
export function ConceptGuard({ showroom = "https://www.xbuiltstudio.com/hair-and-beauty" }: { showroom?: string }) {
  const [note, setNote] = useState<{ title: string; body: string } | null>(null);
  const [show, setShow] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      let next: { title: string; body: string } | null = null;
      if (href.startsWith("tel:")) {
        next = { title: "Hier belt je klant de salon", body: "Dit is een concept: in de echte site gaat deze knop direct naar het nummer van de salon." };
      } else if (/wa\.me\/\d|api\.whatsapp\.com\/send\?phone=|^whatsapp:/.test(href)) {
        next = { title: "Hier opent WhatsApp met de salon", body: "Dit is een concept: in de echte site start de klant meteen een chat, met het bericht al ingevuld." };
      } else if (href.startsWith("mailto:")) {
        next = { title: "Hier mailt je klant de salon", body: "Dit is een concept: in de echte site opent de mail meteen, gericht aan de salon." };
      }
      if (!next) return;
      e.preventDefault();
      setNote(next);
      setShow(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setShow(false), 4200);
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <div className="k-root">
      <div className="k-toast" data-show={show} role="status" aria-live="polite">
        {note && (
          <>
            <strong>{note.title}</strong>
            {note.body}
          </>
        )}
      </div>
      <a className="k-pill" href={showroom} data-concept-pill>
        <span className="k-pill-x" aria-hidden="true">
          X
        </span>
        Concept door X Built <span aria-hidden="true">↗</span>
      </a>
    </div>
  );
}
