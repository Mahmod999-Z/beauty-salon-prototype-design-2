/**
 * Text whose digits roll up through a full turn of 0–9 and settle on their value, like an
 * odometer. Pure CSS transforms; `on` starts it, `delay` staggers it. Screen readers get the
 * plain text.
 */
export function RollText({ text, on, delay = 0, className }: { text: string; on: boolean; delay?: number; className?: string }) {
  let d = 0;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex items-baseline whitespace-nowrap">
        {Array.from(text).map((ch, i) => {
          if (!/\d/.test(ch)) return <span key={i}>{ch === " " ? "\u00a0" : ch}</span>;
          const step = 10 + Number(ch);
          const wait = delay + d++ * 0.06;
          return (
            <span key={i} className="relative inline-block h-[1em] overflow-hidden leading-none">
              <span className="invisible">{ch}</span>
              <span
                className="absolute inset-x-0 top-0 flex flex-col motion-reduce:!transition-none"
                style={{
                  transform: `translate3d(0, ${on ? -step : 0}em, 0)`,
                  transition: on ? `transform 1.3s cubic-bezier(0.16, 1, 0.3, 1) ${wait.toFixed(2)}s` : "none",
                }}
              >
                {Array.from({ length: 20 }, (_, k) => (
                  <span key={k} className="block h-[1em] leading-none">
                    {k % 10}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
