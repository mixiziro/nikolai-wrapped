import { stats } from "@/lib/stats";
import { fmt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { whoName } from "@/components/Legend";
import { Section } from "@/components/Section";
import type { Who } from "@/lib/types";

function PersonWords({ who }: { who: Who }) {
  const words = stats.topWords[who];
  const emojis = stats.topEmojis[who];
  const max = words[0]?.count ?? 1;
  const min = words[words.length - 1]?.count ?? 1;
  const size = (c: number) => 1 + (max === min ? 0 : (c - min) / (max - min)) * 1.1;

  return (
    <div>
      <h3 className="flex items-center gap-3 font-display text-3xl">
        <span className={cn("size-3 rounded-full", who === "her" ? "bg-her" : "bg-me")} aria-hidden />
        {whoName(who)}
      </h3>

      {words.length > 0 && (
        <ul className="mt-5 flex flex-wrap items-baseline gap-x-5 gap-y-2" aria-label="Любимые слова">
          {words.map((w) => (
            <li key={w.word} style={{ fontSize: `${size(w.count)}rem` }} title={`${fmt(w.count)} раз`}>
              {w.word}
            </li>
          ))}
        </ul>
      )}

      {emojis.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-3" aria-label="Любимые эмодзи">
          {emojis.map((e) => (
            <li key={e.emoji} className="flex flex-col items-center text-xs text-muted-foreground">
              <span className="text-3xl leading-none text-foreground">{e.emoji}</span>
              <span className="mt-1 tabular-nums">{fmt(e.count)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Words() {
  const phrases = stats.phrases.filter((p) => p.me + p.her > 0);

  return (
    <Section id="words" title="Наши слова" note="Что мы говорим чаще всего">
      <div className="grid gap-14 sm:grid-cols-2">
        <PersonWords who="her" />
        <PersonWords who="me" />
      </div>

      {phrases.length > 0 && (
        <ul className="mt-20 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {phrases.map((p) => (
            <li key={p.key} className="border-t pt-3">
              <p className="font-display text-xl">{p.label}</p>
              <p className="mt-1 text-sm">
                <span className="text-her">{whoName("her")}: {fmt(p.her)}</span>
                <span className="mx-2 text-muted-foreground">/</span>
                <span className="text-me">{whoName("me")}: {fmt(p.me)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
