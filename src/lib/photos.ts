import { config } from "@/config";
import { asset } from "@/lib/format";
import { stats } from "@/lib/stats";
import type { Who } from "@/lib/types";

export interface Photo {
  src: string;
  caption?: string;
  date?: string;
  who?: Who;
  curated: boolean;
}

const modules = import.meta.glob("../photos/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG,WEBP}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

export const curatedPhotos: Photo[] = Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([path, src]) => {
    const name = path.split("/").pop() ?? "";
    return { src, caption: config.photoCaptions[name], curated: true };
  });

export const chatPhotos: Photo[] = stats.chatPhotos.map((p) => ({
  src: asset(p.src),
  caption: p.caption || undefined,
  date: p.date,
  who: p.who,
  curated: false,
}));

export const allPhotos: Photo[] = [...curatedPhotos, ...chatPhotos];
