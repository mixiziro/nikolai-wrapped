import { config } from "@/config";
import { stats } from "@/lib/stats";
import { fmt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Section } from "@/components/Section";
import { StickerView } from "@/components/StickerView";
import type { StickerStat } from "@/lib/types";

function Split({ s }: { s: StickerStat }) {
  return (
    <p className="mt-2 flex justify-center gap-3 text-xs tabular-nums">
      <span className="text-her" title={config.herName}>{config.herName.slice(0, 1)} {fmt(s.her)}</span>
      <span className="text-me" title={config.myName}>{config.myName.slice(0, 1)} {fmt(s.me)}</span>
    </p>
  );
}

export function Stickers() {
  const list = stats.topStickers;
  if (list.length === 0) return null;
  const podium = list.slice(0, 3);
  const rest = list.slice(3);

  return (
    <Section id="stickers" title="Стикеры, которые говорят за нас" note="Наши главные герои чата">
      <ol className="grid grid-cols-1 gap-10 sm:grid-cols-3">
        {podium.map((s, i) => (
          <li
            key={s.id}
            className={cn(
              "flex flex-col items-center rounded-3xl border bg-card/50 px-4 py-8 text-center",
              i === 0 && "border-primary/60 sm:-translate-y-4",
            )}
          >
            <StickerView sticker={s} className="size-36 sm:size-40" />
            <p className="mt-4 font-display text-4xl tabular-nums">× {fmt(s.total)}</p>
            <Split s={s} />
          </li>
        ))}
      </ol>

      {rest.length > 0 && (
        <ul className="mt-14 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
          {rest.map((s) => (
            <li key={s.id} className="flex flex-col items-center text-center">
              <StickerView sticker={s} className="size-24" />
              <p className="mt-2 font-display text-xl tabular-nums">× {fmt(s.total)}</p>
              <Split s={s} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
