import { stats } from "@/lib/stats";
import { fmt, formatDate, formatDuration, plural } from "@/lib/format";
import { CountUp, useInView } from "@/components/InView";
import { Progress } from "@/components/ui/progress";
import { Section } from "@/components/Section";

const sum = (p: { me: number; her: number }) => p.me + p.her;

export function BigNumbers() {
  const messages = sum(stats.messages);
  const words = sum(stats.words);
  const voiceSec = sum(stats.media.voiceSeconds);

  const items = [
    { value: messages, label: "сообщений в нашем чате", note: `≈ ${fmt(words / 500)} страниц текста` },
    { value: words, label: plural(words, ["слово", "слова", "слов"]) + " написано", note: "" },
    { value: sum(stats.media.photos), label: "фотографий", note: "" },
    { value: sum(stats.media.stickers), label: "стикеров", note: "" },
    {
      value: sum(stats.media.voice),
      label: "голосовых",
      note: voiceSec > 0 ? `${formatDuration(voiceSec)} звука` : "",
    },
    {
      value: stats.calls.count,
      label: "звонков",
      note: stats.calls.seconds > 0 ? `${formatDuration(stats.calls.seconds)} у телефона` : "",
    },
    { value: sum(stats.media.videoMessages), label: "кружочков", note: "" },
    { value: stats.streak.days, label: "дней подряд мы переписывались", note: `${formatDate(stats.streak.start)} — ${formatDate(stats.streak.end)}` },
  ].filter((i) => i.value > 0);

  const activePct = Math.round((stats.chat.activeDays / Math.max(1, stats.chat.spanDays)) * 100);
  const [ref, inView] = useInView<HTMLDivElement>(0.4);

  return (
    <Section id="numbers" title="Наш чат в цифрах" note="Всё это мы написали друг другу">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col border-t pt-4">
            <dt className="order-2 mt-2 text-sm text-muted-foreground">{item.label}</dt>
            <dd className="order-1 font-display text-4xl leading-none sm:text-5xl">
              <CountUp to={item.value} />
            </dd>
            {item.note && <p className="order-3 mt-1 text-xs text-muted-foreground">{item.note}</p>}
          </div>
        ))}
      </dl>

      <div ref={ref} className="mt-16 max-w-xl">
        <p className="mb-3 text-lg">
          Мы переписывались в <span className="font-display text-2xl text-primary">{activePct}%</span> всех дней
        </p>
        <Progress value={inView ? activePct : 0} aria-label="Доля дней с перепиской" />
        <p className="mt-2 text-sm text-muted-foreground">
          {fmt(stats.chat.activeDays)} из {fmt(stats.chat.spanDays)} {plural(stats.chat.spanDays, ["дня", "дней", "дней"])}
        </p>
      </div>
    </Section>
  );
}
