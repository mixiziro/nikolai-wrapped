#!/usr/bin/env node
/**
 * Читает экспорт чата из Telegram Desktop (result.json) и готовит данные для сайта:
 *   src/data/stats.json     — вся статистика
 *   public/stickers/*       — самые частые стикеры
 *   public/chat-photos/*    — подборка фото из чата
 *
 * Запуск:  npm run analyze -- --input "C:/путь/к/ChatExport_2026-12-01"
 * Никаких пакетов не нужно, только Node.js.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { imageSize } from "image-size";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const HELP = `
Использование:
  npm run analyze -- --input <папка экспорта или result.json> [параметры]

Параметры:
  --her "Имя"       как она подписана в Telegram (если скрипт не угадал сам)
  --me  "Имя"       как подписан ты
  --chat "Имя"      какой чат взять, если в экспорте их несколько
  --stickers 12     сколько топ-стикеров показать (по умолчанию 12)
  --photos 40       сколько фото из чата показать (по умолчанию 40)
  --first 6         сколько первых сообщений показать (0 — не показывать)
  --moments 5       сколько сообщений с реакциями показать (0 — не показывать)
  --gap 6           пауза в часах, после которой начинается новый разговор
  --ignore "regex"  дополнительно пропускать сообщения, текст которых подходит под выражение
                    (можно указать несколько раз)
  --keep-bots       не пропускать сообщения ботов (по умолчанию они пропускаются)
`;

const { values: args } = parseArgs({
  options: {
    input: { type: "string", short: "i" },
    her: { type: "string" },
    me: { type: "string" },
    chat: { type: "string" },
    stickers: { type: "string", default: "12" },
    photos: { type: "string", default: "40" },
    first: { type: "string", default: "6" },
    moments: { type: "string", default: "5" },
    gap: { type: "string", default: "6" },
    ignore: { type: "string", multiple: true },
    "keep-bots": { type: "boolean", default: false },
    help: { type: "boolean", short: "h" },
  },
});

function fail(msg) {
  console.error(`\nОшибка: ${msg}\n`);
  process.exit(1);
}

if (args.help || !args.input) {
  console.log(HELP);
  process.exit(args.help ? 0 : 1);
}

const N_STICKERS = Math.max(0, Number(args.stickers));
const N_PHOTOS = Math.max(0, Number(args.photos));
const N_FIRST = Math.max(0, Number(args.first));
const N_MOMENTS = Math.max(0, Number(args.moments));
const GAP_MS = Math.max(0.1, Number(args.gap)) * 3_600_000;

/* ——— отслеживаемые фразы: правь под свои привычки ——— */
const TRACKED = [
  { key: "morning", label: "Доброе утро", re: /(добр\S*\s+утр|добр\S*\s+ран|good\s*morning)/iu },
  { key: "night", label: "Спокойной ночи", re: /(споко\S*\s+ноч|добр\S*\s+ноч|сладких\s*снов|на\s*добраніч|добраніч|сладких\s+снов|солодких\s+снів|good\s*night)/iu },
  { key: "love", label: "Люблю", re: /(люблю|кохаю|love\s*you)/iu },
  { key: "miss", label: "Скучаю", re: /(скучаю|скучал[аи]?|сумую|сумував|miss\s*you)/iu },
  { key: "laugh", label: "Смех", re: /((?:ха){2,}|(?:ах){2,}|хех|\bлол\b|\blol\b|ржу|😂|🤣)/iu },
  { key: "thanks", label: "Спасибо", re: /(пасиба|спасибо|дякую|благодарю|thanks)/iu },
];

/* ——— слова, которые не считаем «любимыми» ——— */
const STOP = new Set(
  `что как это так или вот там тут где уже еще ещё тоже только просто очень для при про без над под чтобы будет был была было были быть есть можно надо буду будешь его её них они она оно мне тебе меня тебя нас вас все всё всех мой моя моё твой твоя свой наш ваш этот эта эти того чего когда потом если который которая даже мы вы ты ему ней нам вам них тем том тот такой такая такие какой какая какие почему зачем нет нету да ага ну ладно может могу хочу хотя тогда сейчас сегодня потому пока ничего никто ничто себя себе мной тобой нами вами ними
що як так або але чи ще вже теж тільки дуже для при про без над під щоб буде був була було були бути треба можна його її їх вони вона воно він мені тобі мене тебе нас вас ми ви ти все всі цей ця це ці коли потім якщо де там тут ось ну може можу хочу тоді зараз сьогодні тому поки нічого ніхто себе мною тобою нами вами ними
the and you that for are with this have not but was just can what
`.split(/\s+/),
);

