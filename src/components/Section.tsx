import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Секция страницы: заголовок слева, рукописная заметка рядом, дальше любое содержимое. */
export function Section({
  id,
  title,
  note,
  children,
  className,
}: {
  id?: string;
  title: string;
  note?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn("mx-auto w-full max-w-5xl px-6 py-20 sm:py-28", className)}>
      <header className="mb-10 max-w-2xl sm:mb-14">
        <h2 className="font-display text-4xl leading-[1.1] text-balance sm:text-5xl">{title}</h2>
        {note && <p className="mt-3 font-hand text-2xl text-primary text-balance">{note}</p>}
      </header>
      {children}
    </section>
  );
}
