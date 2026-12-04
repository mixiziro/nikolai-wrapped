import { stats } from "@/lib/stats";
import { fmt, formatDate, formatDateTime, formatDuration, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import { whoName } from "@/components/Legend";
import { Section } from "@/components/Section";
import { Card, CardContent } from "@/components/ui/card";

function silenceText(hours: number): string {
  if (hours >= 48) {
    const d = Math.round(hours / 24);
    return `${d} ${plural(d, ["день", "дня", "дней"])}`;
  }
  return formatDuration(hours * 3600);
}

export function Records() {
  const facts: { big: string; text: string }[] = [];

  if (stats.silence.hours > 0) {
    facts.push({
      big: silenceText(stats.silence.hours),
      text: `самое долгое молчание: с ${formatDateTime(stats.silence.from)} до ${formatDateTime(stats.silence.to)}. Тишину разорвало сообщение от ${whoName(stats.silence.brokeBy)}.`,
    });
  }
  if (stats.busiest[0]) {
    facts.push({
      big: fmt(stats.busiest[0].count),
      text: `${plural(stats.busiest[0].count, ["сообщение", "сообщения", "сообщений"])} за один день, ${formatDate(stats.busiest[0].date)}.`,
    });
  }
  if (stats.calls.longestSeconds > 0) {
    facts.push({
      big: formatDuration(stats.calls.longestSeconds),
      text: `самый длинный звонок, ${formatDate(stats.calls.longestDate)}.`,
    });
  }
  if (stats.longestMessage) {
    facts.push({
      big: `${fmt(stats.longestMessage.words)} ${plural(stats.longestMessage.words, ["слово", "слова", "слов"])}`,
      text: `в самом длинном сообщении. Автор: ${whoName(stats.longestMessage.who)}, ${formatDate(stats.longestMessage.date)}.`,
    });
  }

  const moments = stats.bestMoments;
  if (facts.length === 0 && moments.length === 0) return null;

  return (
    <Section id="records" title="Рекорды и любимые моменты" note="То, что запомнилось">
      {facts.length > 0 && (
        <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {facts.map((f) => (
            <li key={f.text} className="border-t pt-4">
              <p className="font-display text-4xl leading-none text-primary">{f.big}</p>
              <p className="mt-3 text-muted-foreground">{f.text}</p>
            </li>
          ))}
        </ul>
      )}

      {moments.length > 0 && (
        <div className="mt-16">
          <h3 className="mb-6 font-display text-2xl">Сообщения, которым поставили реакции</h3>
          <ul className="grid gap-4 sm:grid-cols-2">
            {moments.map((m, i) => (
              <li key={i}>
                <Card className={cn("h-full border-l-4", m.who === "her" ? "border-l-her" : "border-l-me")}>
                  <CardContent className="flex h-full flex-col justify-between gap-4">
                    <p className="text-lg leading-snug text-balance">«{m.text}»</p>
                    <p className="text-sm text-muted-foreground">
                      {whoName(m.who)}, {formatDate(m.date)}
                      {m.emojis.length > 0 && <span className="ml-2 text-base">{m.emojis.join(" ")}</span>}
                    </p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
