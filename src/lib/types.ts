export type Who = "me" | "her";
export interface Pair {
  me: number;
  her: number;
}
export interface PerWho<T> {
  me: T;
  her: T;
}

export interface StickerStat {
  id: string;
  kind: "image" | "video" | "lottie" | "emoji";
  src: string;
  emoji: string;
  me: number;
  her: number;
  total: number;
}

export interface Stats {
  generatedAt: string;
  chat: {
    name: string;
    first: string;
    last: string;
    spanDays: number;
    activeDays: number;
  };
  senders: PerWho<string>;
  messages: Pair;
  words: Pair;
  avgWords: Pair;
  media: {
    photos: Pair;
    voice: Pair;
    voiceSeconds: Pair;
    videoMessages: Pair;
    stickers: Pair;
    gifs: Pair;
    videos: Pair;
    files: Pair;
    links: Pair;
  };
  calls: { count: number; seconds: number; longestSeconds: number; longestDate: string };
  firstMessages: { who: Who; date: string; text: string }[];
  byMonth: { month: string; me: number; her: number }[];
  daily: Record<string, number>;
  byHour: PerWho<number[]>;
  byWeekday: PerWho<number[]>;
  busiest: { date: string; count: number }[];
  streak: { days: number; start: string; end: string };
  silence: { hours: number; from: string; to: string; brokeBy: Who };
  starters: Pair;
  medianReplyMinutes: Pair;
  phrases: { key: string; label: string; me: number; her: number }[];
  topWords: PerWho<{ word: string; count: number }[]>;
  topEmojis: PerWho<{ emoji: string; count: number }[]>;
  topStickers: StickerStat[];
  chatPhotos: { src: string; date: string; who: Who; caption: string }[];
  bestMoments: { who: Who; date: string; text: string; reactions: number; emojis: string[] }[];
  longestMessage: { who: Who; date: string; words: number; excerpt: string } | null;
}
