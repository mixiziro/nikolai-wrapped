import { useMemo, useState, type CSSProperties } from "react";
import { Mail } from "lucide-react";
import { config } from "@/config";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const GLYPHS = ["✦", "❄", "♥", "★", "✧"];

/** Россыпь звёзд из центра при открытии письма. */
function Burst() {
  const particles = useMemo(
    () =>
      Array.from({ length: 30 }, () => {
        const angle = Math.random() * Math.PI * 2;
        const dist = 90 + Math.random() * 180;
        return {
          glyph: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          size: 14 + Math.random() * 18,
          style: {
            "--dx": `${Math.cos(angle) * dist}px`,
            "--dy": `${Math.sin(angle) * dist}px`,
            "--t": `${0.9 + Math.random() * 0.9}s`,
          } as CSSProperties,
        };
      }),
    [],
  );

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {particles.map((p, i) => (
        <span key={i} className="burst-p" style={{ ...p.style, fontSize: p.size }}>
          {p.glyph}
        </span>
      ))}
    </div>
  );
}

/** Письмо раскрывается по нажатию, дальше подарок. */
export function Finale() {
  const [open, setOpen] = useState(false);
  const hasGift = config.gift.title.trim() !== "";

  return (
    <section id="finale" className="relative mx-auto w-full max-w-2xl px-6 py-28 text-center sm:py-36">
      <h2 className="font-display text-4xl leading-[1.1] text-balance sm:text-5xl">
        Подарок от святого Николая
      </h2>

      <div className="relative mt-10 flex justify-center">
        {!open && (
          <Button size="lg" onClick={() => setOpen(true)}>
            <Mail /> Открыть письмо
          </Button>
        )}
        {open && <Burst />}
      </div>

      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-1000 ease-out",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <article className="mt-2 space-y-5 rounded-3xl border bg-card/60 px-6 py-10 text-left text-lg leading-relaxed sm:px-10">
            {config.finalMessage.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            <p className="pt-4 text-right font-hand text-4xl text-primary">С любовью, {config.myName}</p>
          </article>

          {hasGift && (
            <div className="mt-8 rounded-3xl border border-primary/60 px-6 py-8 text-center">
              <p className="text-5xl" aria-hidden>{config.gift.emoji}</p>
              <p className="mt-3 font-display text-3xl">{config.gift.title}</p>
              <p className="mx-auto mt-2 max-w-sm text-muted-foreground text-balance">{config.gift.text}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
