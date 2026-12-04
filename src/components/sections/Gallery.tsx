import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { allPhotos } from "@/lib/photos";
import { formatDate } from "@/lib/format";
import { whoName } from "@/components/Legend";
import { Section } from "@/components/Section";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const PAGE = 18;

export function Gallery() {
  const [visible, setVisible] = useState(PAGE);
  const [index, setIndex] = useState<number | null>(null);

  const step = useCallback(
    (delta: number) =>
      setIndex((i) => (i === null ? i : (i + delta + allPhotos.length) % allPhotos.length)),
    [],
  );

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, step]);

  if (allPhotos.length === 0) return null;
  const current = index === null ? null : allPhotos[index];

  return (
    <Section id="photos" title="Наши фото" note="Кадры, которые хочется пересматривать">
      <ul className="columns-2 gap-3 sm:columns-3">
        {allPhotos.slice(0, visible).map((p, i) => (
          <li key={p.src + i} className="mb-3 break-inside-avoid">
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="group relative block w-full overflow-hidden rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
              aria-label={p.caption ?? `Открыть фото ${i + 1}`}
            >
              <img
                src={p.src}
                alt={p.caption ?? ""}
                loading="lazy"
                decoding="async"
                className="w-full transition-transform duration-500 group-hover:scale-[1.03]"
              />
              {p.caption && (
                <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent p-3 pt-8 text-left text-sm opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  {p.caption}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {visible < allPhotos.length && (
        <div className="mt-8 flex justify-center">
          <Button variant="outline" size="lg" onClick={() => setVisible((v) => v + PAGE)}>
            Показать ещё
          </Button>
        </div>
      )}

      <Dialog open={index !== null} onOpenChange={(open) => !open && setIndex(null)}>
        <DialogContent className="max-w-4xl border-0 bg-transparent p-0 shadow-none sm:max-w-4xl">
          <DialogTitle className="sr-only">Фото {index !== null ? index + 1 : ""} из {allPhotos.length}</DialogTitle>
          <DialogDescription className="sr-only">Листайте стрелками влево и вправо</DialogDescription>
          {current && (
            <figure className="flex flex-col items-center gap-3">
              <img src={current.src} alt={current.caption ?? ""} className="max-h-[78vh] w-auto max-w-full rounded-xl object-contain" />
              <figcaption className="text-center text-sm text-muted-foreground">
                {current.caption && <span className="mr-3 text-foreground">{current.caption}</span>}
                {current.date && formatDate(current.date)}
                {current.who && `, ${whoName(current.who)}`}
              </figcaption>
            </figure>
          )}
          {allPhotos.length > 1 && (
            <>
              <Button
                variant="secondary"
                size="icon"
                className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full"
                onClick={() => step(-1)}
                aria-label="Предыдущее фото"
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full"
                onClick={() => step(1)}
                aria-label="Следующее фото"
              >
                <ChevronRight />
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Section>
  );
}
