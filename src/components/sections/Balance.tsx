import { config } from "@/config";
import { stats } from "@/lib/stats";
import { fmt, fmt1, formatDuration } from "@/lib/format";
import { useInView } from "@/components/InView";
import { Legend } from "@/components/Legend";
import { Section } from "@/components/Section";
import type { Pair } from "@/lib/types";

function SplitBar({ pair, format = fmt }: { pair: Pair; format?: (n: number) => string }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.5);
  const total = pair.me + pair.her;
  const herPct = total === 0 ? 50 : (pair.her / total) * 100;

  return (
    <div ref={ref} className="flex h-9 w-full gap-0.5 overflow-hidden rounded-full text-sm font-semibold text-background">
      <div
        className="flex min-w-14 items-center rounded-l-full bg-her pl-4 transition-[flex-basis] duration-1000 ease-out"
        style={{ flex: "0 0 auto", flexBasis: `${inView ? herPct : 50}%` }}
      >
        {format(pair.her)}
      </div>
      <div className="flex min-w-14 flex-1 items-center justify-end rounded-r-full bg-me pr-4">
        {format(pair.me)}
      </div>
    </div>
  );
}

function verdict(pair: Pair, what: string): string {
  const { me, her } = pair;
  const hi = Math.max(me, her);
  const lo = Math.min(me, her);
  if (hi === 0) return "";
  if (lo === 0 || hi / lo - 1 < 0.05) return `${what}: почти поровну`;
  const leader = her > me ? config.herName : config.myName;
  return `${what}: больше пишет ${leader}, на ${Math.round((hi / lo - 1) * 100)}%`;
}

export function Balance() {
  const rows: { label: string; pair: Pair; format?: (n: number) => string }[] = [
    { label: "Сообщения", pair: stats.messages },
    { label: "Слова", pair: stats.words },
    { label: "Слов в одном сообщении", pair: stats.avgWords, format: fmt1 },
    { label: "Стикеры", pair: stats.media.stickers },
    { label: "Голосовые", pair: stats.media.voice },
    { label: "Кто первым начинает разговор", pair: stats.starters },
  ].filter((r) => r.pair.me + r.pair.her > 0);

  const reply = stats.medianReplyMinutes;
  const replyFmt = (m: number) => (m < 1 ? "меньше минуты" : formatDuration(m * 60));

  return (
    <Section id="balance" title="Кто разговорчивее" note="Спойлер: оба не промах">
      <Legend className="mb-8" />
      <div className="space-y-8">
        {rows.map((r) => (
          <div key={r.label}>
            <p className="mb-2 text-sm text-muted-foreground">{r.label}</p>
            <SplitBar pair={r.pair} format={r.format} />
          </div>
        ))}
      </div>

      {(reply.me > 0 || reply.her > 0) && (
        <div className="mt-14 grid gap-8 border-t pt-8 sm:grid-cols-2">
          <div>
            <p className="font-display text-2xl">{config.herName} отвечает за</p>
            <p className="mt-1 text-3xl text-her">{replyFmt(reply.her)}</p>
          </div>
          <div>
            <p className="font-display text-2xl">{config.myName} отвечает за</p>
            <p className="mt-1 text-3xl text-me">{replyFmt(reply.me)}</p>
          </div>
          <p className="text-sm text-muted-foreground sm:col-span-2">
            Медианное время ответа внутри одного разговора. {verdict(stats.messages, "По сообщениям")}.
          </p>
        </div>
      )}
    </Section>
  );
}
