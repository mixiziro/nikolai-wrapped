import { config } from "@/config";
import { stats } from "@/lib/stats";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useInView } from "@/components/InView";
import { Section } from "@/components/Section";

/** Первые сообщения чата в виде настоящей переписки. */
export function FirstMessages() {
  const [ref, inView] = useInView<HTMLDivElement>(0.2);
  const msgs = stats.firstMessages;
  if (msgs.length === 0) return null;

  return (
    <Section
      id="start"
      title="С чего всё началось"
      note={`Самое первое сообщение: ${formatDate(msgs[0].date)}`}
    >
      <div ref={ref} className="mx-auto max-w-md rounded-4xl border bg-black/25 p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-3 border-b pb-3">
          <span className="grid size-10 place-items-center rounded-full bg-her font-semibold text-background">
            {config.herName.slice(0, 1)}
          </span>
          <div className="leading-tight">
            <p className="font-medium">{config.herName}</p>
            <p className="text-xs text-muted-foreground">{formatDate(msgs[0].date)}</p>
          </div>
        </div>
        <ul className="flex flex-col gap-2">
          {msgs.map((m, i) => (
            <li key={i} className={cn("flex", m.who === "me" ? "justify-end" : "justify-start")}>
              <div
                style={{ animationDelay: `${i * 700}ms` }}
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-2 text-[15px] leading-snug text-background",
                  m.who === "me" ? "rounded-br-md bg-me" : "rounded-bl-md bg-her",
                  inView ? "bubble-in" : "opacity-0",
                )}
              >
                {m.text}
                <span className="ml-2 align-bottom text-[11px] opacity-70">{m.date.slice(11, 16)}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
