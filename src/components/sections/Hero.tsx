import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { config } from "@/config";
import { stats } from "@/lib/stats";
import { plural } from "@/lib/format";
import { CountUp } from "@/components/InView";

const pad = (n: number) => String(n).padStart(2, "0");

export function Hero() {
  const start = useMemo(() => {
    const d = new Date(`${config.startDate}T00:00:00`);
    return Number.isNaN(d.getTime()) ? new Date(`${stats.chat.first}T00:00:00`) : d;
  }, []);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const diff = Math.max(0, now - start.getTime());
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor(diff / 3_600_000) % 24;
  const minutes = Math.floor(diff / 60_000) % 60;
  const seconds = Math.floor(diff / 1000) % 60;

  return (
    <section className="mx-auto flex min-h-svh w-full max-w-3xl flex-col justify-center px-6 py-24">
      <p className="font-hand text-3xl text-primary">{config.herName}, мы вместе уже</p>
      <p className="font-display text-[clamp(6rem,30vw,15rem)] leading-[0.9]">
        <CountUp to={days} duration={2200} />
      </p>
      <p className="mt-3 text-xl sm:text-2xl">
        {plural(days, ["день", "дня", "дней"])}
        <span className="ml-3 text-muted-foreground tabular-nums">
          и ещё {pad(hours)}:{pad(minutes)}:{pad(seconds)}
        </span>
      </p>
      <p className="mt-10 max-w-md text-muted-foreground text-balance">
        Пока ты ждёшь подарок, я посчитал всё, что мы написали друг другу. Листай вниз.
      </p>
      <ChevronDown className="nudge mt-10 size-6 text-primary" aria-hidden />
    </section>
  );
}