/* ——— чтение экспорта ——— */
const inputAbs = path.resolve(args.input);
let jsonPath;
let baseDir;
try {
  if (fs.statSync(inputAbs).isDirectory()) {
    jsonPath = path.join(inputAbs, "result.json");
    baseDir = inputAbs;
  } else {
    jsonPath = inputAbs;
    baseDir = path.dirname(inputAbs);
  }
} catch {
  fail(`не нашёл "${args.input}". Укажи папку экспорта (где лежит result.json).`);
}
if (!fs.existsSync(jsonPath)) fail(`в "${baseDir}" нет result.json. Экспортируй чат в формате JSON.`);

console.log("Читаю экспорт…");
const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));

let chat = data;
if (data.chats?.list) {
  const list = data.chats.list;
  if (args.chat) {
    chat = list.find((c) => c.name === args.chat);
    if (!chat) fail(`чат "${args.chat}" не найден в экспорте.`);
  } else {
    const personal = list.filter((c) => c.type === "personal_chat" && Array.isArray(c.messages));
    if (personal.length === 1) chat = personal[0];
    else {
      fail(
        `в экспорте несколько чатов. Выбери нужный через --chat "Имя". Личные чаты:\n  ` +
          personal.map((c) => `${c.name} (${c.messages.length} сообщ.)`).join("\n  "),
      );
    }
  }
}
if (!Array.isArray(chat.messages)) fail("в файле нет списка messages. Это точно экспорт одного чата?");

/* ——— вспомогательное ——— */
function isLikelyScreenshotByRatio(p) {
  if (!p.width || !p.height) return false;
  const wh = p.width / p.height;

  // Типичные экраны смартфонов (9:19.5 ≈ 2.16, 9:20 = 2.22, 9:21 = 2.33) или ультравайды
  return Math.floor(wh * 100) === 45 || Math.floor(wh * 100) === 222;
}

function parseDate(s) {
  if (typeof s !== "string" || s.length < 19) return null;
  const y = +s.slice(0, 4);
  const mo = +s.slice(5, 7);
  const d = +s.slice(8, 10);
  const ts = Date.UTC(y, mo - 1, d, +s.slice(11, 13), +s.slice(14, 16), +s.slice(17, 19));
  if (Number.isNaN(ts)) return null;
  return {
    ts,
    iso: s.slice(0, 19),
    day: s.slice(0, 10),
    month: s.slice(0, 7),
    hour: +s.slice(11, 13),
    wd: (new Date(Date.UTC(y, mo - 1, d)).getUTCDay() + 6) % 7,
  };
}

function flatText(t) {
  if (typeof t === "string") return t;
  if (Array.isArray(t)) return t.map((p) => (typeof p === "string" ? p : (p?.text ?? ""))).join("");
  return "";
}

