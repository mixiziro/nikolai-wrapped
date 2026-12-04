import { useEffect, useRef } from "react";
import type { AnimationItem } from "lottie-web";
import { asset } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { StickerStat } from "@/lib/types";

function Lottie({ src, className }: { src: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let anim: AnimationItem | undefined;
    let cancelled = false;
    (async () => {
      const lottie = (await import("lottie-web")).default;
      if (cancelled || !ref.current) return;
      anim = lottie.loadAnimation({
        container: ref.current,
        renderer: "svg",
        loop: true,
        autoplay: true,
        path: asset(src),
      });
    })();
    return () => {
      cancelled = true;
      anim?.destroy();
    };
  }, [src]);

  return <div ref={ref} className={className} />;
}

/** Показывает стикер любого типа: картинку, видео, анимацию .tgs или просто эмодзи. */
export function StickerView({
  sticker,
  className,
}: {
  sticker: Pick<StickerStat, "kind" | "src" | "emoji">;
  className?: string;
}) {
  if (sticker.kind === "video") {
    return <video src={asset(sticker.src)} autoPlay loop muted playsInline className={cn("object-contain", className)} />;
  }
  if (sticker.kind === "lottie") {
    return <Lottie src={sticker.src} className={className} />;
  }
  if (sticker.kind === "image") {
    return <img src={asset(sticker.src)} alt={sticker.emoji} loading="lazy" className={cn("object-contain", className)} />;
  }
  return (
    <span className={cn("flex items-center justify-center text-6xl", className)} role="img" aria-label="стикер">
      {sticker.emoji}
    </span>
  );
}
