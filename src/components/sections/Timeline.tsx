import { useMemo, useState } from "react";
import { config } from "@/config";
import { stats } from "@/lib/stats";
import { fmt, formatDate, monthLabel, monthShort, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useInView } from "@/components/InView";
import { Legend } from "@/components/Legend";
import { Section } from "@/components/Section";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/** Сообщения по месяцам */
function MonthlyChart() {
  const data = stats.byMonth;
  const max = Math.max(1, ...data.map((d) => d.me + d.her));
  const peak = data.reduce((best, d, i) => (d.me + d.her > data[best].me + data[best].her ? i : best), 0);
  const [active, setActive] = useState<number | null>(null);
  const idx = active ?? peak;
  const cur = data[idx];
  const [ref, inView] = useInView<HTMLDivElement>(0.3);

  if (data.length === 0) return null;

  return (
    <div ref={ref}>
      <p className="mb-4 min-h-6 text-sm" aria-live="polite">
        <span className="font-medium">{monthLabel(cur.month)}</span>
        <span className="text-muted-foreground">
          {" "}
          — {fmt(cur.me + cur.her)} {plural(cur.me + cur.her, ["сообщение", "сообщения", "сообщений"])}
          {active === null && idx === peak ? " (рекордный месяц)" : ""}
        </span>
        <span className="ml-3 text-her">{config.herName} {fmt(cur.her)}</span>
        <span className="ml-3 text-me">{config.myName} {fmt(cur.me)}</span>
      </p>
      <div
        role="img"
        aria-label={`Сообщения по месяцам, всего ${data.length} мес.`}
        className="flex h-56 items-end gap-0.75"
        onMouseLeave={() => setActive(null)}
      >
        {data.map((d, i) => {
          const total = d.me + d.her;
          return (
            <button
              key={d.month}
              type="button"
              aria-label={`${monthLabel(d.month)}: ${fmt(total)}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              className="flex h-full flex-1 flex-col justify-end outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                className={cn(
                  "flex flex-col justify-end gap-0.5 overflow-hidden rounded-t-[3px] transition-[height,opacity] duration-1000 ease-out",
                  i === idx ? "opacity-100" : "opacity-70",
                )}
                style={{ height: inView ? `${(total / max) * 100}%` : "0%" }}
              >
                <span className="bg-her" style={{ flex: `${d.her} 1 0%` }} />
                <span className="bg-me" style={{ flex: `${d.me} 1 0%` }} />
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex gap-0.75 text-[11px] text-muted-foreground" aria-hidden>
        {data.map((d, i) => (
          <span key={d.month} className="flex-1 overflow-visible whitespace-nowrap">
            {d.month.endsWith("-01") || i === 0 ? d.month.slice(0, 4) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

const LEVEL_CLASSES = ["bg-white/[0.06]", "bg-primary/25", "bg-primary/45", "bg-primary/70", "bg-primary"];

function Heatmap({ year, p95 }: { year: number; p95: number }) {
  const [hover, setHover] = useState<string | null>(null);

  const { offset, days, cols, monthCols } = useMemo(() => {
    const jan1 = Date.UTC(year, 0, 1);
    const offset = (new Date(jan1).getUTCDay() + 6) % 7;
    const days = Math.round((Date.UTC(year + 1, 0, 1) - jan1) / 86_400_000);
    const cols = Math.ceil((offset + days) / 7);
    const monthCols = Array.from({ length: 12 }, (_, m) => {
      const dayOfYear = Math.round((Date.UTC(year, m, 1) - jan1) / 86_400_000);
      return Math.floor((offset + dayOfYear) / 7);
    });
    return { offset, days, cols, monthCols };
  }, [year]);

  const keyOf = (i: number) => new Date(Date.UTC(year, 0, 1 + i)).toISOString().slice(0, 10);
  const hoverCount = hover ? stats.daily[hover] ?? 0 : 0;

  return (
    <div>
      <p className="mb-3 min-h-6 text-sm text-muted-foreground" aria-live="polite">
        {hover
          ? `${formatDate(hover)}: ${hoverCount > 0 ? `${fmt(hoverCount)} ${plural(hoverCount, ["сообщение", "сообщения", "сообщений"])}` : "тишина"}`
          : "Каждый квадрат — один день. Чем ярче, тем больше мы писали."}
      </p>
      <div className="overflow-x-auto pb-2">
        <div className="min-w-165">
          <div className="mb-1 grid text-[11px] text-muted-foreground" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }} aria-hidden>
            {monthCols.map((c, m) => (
              <span key={m} className="whitespace-nowrap" style={{ gridColumnStart: c + 1, gridRowStart: 1 }}>
                {monthShort(m + 1)}
              </span>
            ))}
          </div>
          <div
            role="img"
            aria-label={`Календарь активности за ${year} год`}
            className="grid gap-0.75"
            style={{ gridTemplateRows: "repeat(7, auto)", gridAutoFlow: "column", gridAutoColumns: "1fr" }}
            onMouseLeave={() => setHover(null)}
          >
            {Array.from({ length: offset }, (_, i) => (
              <span key={`pad-${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const key = keyOf(i);
              const count = stats.daily[key] ?? 0;
              const level = count === 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((count / p95) * 4)));
              return (
                <span
                  key={key}
                  onMouseEnter={() => setHover(key)}
                  onClick={() => setHover(key)}
                  className={cn("aspect-square rounded-[3px]", LEVEL_CLASSES[level])}
                />
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground" aria-hidden>
        меньше
        {LEVEL_CLASSES.map((c) => (
          <span key={c} className={cn("size-3 rounded-[3px]", c)} />
        ))}
        больше
      </div>
    </div>
  );
}

export function Timeline() {
  const firstYear = Number(stats.chat.first.slice(0, 4));
  const lastYear = Number(stats.chat.last.slice(0, 4));
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);

  const p95 = useMemo(() => {
    const vals = Object.values(stats.daily).sort((a, b) => a - b);
    return vals.length ? vals[Math.min(vals.length - 1, Math.floor(vals.length * 0.95))] : 1;
  }, []);

  const best = stats.busiest[0];

  return (
    <Section id="timeline" title="Как менялась наша переписка" note="Месяц за месяцем, день за днём">
      <Legend className="mb-6" />
      <MonthlyChart />

      <div className="mt-16">
        <Tabs defaultValue={String(lastYear)}>
          {years.length > 1 && (
            <TabsList aria-label="Год">
              {years.map((y) => (
                <TabsTrigger key={y} value={String(y)}>
                  {y}
                </TabsTrigger>
              ))}
            </TabsList>
          )}
          {years.map((y) => (
            <TabsContent key={y} value={String(y)}>
              <Heatmap year={y} p95={p95} />
            </TabsContent>
          ))}
        </Tabs>
        {best && (
          <p className="mt-6 text-sm text-muted-foreground">
            Самый разговорчивый день: {formatDate(best.date)}, {fmt(best.count)}{" "}
            {plural(best.count, ["сообщение", "сообщения", "сообщений"])}.
          </p>
        )}
      </div>
    </Section>
  );
}
