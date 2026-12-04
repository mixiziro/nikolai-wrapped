import raw from "@/data/stats.json";
import type { Stats } from "./types";

export const stats = raw as unknown as Stats;
