import { config } from "@/config";
import { stats } from "@/lib/stats";
import { fmt, WEEKDAYS_ON, WEEKDAYS_SHORT } from "@/lib/format";
import { useInView } from "@/components/InView";
import { Legend } from "@/components/Legend";
import { Section } from "@/components/Section";

const W = 480;
const H = 150;

type Pt = [number, number];

/** Плавная кривая через точки */
function smooth(pts: Pt[]): string {
  const t = 0.18;
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) * t;
    const c1y = Math.min(H, p1[1] + (p2[1] - p0[1]) * t);
    const c2x = p2[0] - (p3[0] - p1[0]) * t;
    const c2y = Math.min(H, p2[1] - (p3[1] - p1[1]) * t);
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

const argmax = (arr: number[]) => arr.reduce((best, v, i) => (v > arr[best] ? i : best), 0);
const sumOf = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

function HourChart() {
  const { me, her } = stats.byHour;
  const max = Math.max(1, ...me, ...her);
  const toPts = (arr: number[]): Pt[] => arr.map((v, i) => [(i / 23) * W, H - (v / max) * (H - 10)]);
  const herPts = toPts(her);
  const mePts = toPts(me);
  const area = (pts: Pt[]) => `${smooth(pts)} L${W},${H} L0,${H} Z`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H + 24}`}
      role="img"
      aria-label="Когда мы пишем: сообщения по часам суток"
      className="w-full"
    >
      <path d={area(herPts)} className="fill-her/20" />
      <path d={area(mePts)} className="fill-me/20" />
      <path d={smooth(herPts)} fill="none" strokeWidth={2.5} strokeLinecap="round" className="stroke-her" />
      <path d={smooth(mePts)} fill="none" strokeWidth={2.5} strokeLinecap="round" className="stroke-me" />
      <line x1={0} x2={W} y1={H} y2={H} className="stroke-border" />
      {[0, 6, 12, 18, 23].map((h) => (
        <text
          key={h}
          x={(h / 23) * W}
          y={H + 18}
          textAnchor={h === 0 ? "start" : h === 23 ? "end" : "middle"}
          className="fill-muted-foreground text-[11px]"
        >
          {hh(h)}
        </text>
      ))}
    </svg>
  );
}

function WeekdayChart() {
  const { me, her } = stats.byWeekday;
  const max = Math.max(1, ...me, ...her);
  const [ref, inView] = useInView<HTMLDivElement>(0.4);

  return (
    <div ref={ref} role="img" aria-label="Сообщения по дням недели" className="grid grid-cols-7 gap-2">
      {WEEKDAYS_SHORT.map((label, i) => (
        <div key={label} className="flex flex-col items-center gap-2">
          <div className="flex h-40 w-full items-end justify-center gap-0.75">
            <span
              title={`${config.herName}: ${fmt(her[i])}`}
              className="w-1/2 max-w-5 rounded-t-lg bg-her transition-[height] duration-1000 ease-out"
              style={{ height: inView ? `${(her[i] / max) * 100}%` : "0%" }}
            />
            <span
              title={`${config.myName}: ${fmt(me[i])}`}
              className="w-1/2 max-w-5 rounded-t-lg bg-me transition-[height] duration-1000 ease-out"
              style={{ height: inView ? `${(me[i] / max) * 100}%` : "0%" }}
            />
          </div>
          <span className="text-xs text-muted-foreground">{label}</span>
        </div>
      ))}
    </div>
  );
}

export function Rhythm() {
  const { me, her } = stats.byHour;
  const night = (arr: number[]) => {
    const total = sumOf(arr);
    return total === 0 ? 0 : Math.round((sumOf(arr.slice(0, 5)) / total) * 100);
  };
  const week = stats.byWeekday.me.map((v, i) => v + stats.byWeekday.her[i]);

  return (
    <Section id="rhythm" title="Когда мы пишем" note="У каждого свои часы">
      <Legend className="mb-6" />
      <HourChart />

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <p>
          <span className="text-her">{config.herName}</span> чаще всего пишет около{" "}
          <span className="font-display text-2xl">{hh(argmax(her))}</span>, а{" "}
          <span className="text-me">{config.myName}</span> около{" "}
          <span className="font-display text-2xl">{hh(argmax(me))}</span>.
        </p>
        <p>
          После полуночи и до пяти утра приходится{" "}
          <span className="text-her">{night(her)}%</span> сообщений {config.herName} и{" "}
          <span className="text-me">{night(me)}%</span> сообщений {config.myName}.
        </p>
      </div>

      <div className="mt-20">
        <WeekdayChart />
        <p className="mt-6">
          Больше всего мы переписываемся{" "}
          <span className="font-display text-2xl">{WEEKDAYS_ON[argmax(week)]}</span>.
        </p>
      </div>
    </Section>
  );
}
