#!/usr/bin/env node
/**
 * Делает выдуманный экспорт Telegram в папке demo-export/, чтобы посмотреть сайт до того,
 * как подключишь настоящий чат: npm run demo
 * Все сообщения случайные, никаких личных данных тут нет.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "demo-export");
fs.rmSync(DIR, { recursive: true, force: true });
fs.mkdirSync(path.join(DIR, "stickers"), { recursive: true });
fs.mkdirSync(path.join(DIR, "photos"), { recursive: true });

let seed = 20241214;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const pick = (a) => a[Math.floor(rnd() * a.length)];
const pad = (n) => String(n).padStart(2, "0");

const HER = { name: "Катя", id: "user111" };
const ME = { name: "Саша", id: "user222" };

/* ——— файлы: стикеры и фото рисуем как SVG ——— */
const STICKERS = [
  { emoji: "🥰", bg: "#f2698a" },
  { emoji: "😂", bg: "#f3c677" },
  { emoji: "😴", bg: "#6c63d9" },
  { emoji: "🫶", bg: "#e879a8" },
  { emoji: "🐱", bg: "#3aa0d6" },
  { emoji: "🍕", bg: "#e8884a" },
  { emoji: "☕", bg: "#a8744f" },
  { emoji: "🙈", bg: "#5cb98a" },
];
STICKERS.forEach((s, i) => {
  fs.writeFileSync(
    path.join(DIR, "stickers", `st${i}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><circle cx="100" cy="100" r="92" fill="${s.bg}"/><text x="100" y="138" font-size="110" text-anchor="middle">${s.emoji}</text></svg>`,
  );
});
const PALETTES = [["#f2698a", "#6c63d9"], ["#3aa0d6", "#f3c677"], ["#5cb98a", "#3a2e8a"], ["#e8884a", "#f2698a"], ["#6c63d9", "#3aa0d6"]];
for (let i = 0; i < 24; i++) {
  const [a, b] = PALETTES[i % PALETTES.length];
  const tall = i % 3 === 0;
  const w = 600;
  const h = tall ? 800 : 450;
  fs.writeFileSync(
    path.join(DIR, "photos", `photo_${i + 1}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/><text x="${w / 2}" y="${h / 2 + 30}" font-size="90" text-anchor="middle" fill="#fff" fill-opacity=".85" font-family="sans-serif">${i + 1}</text></svg>`,
  );
}

/* ——— тексты ——— */
const FIRST = [
  ["her", "Привет! Это ты вчера был на концерте?"],
  ["me", "Привет) Да, я. А ты откуда знаешь?"],
  ["her", "Ты стоял прямо передо мной и подпевал"],
  ["me", "Ааа, значит это ты меня толкнула на припеве 😄"],
  ["her", "Не толкала! Это была случайность"],
  ["me", "Хорошо, прощаю. Но кофе с тебя"],
];
const PHRASES_HER = ["Доброе утро!", "хахаха", "Ты где?", "Скучаю по тебе", "Что будем делать вечером?", "Купи хлеб, пожалуйста", "Смотри, какой котик", "Ну ты даёшь 😂", "Люблю тебя", "Я уже дома", "Спасибо, ты лучший", "Давай посмотрим фильм", "Ты не поверишь, что сегодня было", "Хочу пиццу", "Не хочу вставать"];
const PHRASES_ME = ["Привет, солнце", "Уже иду", "Скучаю", "Окей, договорились", "хаха, это прекрасно", "Спокойной ночи ❤️", "Ты чудо", "Заказать пиццу?", "Через 10 минут буду", "Как прошёл день?", "Люблю тебя", "Смотри что нашёл", "Давай в выходные куда-нибудь", "Ну это уже слишком 😂", "Доброе утро, соня"];
const LONG = "Я тут подумал, что за этот год случилось столько всего хорошего, и почти всё это связано с тобой. Я хочу, чтобы мы чаще выбирались куда-нибудь вместе, просто гулять без плана, пить кофе и смеяться над всякой ерундой, потому что именно из этого и состоит самое важное.";

/* ——— генерация сообщений ——— */
const messages = [];
let id = 1;
const add = (who, date, extra) =>
  messages.push({
    id: id++,
    type: "message",
    date: `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`,
    from: who === "her" ? HER.name : ME.name,
    from_id: who === "her" ? HER.id : ME.id,
    text: "",
    text_entities: [],
    ...extra,
  });
const textMsg = (who, date, text, extra = {}) => add(who, date, { text, text_entities: [{ type: "plain", text }], ...extra });

const start = Date.UTC(2024, 1, 14, 21, 3);
const end = Date.UTC(2026, 10, 30, 23, 0);

FIRST.forEach(([who, text], i) => textMsg(who, new Date(start + i * 95_000), text));

let photoCursor = 0;
let stickerCursor = 0;
const stickerWeights = [9, 7, 5, 4, 3, 2, 2, 1];
const weightedSticker = () => {
  let r = rnd() * stickerWeights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < stickerWeights.length; i++) {
    r -= stickerWeights[i];
    if (r <= 0) return i;
  }
  return 0;
};

for (let day = start + 86_400_000; day < end; day += 86_400_000) {
  const date = new Date(day);
  const wd = (date.getUTCDay() + 6) % 7;
  const growth = 0.55 + Math.min(1, (day - start) / (400 * 86_400_000)) * 0.5;
  if (rnd() < 0.05) continue;
  const n = Math.floor((10 + rnd() * 70 * (wd >= 5 ? 1.5 : 1) * growth) * (rnd() < 0.08 ? 3 : 1));

  const slots = [8 + rnd() * 2, 13 + rnd() * 3, 20 + rnd() * 3.5].slice(0, rnd() < 0.3 ? 2 : 3);
  const perSlot = Math.max(2, Math.floor(n / slots.length));
  for (const hour of slots) {
    let t = day + hour * 3_600_000;
    let who = rnd() < 0.5 ? "her" : "me";
    for (let k = 0; k < perSlot; k++) {
      t += (rnd() < 0.15 ? 120 + rnd() * 900 : 10 + rnd() * 80) * 1000;
      who = rnd() < 0.78 ? (who === "her" ? "me" : "her") : who;
      const d = new Date(t);
      const r = rnd();
      if (r < 0.16) {
        const s = weightedSticker();
        add(who, d, { media_type: "sticker", sticker_emoji: STICKERS[s].emoji, file: `stickers/st${s}.svg`, thumbnail: `stickers/st${s}.svg` });
        stickerCursor++;
      } else if (r < 0.2) {
        add(who, d, { photo: `photos/photo_${(photoCursor++ % 24) + 1}.svg`, width: 600, height: 450, ...(rnd() < 0.3 ? { reactions: [{ type: "emoji", emoji: "❤", count: 1 + Math.floor(rnd() * 2) }] } : {}) });
      } else if (r < 0.225) {
        add(who, d, { media_type: "voice_message", duration_seconds: Math.floor(5 + rnd() * 90), file: "voice.ogg" });
      } else {
        const text = who === "her" ? pick(PHRASES_HER) : pick(PHRASES_ME);
        const extra = rnd() < 0.02 ? { reactions: [{ type: "emoji", emoji: pick(["❤", "😂", "🔥"]), count: 1 + Math.floor(rnd() * 2) }] } : {};
        textMsg(who, d, text + (rnd() < 0.1 ? " " + pick(["😂", "❤️", "🥰", "😅"]) : ""), extra);
      }
    }
  }

  // редкие звонки
  if (rnd() < 0.05) {
    messages.push({
      id: id++, type: "service", action: "phone_call",
      date: `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}T22:30:00`,
      actor: HER.name, actor_id: HER.id, duration_seconds: Math.floor(60 + rnd() * 3000), discard_reason: "hangup",
    });
  }
}

const longDay = new Date(Date.UTC(2025, 5, 7, 23, 40));
textMsg("me", longDay, LONG, { reactions: [{ type: "emoji", emoji: "❤", count: 2 }] });
textMsg("her", new Date(longDay.getTime() + 60_000), "Это самое красивое, что мне писали. Я плачу 🥹", { reactions: [{ type: "emoji", emoji: "❤", count: 2 }] });
messages.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));

fs.writeFileSync(path.join(DIR, "result.json"), JSON.stringify({ name: HER.name, type: "personal_chat", id: 1, messages }));
console.log(`Демо-экспорт готов: ${messages.length} сообщений → demo-export/`);
