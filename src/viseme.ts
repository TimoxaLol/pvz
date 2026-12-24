// Побуквенные тайминги из plan.json → артикуляция рта (виземы).
// Рот произносит конкретные буквы реплики, а не «открывается/закрывается по синусу».
// Реплику Пётра (шёпот, отдельная дорожка voice_jack.mp3) озвучивает Пётр,
// всё остальное время говорит Артём (закадровый рассказ и его реплики).
import plan from "./plan.json";

export type Viseme = "A" | "O" | "U" | "E" | "M" | "F" | "S" | "I";
export type Speaker = "artem" | "pyotr";

export const WHISPER_START = 72.40;
export const WHISPER_END = WHISPER_START + 7.1575;

const letterToViseme = (ch: string): Viseme => {
  const c = ch.toLowerCase();
  if ("а я".includes(c)) return "A";
  if ("о ё".includes(c)) return "O";
  if ("у ю".includes(c)) return "U";
  if ("е э".includes(c)) return "E";
  if ("и ы".includes(c)) return "I";
  if ("м б п".includes(c)) return "M";
  if ("ф в".includes(c)) return "F";
  return "S";
};

type Slot = { s: number; e: number; v: Viseme };
const bySpeaker: Record<Speaker, Slot[]> = { artem: [], pyotr: [] };
for (const g of plan.groups) {
  for (const w of g.words) {
    const chars = [...w.text].filter((c) => /[а-яё]/i.test(c));
    if (!chars.length) continue;
    const s = w.start / plan.fps, e = w.end / plan.fps;
    const mid = (s + e) / 2;
    const who: Speaker = mid >= WHISPER_START && mid < WHISPER_END ? "pyotr" : "artem";
    const step = (e - s) / chars.length;
    chars.forEach((c, i) => bySpeaker[who].push({ s: s + i * step, e: s + (i + 1) * step, v: letterToViseme(c) }));
  }
}

export const visemeAt = (sec: number, who: Speaker = "artem"): Viseme | null => {
  if (sec < 0 || sec >= 170.47) return null;
  // В шёпот Пётра говорит только Пётр; Артём в этот момент молчит (замер).
  if (who === "artem" && sec >= WHISPER_START && sec < WHISPER_END) return null;
  if (who === "pyotr" && (sec < WHISPER_START || sec >= WHISPER_END)) return null;
  const slots = bySpeaker[who];
  let lo = 0, hi = slots.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (sec < slots[mid].s) hi = mid - 1;
    else if (sec >= slots[mid].e) lo = mid + 1;
    else return slots[mid].v;
  }
  return "M"; // пауза между словами — губы сомкнуты
};

// Сюжетное время по тексту озвучки.
// 17.07 с — 22:00 («В десять часов я пришёл»),
// 55.93 с — 22:07 («Часы на стене — десять семь»),
// 121.47 с — ~22:30 («через двадцать минут» — с 22:07 + 20 = 22:27),
// 159.37 с — 02:00 («Часы на стене показали два ночи»).
export const narrativeClock = (sec: number): [number, number] => {
  const keys: [number, number, number][] = [
    [0, 21, 57], [17.07, 22, 0], [55.93, 22, 7], [121.47, 22, 27], [159.37, 2, 0], [175.7, 2, 4],
  ];
  if (sec <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) {
    if (sec <= keys[i][0]) {
      const [t0, h0, m0] = keys[i - 1], [t1, h1, m1] = keys[i];
      const k = (sec - t0) / Math.max(1e-6, t1 - t0);
      const start = h0 * 60 + m0;
      const end = h1 < h0 ? 24 * 60 + h1 * 60 + m1 : h1 * 60 + m1;
      const mins = Math.floor(start + (end - start) * k) % (24 * 60);
      return [Math.floor(mins / 60), mins % 60];
    }
  }
  return [2, 4];
};

// Секундомер запущен доставщиком в 22:00 (пальцем в 39.44 с).
export const STOPWATCH_START = 39.44;
// Показывает прошедшее с 22:00 время: в 22:07 → 00:07:xx, в 02:00 → 04:00:xx.
// Секунды в тексте меняются ровно на 1 каждую реальную секунду; стрелка движется плавно.
export const stopwatchElapsed = (sec: number): number => {
  const [hh, mm] = narrativeClock(sec);
  const mins = ((hh * 60 + mm) - (22 * 60) + 24 * 60) % (24 * 60);
  return Math.max(0, mins * 60 + Math.floor(sec) % 60);
};
