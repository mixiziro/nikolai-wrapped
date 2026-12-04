import { config } from "@/config";
import { cn } from "@/lib/utils";

/** Подпись цветов */
export function Legend({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-1 text-sm", className)}>
      <span className="inline-flex items-center gap-2">
        <span className="size-3 rounded-full bg-her" aria-hidden />
        {config.herName}
      </span>
      <span className="inline-flex items-center gap-2">
        <span className="size-3 rounded-full bg-me" aria-hidden />
        {config.myName}
      </span>
    </div>
  );
}

export const whoName = (who: "me" | "her") => (who === "her" ? config.herName : config.myName);