const dayNumber = (day) => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / 86_400_000;
const pair = () => ({ me: 0, her: 0 });
const median = (arr) => {
  if (arr.length === 0) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const reactionCount = (m) => (m.reactions ?? []).reduce((s, r) => s + (r.count ?? 0), 0);
/**
 * Сообщения ботов не считаем: это не слова и не действия самих людей.
 * Пропускаются:
 *  1) всё, что отправлено через бота (поле via_bot);
 *  2) РП-команды вроде «😘 | Имя поцеловал Имя» (бот Ирис и похожие): эмодзи, затем « | »,
 *     и в тексте есть ссылка на профиль t.me или @упоминание;
 *  3) всё, что подходит под --ignore "регулярное выражение".
 */
const CUSTOM_IGNORE = (args.ignore ?? []).map((r) => {
  try {
    return new RegExp(r, "iu");
  } catch {
    return fail(`--ignore: "${r}" не похоже на регулярное выражение.`);
  }
});
const RP_LINE = /^\s*(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})[\uFE0F\u200D\p{Extended_Pictographic}]*\s*\|\s/u;
function isBotMessage(m) {
  if (!args["keep-bots"]) {
    if (m.via_bot) return true;
    const text = flatText(m.text).trim();
    if (RP_LINE.test(text)) {
      const ents = m.text_entities ?? (Array.isArray(m.text) ? m.text : []);
      const linked = ents.some(
        (x) => (x.type === "text_link" && /t\.me\//i.test(x.href ?? "")) || x.type === "mention" || x.type === "mention_name",
      );
      if (linked) return true;
    }
  }
  if (CUSTOM_IGNORE.length) {
    const text = flatText(m.text);
    if (CUSTOM_IGNORE.some((re) => re.test(text))) return true;
  }
  return false;
}
let ignoredBots = 0;

const fileExists = (rel) => typeof rel === "string" && fs.existsSync(path.resolve(baseDir, rel)) && fs.statSync(path.resolve(baseDir, rel)).isFile();

/* ——— кто есть кто ——— */
const senders = new Map(); // key -> { name, count }
for (const m of chat.messages) {
  if (m.type !== "message" || !m.from || isBotMessage(m)) continue;
  const key = m.from_id ?? m.from;
  const e = senders.get(key) ?? { name: m.from, count: 0 };
  e.count++;
  e.name = m.from;
  senders.set(key, e);
}
const top = [...senders.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 2);
if (top.length < 2) fail("в чате меньше двух участников с сообщениями.");

const norm = (s) => String(s).trim().toLowerCase();
const byName = (name) => top.find(([, v]) => norm(v.name) === norm(name))?.[0];

let herKey;
let meKey;
if (args.her) {
  herKey = byName(args.her);
  if (!herKey) fail(`не нашёл участника "${args.her}". Есть: ${top.map(([, v]) => v.name).join(", ")}`);
  meKey = top.find(([k]) => k !== herKey)[0];
} else if (args.me) {
  meKey = byName(args.me);
  if (!meKey) fail(`не нашёл участника "${args.me}". Есть: ${top.map(([, v]) => v.name).join(", ")}`);
  herKey = top.find(([k]) => k !== meKey)[0];
} else if (chat.name && byName(chat.name)) {
  herKey = byName(chat.name); // в личном чате название = имя собеседника
  meKey = top.find(([k]) => k !== herKey)[0];
} else {
  fail(`не смог понять, кто из вас кто. Укажи --her "Имя". Участники: ${top.map(([, v]) => v.name).join(", ")}`);
}
const herName = senders.get(herKey).name;
const meName = senders.get(meKey).name;
const whoOf = (m) => {
  const key = m.from_id ?? m.from;
  return key === herKey ? "her" : key === meKey ? "me" : null;
};

/* ——— собираем сообщения ——— */
const msgs = [];
for (const m of chat.messages) {
  if (m.type !== "message") continue;
  if (isBotMessage(m)) {
    ignoredBots++;
    continue;
  }
  const who = whoOf(m);
  const d = parseDate(m.date);
  if (!who || !d) continue;
  msgs.push({ m, who, ...d });
}
msgs.sort((a, b) => a.ts - b.ts || (a.m.id ?? 0) - (b.m.id ?? 0));
if (msgs.length === 0) fail("не нашёл ни одного сообщения.");

/* ——— подсчёты ——— */
const out = {
  generatedAt: new Date().toISOString(),
  chat: { name: chat.name ?? "", first: msgs[0].day, last: msgs[msgs.length - 1].day, spanDays: 0, activeDays: 0 },
  senders: { me: meName, her: herName },
  messages: pair(),
  words: pair(),
  avgWords: pair(),
  media: {
    photos: pair(), voice: pair(), voiceSeconds: pair(), videoMessages: pair(),
    stickers: pair(), gifs: pair(), videos: pair(), files: pair(), links: pair(),
  },
  calls: { count: 0, seconds: 0, longestSeconds: 0, longestDate: "" },
  firstMessages: [],
  byMonth: [],
  daily: {},
  byHour: { me: Array(24).fill(0), her: Array(24).fill(0) },
  byWeekday: { me: Array(7).fill(0), her: Array(7).fill(0) },
  busiest: [],
  streak: { days: 0, start: "", end: "" },
  silence: { hours: 0, from: "", to: "", brokeBy: "me" },
  starters: pair(),
  medianReplyMinutes: pair(),
  phrases: [],
  topWords: { me: [], her: [] },
  topEmojis: { me: [], her: [] },
  topStickers: [],
  chatPhotos: [],
  bestMoments: [],
  longestMessage: null,
};

const textMsgCount = pair();
const wordMaps = { me: new Map(), her: new Map() };
const emojiMaps = { me: new Map(), her: new Map() };
const phraseCounts = TRACKED.map(() => pair());
const monthMap = new Map();
const replies = { me: [], her: [] };
const stickerEvents = [];
const photoCandidates = [];
const moments = [];
let longest = null;
let maxGap = 0;

const EMOJI_RE = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*/gu;
const NOT_EMOJI = new Set([0xa9, 0xae, 0x203c, 0x2049, 0x2122, 0x2139]);

let prev = null;
for (const e of msgs) {
  const { m, who } = e;
  out.messages[who]++;
  out.daily[e.day] = (out.daily[e.day] ?? 0) + 1;
  out.byHour[who][e.hour]++;
  out.byWeekday[who][e.wd]++;
  const mo = monthMap.get(e.month) ?? pair();
  mo[who]++;
  monthMap.set(e.month, mo);

  if (prev) {
    const gap = e.ts - prev.ts;
    if (gap > maxGap) {
      maxGap = gap;
      out.silence = { hours: Math.round((gap / 3_600_000) * 10) / 10, from: prev.iso, to: e.iso, brokeBy: who };
    }
    if (prev.who !== who && gap < GAP_MS) replies[who].push(gap / 60_000);
  }
  if (!prev || e.ts - prev.ts >= GAP_MS) out.starters[who]++;
  prev = e;

  // медиа
  const mt = m.media_type;
  if (m.photo) out.media.photos[who]++;
  else if (mt === "sticker") out.media.stickers[who]++;
  else if (mt === "voice_message") {
    out.media.voice[who]++;
    out.media.voiceSeconds[who] += m.duration_seconds ?? 0;
  } else if (mt === "video_message") out.media.videoMessages[who]++;
  else if (mt === "animation") out.media.gifs[who]++;
  else if (mt === "video_file") out.media.videos[who]++;
  else if (m.file) out.media.files[who]++;

  if (mt === "sticker") stickerEvents.push({ who, m });

  const text = flatText(m.text).trim();
  const entities = m.text_entities ?? [];
  if (entities.some((x) => x.type === "link" || x.type === "text_link")) out.media.links[who]++;

  if (m.photo && fileExists(m.photo)) {
    const buf = fs.readFileSync(path.resolve(baseDir, m.photo));
    const { width, height } = imageSize(buf);
    photoCandidates.push({ who, iso: e.iso, rel: m.photo, width, height, caption: cut(text, 120), score: reactionCount(m) });
  }

  // текст (пересланное не считаем: это не их слова)
  if (!text || m.forwarded_from || mt === "sticker") continue;

  textMsgCount[who]++;
  const words = text.toLowerCase().replace(/https?:\/\/\S+/g, " ").match(/\p{L}[\p{L}'’-]*/gu) ?? [];
  out.words[who] += words.length;
  for (const w of words) {
    if (w.length < 3 || STOP.has(w) || /^(.)\1+$/u.test(w)) continue;
    wordMaps[who].set(w, (wordMaps[who].get(w) ?? 0) + 1);
  }
  for (const raw of text.match(EMOJI_RE) ?? []) {
    if (NOT_EMOJI.has(raw.codePointAt(0))) continue;
    const key = raw.replace(/\uFE0F/g, "");
    const cur = emojiMaps[who].get(key) ?? { display: raw, count: 0 };
    if (raw.includes("\uFE0F")) cur.display = raw;
    cur.count++;
    emojiMaps[who].set(key, cur);
  }
  TRACKED.forEach((t, i) => {
    if (t.re.test(text)) phraseCounts[i][who]++;
  });

  if (!longest || words.length > longest.words) longest = { who, date: e.day, words: words.length, text };

  if (out.firstMessages.length < N_FIRST) out.firstMessages.push({ who, date: e.iso, text: cut(text, 160) });

  const rc = reactionCount(m);
  if (rc > 0 && N_MOMENTS > 0 && text.length >= 80 && text.length <= 220) {
    moments.push({
      who,
      date: e.day,
      text: cut(text, 200),
      reactions: rc,
      emojis: [...new Set((m.reactions ?? []).map((r) => r.emoji).filter(Boolean))].slice(0, 3),
    });
  }
}

// звонки
for (const m of chat.messages) {
  if (m.type === "service" && m.action === "phone_call" && (m.duration_seconds ?? 0) > 0) {
    out.calls.count++;
    out.calls.seconds += m.duration_seconds;
    if (m.duration_seconds > out.calls.longestSeconds) {
      out.calls.longestSeconds = m.duration_seconds;
      out.calls.longestDate = String(m.date).slice(0, 10);
    }
  }
}

// средние и медианы
for (const who of ["me", "her"]) {
  out.avgWords[who] = textMsgCount[who] ? Math.round((out.words[who] / textMsgCount[who]) * 10) / 10 : 0;
  out.medianReplyMinutes[who] = Math.round(median(replies[who]) * 10) / 10;
}

// дни: активные, серия, рекорды
const dayKeys = Object.keys(out.daily).sort();
out.chat.activeDays = dayKeys.length;
out.chat.spanDays = Math.round(dayNumber(out.chat.last) - dayNumber(out.chat.first)) + 1;
out.busiest = Object.entries(out.daily)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5)
  .map(([date, count]) => ({ date, count }));
{
  let best = { days: 0, start: "", end: "" };
  let runStart = dayKeys[0];
  let runLen = 1;
  for (let i = 1; i <= dayKeys.length; i++) {
    if (i < dayKeys.length && dayNumber(dayKeys[i]) - dayNumber(dayKeys[i - 1]) === 1) {
      runLen++;
    } else {
      if (runLen > best.days) best = { days: runLen, start: runStart, end: dayKeys[i - 1] };
      runStart = dayKeys[i];
      runLen = 1;
    }
  }
  out.streak = best;
}

// месяцы без пропусков
{
  let [y, mth] = out.chat.first.slice(0, 7).split("-").map(Number);
  const [ey, em] = out.chat.last.slice(0, 7).split("-").map(Number);
  while (y < ey || (y === ey && mth <= em)) {
    const key = `${y}-${String(mth).padStart(2, "0")}`;
    const v = monthMap.get(key) ?? pair();
    out.byMonth.push({ month: key, me: v.me, her: v.her });
    if (++mth > 12) {
      mth = 1;
      y++;
    }
  }
}

out.phrases = TRACKED.map((t, i) => ({ key: t.key, label: t.label, me: phraseCounts[i].me, her: phraseCounts[i].her }));
for (const who of ["me", "her"]) {
  out.topWords[who] = [...wordMaps[who].entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14)
    .map(([word, count]) => ({ word, count }));
  out.topEmojis[who] = [...emojiMaps[who].values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
    .map((e) => ({ emoji: e.display, count: e.count }));
}
if (longest) {
  out.longestMessage = { who: longest.who, date: longest.date, words: longest.words, excerpt: cut(longest.text, 200) };
}
out.bestMoments = moments.sort((a, b) => b.reactions - a.reactions || a.text.length - b.text.length).slice(0, N_MOMENTS);

/* ——— файлы: сначала чистим то, что создавали раньше ——— */
const STICKER_DIR = path.join(ROOT, "public", "stickers");
const PHOTO_DIR = path.join(ROOT, "public", "chat-photos");
fs.rmSync(STICKER_DIR, { recursive: true, force: true });
fs.rmSync(PHOTO_DIR, { recursive: true, force: true });

/* ——— стикеры ——— */
const hashCache = new Map();
function idForFile(rel) {
  if (!hashCache.has(rel)) {
    hashCache.set(
      rel,
      fileExists(rel)
        ? crypto.createHash("sha1").update(fs.readFileSync(path.resolve(baseDir, rel))).digest("hex").slice(0, 10)
        : null,
    );
  }
  return hashCache.get(rel);
}

const stickerMap = new Map();
for (const { who, m } of stickerEvents) {
  const emoji = m.sticker_emoji ?? "";
  const fileId = idForFile(m.file);
  const key = fileId ?? `emoji:${emoji}`;
  const cur = stickerMap.get(key) ?? { id: key, emoji, rel: fileId ? m.file : null, thumb: m.thumbnail, me: 0, her: 0 };
  cur[who]++;
  stickerMap.set(key, cur);
}

const rankedStickers = [...stickerMap.values()]
  .map((s) => ({ ...s, total: s.me + s.her }))
  .sort((a, b) => b.total - a.total)
  .slice(0, N_STICKERS);

if (rankedStickers.length) fs.mkdirSync(STICKER_DIR, { recursive: true });
for (const s of rankedStickers) {
  let kind = "emoji";
  let src = "";
  if (s.rel) {
    const ext = path.extname(s.rel).toLowerCase();
    const from = path.resolve(baseDir, s.rel);
    const safeId = s.id.replace(/[^a-z0-9]/gi, "");
    if ([".webp", ".png", ".jpg", ".jpeg", ".gif", ".svg"].includes(ext)) {
      fs.copyFileSync(from, path.join(STICKER_DIR, `${safeId}${ext}`));
      kind = "image";
      src = `stickers/${safeId}${ext}`;
    } else if ([".webm", ".mp4"].includes(ext)) {
      fs.copyFileSync(from, path.join(STICKER_DIR, `${safeId}${ext}`));
      kind = "video";
      src = `stickers/${safeId}${ext}`;
    } else if (ext === ".tgs") {
      try {
        fs.writeFileSync(path.join(STICKER_DIR, `${safeId}.json`), zlib.gunzipSync(fs.readFileSync(from)));
        kind = "lottie";
        src = `stickers/${safeId}.json`;
      } catch {
        /* не получилось распаковать — попробуем превью ниже */
      }
    }
    if (kind === "emoji" && fileExists(s.thumb)) {
      const te = path.extname(s.thumb).toLowerCase();
      fs.copyFileSync(path.resolve(baseDir, s.thumb), path.join(STICKER_DIR, `${safeId}${te}`));
      kind = "image";
      src = `stickers/${safeId}${te}`;
    }
  }
  out.topStickers.push({ id: s.id.replace(/[^a-z0-9:]/gi, ""), kind, src, emoji: s.emoji, me: s.me, her: s.her, total: s.total });
}

/* ——— фото из чата: часть самых популярных + равномерно по времени ——— */
if (N_PHOTOS > 0 && photoCandidates.length) {
  let chosen;
  if (photoCandidates.length <= N_PHOTOS) {
    chosen = photoCandidates;
  } else {
    const MAX_LIKED = Math.floor(N_PHOTOS / 3);

    const cleanPhotos = photoCandidates.filter((p) => !isLikelyScreenshotByRatio(p));
    const pool = cleanPhotos.length >= N_PHOTOS ? cleanPhotos : photoCandidates;

    const topLiked = pool
      .filter((p) => p.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_LIKED);

    const topIds = new Set(topLiked);

    const remaining = pool.filter((p) => !topIds.has(p));
    const needMore = N_PHOTOS - topLiked.length;

    const evenlySpaced = [];
    if (remaining.length > 0 && needMore > 0) {
      const step = remaining.length / needMore;
      for (let i = 0; i < needMore && evenlySpaced.length < needMore; i++) {
        const idx = Math.min(remaining.length - 1, Math.floor((i + 0.5) * step));
        const item = remaining[idx];
        if (!evenlySpaced.includes(item)) {
          evenlySpaced.push(item);
        }
      }
    }

    chosen = [...topLiked, ...evenlySpaced]
      .slice(0, N_PHOTOS)
      .sort((a, b) => a.iso.localeCompare(b.iso));
      
    // const liked = photoCandidates.filter((p) => {
    //   return !isLikelyScreenshotByRatio(p); // p.score > 0;
    // }).sort((a, b) => b.score - a.score).slice(0, Math.floor(N_PHOTOS / 3));
    // const likedSet = new Set(liked);
    // const rest = photoCandidates.filter((p) => !likedSet.has(p));
    // const need = N_PHOTOS - liked.length;
    // const spread = Array.from({ length: need }, (_, i) => rest[Math.floor(((i + 0.5) * rest.length) / need)]);
    // chosen = [...liked, ...new Set(spread)];
  }
  chosen.sort((a, b) => (a.iso < b.iso ? -1 : 1));
  fs.mkdirSync(PHOTO_DIR, { recursive: true });
  chosen.forEach((p, i) => {
    const ext = path.extname(p.rel).toLowerCase() || ".jpg";
    const name = `p${String(i + 1).padStart(3, "0")}_${p.width / p.height}_${ext}`;
    fs.copyFileSync(path.resolve(baseDir, p.rel), path.join(PHOTO_DIR, name));
    out.chatPhotos.push({ src: `chat-photos/${name}`, date: p.iso.slice(0, 10), who: p.who, caption: p.caption });
  });
}

/* ——— автоконфиг: имена, дата и черновик письма ——— */
const plural = (n, f) => {
  const a = n % 100, b = a % 10;
  return a > 10 && a < 20 ? f[2] : b > 1 && b < 5 ? f[1] : b === 1 ? f[0] : f[2];
};
const ru = (n) => n.toLocaleString("ru-RU");
const firstWord = (s) => String(s).trim().split(/\s+/)[0];
const sumPair = (p) => p.me + p.her;
const bits = [`${ru(out.messages.me + out.messages.her)} ${plural(out.messages.me + out.messages.her, ["сообщения", "сообщений", "сообщений"])}`];
if (sumPair(out.media.photos)) bits.push(`${ru(sumPair(out.media.photos))} ${plural(sumPair(out.media.photos), ["фото", "фото", "фото"])}`);
if (sumPair(out.media.stickers)) bits.push(`${ru(sumPair(out.media.stickers))} ${plural(sumPair(out.media.stickers), ["стикера", "стикеров", "стикеров"])}`);
const autoConfig = {
  herName: firstWord(herName),
  myName: firstWord(meName),
  startDate: out.chat.first,
  finalMessage: [
    "Сегодня день святого Николая, а значит, пора заглянуть под подушку.",
    `Я собрал для тебя эту историю из наших ${bits.join(", ").replace(/, ([^,]*)$/, " и $1")}. За каждой цифрой стоит вечер, когда мы смеялись, скучали или просто молчали рядом.`,
    "Спасибо, что ты есть. Пусть впереди будет ещё очень много тёплых вечеров и глупых стикеров.",
  ],
};
fs.mkdirSync(path.join(ROOT, "src", "data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "src", "data", "auto-config.json"), JSON.stringify(autoConfig, null, 2));

/* ——— запись ——— */
const outFile = path.join(ROOT, "src", "data", "stats.json");
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));

const total = out.messages.me + out.messages.her;
console.log(`
Готово.
  Чат:         ${out.chat.name || "(без названия)"}: ${out.chat.first} — ${out.chat.last}
  Она:         ${herName}  (${out.messages.her} сообщ.)
  Ты:          ${meName}  (${out.messages.me} сообщ.)
  Всего:       ${total} сообщений, ${out.chat.activeDays} активных дней, серия ${out.streak.days} дн.
  Стикеры:     ${out.topStickers.length} шт. (${out.topStickers.filter((s) => s.kind === "emoji").length} без файла, показаны эмодзи)
  Фото чата:   ${out.chatPhotos.length} шт.
  Пропущено:   ${ignoredBots} сообщений от ботов (РП-команды и т.п.)
  Записано в:  src/data/stats.json и src/data/auto-config.json
  Имена:       ${autoConfig.herName} (она), ${autoConfig.myName} (ты), старт ${autoConfig.startDate}

Дальше: npm run dev
Имена, дата и письмо подставлены автоматически. Поправить их можно в src/config.ts.
`);
