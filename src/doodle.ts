// Персонаж-дудл на Canvas 2D: узнаваемые силуэты, одежда с деталями, разный цвет волос/кожи,
// анимированная походка (махи ног + покачивание корпуса) и реквизит в руках.
// Локальные координаты в метрах: x вправо, z вверх, 0 = пол. Плоскость PLANE_W × PLANE_H.
import type { Viseme } from "./viseme";
export type Hair = "bowl" | "spiky" | "long" | "slick" | "buzz" | "curly" | "bob" | "ponytail" | "afro" | "messy" | "bald";
export type Outfit = "vest" | "parka" | "hoodie" | "coat" | "ragged" | "courier" | "suit";
export type Look = {
  body: string; hair: Hair; hairColor?: string; skin?: string;
  tie?: string; lanyard?: boolean;
  variant?: "normal" | "faceless" | "gaunt" | "courier" | "pyotr" | "artem";
  hat?: string; hatStyle?: "ushanka" | "cap" | "beanie"; beard?: string; glasses?: boolean; scarf?: string;
  outfit?: Outfit; badge?: string; prop?: "phone" | "parcel" | "stopwatch" | "clipboard" | "keys" | "none";
  build?: number; trousers?: string; shoes?: string;
};
export type Pose = {
  expr: string; blink: boolean; bonk: number; breathe: number; lookX?: number; talk?: number;
  viseme?: Viseme | null; propSec?: number;
  lean?: number; tilt?: number; squash?: number; hip?: number;
  handF?: [number, number]; handB?: [number, number]; bendF?: number; bendB?: number;
  gait?: number; walkAmp?: number;
};

const INK = "#231d1b";
export const PLANE_W = 1.5, PLANE_H = 2.15;
export const CW = 720, CH = Math.round((CW * PLANE_H) / PLANE_W);
const K = CW / PLANE_W;
const X = (x: number) => CW / 2 + x * K;
const Y = (z: number) => CH - z * K;
const R0 = 0.265, W = 0.265, H = 0.37, HIP = 0.42;

const EXPR: Record<string, { eyes: string; brow: [number, number]; mouth: [string, number]; sweat?: boolean; cheeks?: boolean; shake?: boolean; look?: number }> = {
  neutral: { eyes: "oval", brow: [0, 0], mouth: ["flat", 0] },
  curious: { eyes: "wide", brow: [0.25, 0.02], mouth: ["o", 0.25], look: 0.2 },
  smug: { eyes: "lid", brow: [0.25, 0.015], mouth: ["smirk", 0.6] },
  proud: { eyes: "happy", brow: [0.2, 0.02], mouth: ["grin", 0.8] },
  grin: { eyes: "oval", brow: [-0.15, 0], mouth: ["grin", 1] },
  laugh: { eyes: "happy", brow: [0.25, 0.03], mouth: ["open", 0.85], shake: true },
  nervous: { eyes: "wide", brow: [0.4, 0.03], mouth: ["squiggle", 0], sweat: true, look: -0.35 },
  shock: { eyes: "wide", brow: [0.55, 0.06], mouth: ["open", 0.95], sweat: true, shake: true },
  realize: { eyes: "wide", brow: [0.45, 0.05], mouth: ["o", 0.7] },
  blank: { eyes: "lid", brow: [0, -0.01], mouth: ["o", 0.3] },
  holdlaugh: { eyes: "squeeze", brow: [0.3, 0], mouth: ["pressed", 0], cheeks: true, shake: true },
  stern: { eyes: "lid", brow: [-0.45, -0.02], mouth: ["flat", -0.2] },
  pale: { eyes: "wide", brow: [0.6, 0.07], mouth: ["o", 0.65], sweat: true, shake: true },
  whisper: { eyes: "oval", brow: [0.2, 0.02], mouth: ["smirk", 0.3], look: -0.25 },
};

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.min(255, Math.round(v * k))).join(",")})`;
};

export function drawDoodle(ctx: CanvasRenderingContext2D, look: Look, p: Pose, rnd: () => number) {
  ctx.clearRect(0, 0, CW, CH);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  const E = EXPR[p.expr] ?? EXPR.neutral;
  const build = look.build ?? 1;
  const sq = (p.squash ?? 1) * (1 + p.breathe) * (1 - 0.05 * p.bonk);
  const hip = (p.hip ?? HIP) + (p.walkAmp ?? 0) * Math.abs(Math.sin(p.gait ?? 0)) * 0.018;
  const lean = (p.lean ?? 0) + (p.walkAmp ?? 0) * Math.sin(p.gait ?? 0) * 0.025;
  const bw = W * build / Math.sqrt(sq), bh = H * sq;
  const trousers = look.trousers ?? "#2b323e";
  const shoes = look.shoes ?? "#171a20";
  const skin = look.variant === "faceless" ? "#f1ece2" : look.variant === "gaunt" ? "#d8d2c2"
    : p.expr === "pale" ? "#e9eef2" : look.skin ?? "#f3dfcc";
  const hairCol = look.hairColor ?? "#2b1d16";
  const B = (x: number, z: number): [number, number] => {
    const c = Math.cos(lean), s = Math.sin(lean);
    return [x * c + z * s, hip - x * s + z * c];
  };
  const stroke = (w: number, col = INK) => { ctx.strokeStyle = col; ctx.lineWidth = w * K; };
  const armW = look.variant === "gaunt" ? 0.026 : 0.04;
  const limb = (a: [number, number], b: [number, number], bend: number, w = 0.034, col = look.body) => {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const cx = (a[0] + b[0]) / 2 - dz * bend, cz = (a[1] + b[1]) / 2 + dx * bend;
    stroke(w + 0.014, INK); ctx.beginPath(); ctx.moveTo(X(a[0]), Y(a[1])); ctx.quadraticCurveTo(X(cx), Y(cz), X(b[0]), Y(b[1])); ctx.stroke();
    stroke(w, col); ctx.beginPath(); ctx.moveTo(X(a[0]), Y(a[1])); ctx.quadraticCurveTo(X(cx), Y(cz), X(b[0]), Y(b[1])); ctx.stroke();
  };
  const hand = (h: [number, number], gloved = false) => {
    if (look.variant === "gaunt") {
      // Аккуратная узкая ладонь и три длинных пальца, направленные вниз (без хаотичных линий).
      ctx.fillStyle = skin; stroke(0.01);
      ctx.beginPath(); ctx.ellipse(X(h[0]), Y(h[1]), 0.026 * K, 0.036 * K, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (const [dx, len] of [[-0.018, 0.085], [0, 0.105], [0.018, 0.082]] as [number, number][]) {
        stroke(0.011);
        ctx.beginPath();
        ctx.moveTo(X(h[0] + dx), Y(h[1] - 0.025));
        ctx.quadraticCurveTo(X(h[0] + dx * 1.1), Y(h[1] - len * 0.6), X(h[0] + dx * 0.9), Y(h[1] - len));
        ctx.stroke();
      }
      return;
    }
    ctx.fillStyle = gloved ? "#26303a" : skin; stroke(0.012);
    ctx.beginPath(); ctx.ellipse(X(h[0]), Y(h[1]), 0.047 * K, 0.038 * K, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };
  // Реквизит в передней руке — общий для всех персонажей, включая безликого (телефон).
  const drawProp = () => {
    if (look.prop === "phone") {
      ctx.save(); ctx.translate(X(hF[0]), Y(hF[1])); ctx.rotate(-0.18);
      ctx.fillStyle = "#161b22"; stroke(0.012);
      ctx.beginPath(); ctx.roundRect(-0.045 * K, -0.13 * K, 0.09 * K, 0.16 * K, 0.012 * K); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#9fd8ff"; ctx.fillRect(-0.034 * K, -0.115 * K, 0.068 * K, 0.12 * K);
      ctx.fillStyle = "#1d3348"; ctx.fillRect(-0.028 * K, -0.095 * K, 0.056 * K, 0.02 * K);
      ctx.restore();
    } else if (look.prop === "stopwatch") {
      const ps = p.propSec ?? 0;
      ctx.save(); ctx.translate(X(hF[0]), Y(hF[1] - 0.05));
      ctx.fillStyle = "#aab4c0"; stroke(0.012); ctx.beginPath(); ctx.arc(0, 0, 0.075 * K, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f4f1e6"; ctx.beginPath(); ctx.arc(0, 0, 0.062 * K, 0, Math.PI * 2); ctx.fill();
      const a = ps * Math.PI / 6;
      stroke(0.011, "#1b1f26"); ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.sin(a) * 0.05 * K, -Math.cos(a) * 0.05 * K); ctx.stroke();
      // секунды в цифровом окошке меняются каждую секунду
      ctx.fillStyle = "#1b1f26"; ctx.font = `900 ${Math.round(0.026 * K)}px monospace`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(Math.floor(ps) % 60).padStart(2, "0"), 0, 0.03 * K);
      ctx.fillStyle = "#d63a2b"; ctx.beginPath(); ctx.arc(0, 0, 0.008 * K, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (look.prop === "clipboard") {
      ctx.save(); ctx.translate(X(hF[0]), Y(hF[1])); ctx.rotate(0.15);
      ctx.fillStyle = "#8b633c"; stroke(0.012); ctx.fillRect(-0.07 * K, -0.11 * K, 0.14 * K, 0.19 * K); ctx.strokeRect(-0.07 * K, -0.11 * K, 0.14 * K, 0.19 * K);
      ctx.fillStyle = "#f7f4ea"; ctx.fillRect(-0.055 * K, -0.09 * K, 0.11 * K, 0.15 * K);
      ctx.fillStyle = "#9aa4b0"; ctx.fillRect(-0.03 * K, -0.12 * K, 0.06 * K, 0.025 * K);
      ctx.restore();
    } else if (look.prop === "parcel") {
      ctx.save(); ctx.translate(X(hF[0]), Y(hF[1] - 0.02));
      ctx.fillStyle = "#c69762"; stroke(0.014);
      ctx.fillRect(-0.1 * K, -0.09 * K, 0.2 * K, 0.17 * K); ctx.strokeRect(-0.1 * K, -0.09 * K, 0.2 * K, 0.17 * K);
      ctx.fillStyle = "#e5d6b8"; ctx.fillRect(-0.014 * K, -0.09 * K, 0.028 * K, 0.17 * K);
      ctx.fillRect(-0.06 * K, -0.04 * K, 0.055 * K, 0.035 * K);
      ctx.restore();
    } else if (look.prop === "keys") {
      stroke(0.014, "#d8d8d0");
      ctx.beginPath(); ctx.arc(X(hF[0]), Y(hF[1]), 0.028 * K, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(X(hF[0]), Y(hF[1] - 0.03 * K)); ctx.lineTo(X(hF[0] + 0.03), Y(hF[1] - 0.09 * K)); ctx.stroke();
    }
  };

  // тень под ногами на полу
  ctx.fillStyle = "rgba(6,10,16,0.28)"; ctx.beginPath();
  ctx.ellipse(X(0), Y(0.012), W * 0.95 * K, 0.032 * K, 0, 0, Math.PI * 2); ctx.fill();

  // ---- НОГИ: настоящая походка с попеременным махом, сгибом колена и отрывом стопы
  const gait = p.gait ?? 0, amp = p.walkAmp ?? 0;
  for (const s of [1, -1]) {
    const ph = gait + (s > 0 ? 0 : Math.PI);
    const swing = Math.sin(ph) * amp * 0.19;
    const lift = Math.max(0, Math.cos(ph)) * amp * 0.075;
    const hipPt = B(s * bw * 0.24, 0.04);
    const knee: [number, number] = [hipPt[0] + swing * 0.55, 0.23 + lift * 0.55];
    const foot: [number, number] = [s * 0.09 + swing, 0.035 + lift];
    limb(hipPt, knee, s * 0.03, 0.046, trousers);
    limb(knee, foot, -swing * 0.35, 0.041, trousers);
    // ботинок с подошвой
    ctx.save(); ctx.translate(X(foot[0]), Y(foot[1])); ctx.rotate(-lift * 1.5);
    ctx.fillStyle = shoes; stroke(0.012);
    ctx.beginPath(); ctx.roundRect(-0.045 * K, -0.022 * K, 0.115 * K, 0.045 * K, 0.018 * K); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#4c5158"; ctx.fillRect(-0.045 * K, 0.016 * K, 0.115 * K, 0.009 * K);
    ctx.restore();
  }

  // ---- ЗАДНЯЯ РУКА
  const shB = B(bw * 0.46, bh * 0.72), shF = B(-bw * 0.46, bh * 0.72);
  const hB = p.handB ?? [bw * 0.75, HIP + 0.06];
  const hF = p.handF ?? [-bw * 0.75, HIP + 0.06];
  limb(shB, hB, p.bendB ?? -0.12, armW, look.body); hand(hB, look.outfit === "parka");

  // ---- ТОРС + ОДЕЖДА
  ctx.save();
  const o = B(0, 0); ctx.translate(X(o[0]), Y(o[1])); ctx.rotate(lean);
  const bodyPath = () => { ctx.beginPath(); ctx.roundRect(-bw / 2 * K, -bh * K, bw * K, bh * K, bw * 0.35 * K); };
  // базовый слой (рубашка/светр под курткой)
  ctx.fillStyle = look.outfit === "vest" ? "#e4e8ee" : look.body; bodyPath(); ctx.fill();
  // объёмный градиент (свет слева, тень справа)
  ctx.save(); bodyPath(); ctx.clip();
  const g = ctx.createLinearGradient(-bw / 2 * K, 0, bw / 2 * K, 0);
  g.addColorStop(0, shade(look.body, 1.22)); g.addColorStop(0.52, look.body); g.addColorStop(1, shade(look.body, 0.62));
  ctx.fillStyle = g; ctx.fillRect(-bw * K, -bh * K, bw * 2 * K, bh * 2 * K);
  // детали по типу одежды
  if (look.outfit === "parka" || look.outfit === "courier") {
    // стёганые горизонтальные швы + светоотражающая полоса + карманы на молнии
    stroke(0.008, "rgba(10,14,20,0.45)");
    for (let i = 1; i <= 4; i++) { const yy = -bh * K * (i / 5); ctx.beginPath(); ctx.moveTo(-bw / 2 * K, yy); ctx.lineTo(bw / 2 * K, yy); ctx.stroke(); }
    ctx.fillStyle = "#e8eef4"; ctx.globalAlpha = 0.82;
    ctx.fillRect(-bw / 2 * K, -bh * 0.42 * K, bw * K, 0.035 * K);
    ctx.globalAlpha = 1;
    stroke(0.012, "#c9d2dc");
    ctx.beginPath(); ctx.moveTo(0, -bh * K + 0.02 * K); ctx.lineTo(0, -0.01 * K); ctx.stroke();
    for (const s of [-1, 1]) { stroke(0.012, "#c9d2dc");
      ctx.beginPath(); ctx.moveTo(s * 0.06 * K, -bh * 0.38 * K); ctx.lineTo(s * 0.06 * K, -bh * 0.14 * K); ctx.stroke(); }
  } else if (look.outfit === "vest") {
    // рабочий жилет с отворотами, светоотражающей полосой и бейджем
    ctx.fillStyle = shade(look.body, 0.82); ctx.fillRect(-bw / 2 * K, -bh * K, bw * K, bh * K);
    ctx.fillStyle = "#f0f4f8"; ctx.beginPath(); ctx.moveTo(-W * 0.22 * K, -bh * K); ctx.lineTo(0, -bh * 0.6 * K); ctx.lineTo(W * 0.22 * K, -bh * K); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e9f0f6"; ctx.globalAlpha = 0.85; ctx.fillRect(-bw / 2 * K, -bh * 0.35 * K, bw * K, 0.032 * K); ctx.globalAlpha = 1;
    ctx.fillStyle = "#f8fafc"; ctx.fillRect(bw * 0.1 * K, -bh * 0.72 * K, bw * 0.3 * K, bh * 0.2 * K);
    ctx.fillStyle = "#2463a6"; ctx.fillRect(bw * 0.12 * K, -bh * 0.7 * K, bw * 0.26 * K, 0.026 * K);
    ctx.fillStyle = "#3b4652"; ctx.fillRect(bw * 0.13 * K, -bh * 0.64 * K, bw * 0.2 * K, 0.014 * K);
  } else if (look.outfit === "hoodie") {
    ctx.fillStyle = shade(look.body, 0.72);
    ctx.beginPath(); ctx.roundRect(-bw * 0.3 * K, -bh * 0.34 * K, bw * 0.6 * K, bh * 0.24 * K, 0.03 * K); ctx.fill();
    stroke(0.01, "#e8e8e8");
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 0.05 * K, -bh * K); ctx.lineTo(s * 0.05 * K, -bh * 0.72 * K); ctx.stroke(); }
  } else if (look.outfit === "coat" || look.outfit === "ragged") {
    // длинное пальто с лацканами, пуговицами, поясом; у «тощего» — вертикальные складки без полос у рук
    if (look.outfit === "ragged") {
      stroke(0.008, "rgba(16,14,12,0.4)");
      for (const f of [-0.26, -0.08, 0.1, 0.28]) {
        ctx.beginPath(); ctx.moveTo(f * bw * K, -bh * 0.95 * K);
        ctx.quadraticCurveTo((f + 0.03) * bw * K, -bh * 0.45 * K, (f - 0.02) * bw * K, -0.01 * K); ctx.stroke();
      }
    } else {
      stroke(0.01, "rgba(10,12,16,0.45)");
      for (let i = 0; i < 3; i++) {
        const yy = -bh * (0.2 + i * 0.24) * K;
        ctx.beginPath(); ctx.moveTo(-bw / 2 * K, yy);
        ctx.quadraticCurveTo(-bw * 0.1 * K, yy + 0.01 * K, bw / 2 * K, yy - 0.015 * K); ctx.stroke();
      }
    }
    ctx.fillStyle = "#1e2228"; ctx.fillRect(-bw / 2 * K, -bh * 0.12 * K, bw * K, 0.03 * K);
    ctx.fillStyle = "#cfc8b4";
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0.035 * K, -bh * (0.82 - i * 0.22) * K, 0.012 * K, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = "#e5e0d3"; ctx.beginPath(); ctx.moveTo(-W * 0.2 * K, -bh * K); ctx.lineTo(0, -bh * 0.58 * K); ctx.lineTo(W * 0.2 * K, -bh * K); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  stroke(0.022); bodyPath(); ctx.stroke();
  // воротник / капюшон с мехом
  if (look.outfit === "parka" || look.outfit === "courier") {
    ctx.fillStyle = "#c9bfae"; stroke(0.012);
    ctx.beginPath(); ctx.ellipse(0, -bh * K + 0.01 * K, bw * 0.42 * K, 0.06 * K, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (look.lanyard) {
    stroke(0.018, "#1f5fa8"); ctx.beginPath(); ctx.moveTo(-W * 0.16 * K, -bh * K); ctx.lineTo(-W * 0.18 * K, -bh * 0.44 * K); ctx.stroke();
    ctx.fillStyle = "#fff"; stroke(0.008); ctx.fillRect(-W * 0.28 * K, -bh * 0.44 * K, W * 0.22 * K, bh * 0.2 * K); ctx.strokeRect(-W * 0.28 * K, -bh * 0.44 * K, W * 0.22 * K, bh * 0.2 * K);
    ctx.fillStyle = "#d94b3d"; ctx.fillRect(-W * 0.26 * K, -bh * 0.42 * K, W * 0.18 * K, 0.018 * K);
  }
  if (look.scarf) {
    ctx.fillStyle = look.scarf; stroke(0.012);
    ctx.beginPath(); ctx.roundRect(-bw * 0.38 * K, -bh * K - 0.03 * K, bw * 0.76 * K, 0.075 * K, 0.03 * K); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(bw * 0.12 * K, -bh * K, 0.07 * K, 0.24 * K, 0.02 * K); ctx.fill(); ctx.stroke();
  }
  ctx.restore();

  // ---- ГОЛОВА
  const top = B(0, bh + R0 * 0.78);
  const hr = R0 * (1 + 0.10 * p.bonk);
  const shk = E.shake ? (rnd() - 0.5) * 0.01 : 0;
  ctx.save();
  ctx.translate(X(top[0] + shk), Y(top[1] + shk));
  ctx.rotate(lean * 0.65 + (p.tilt ?? 0) + 0.04 * p.bonk);
  const r = hr * K;
  // шея
  ctx.fillStyle = shade(skin, 0.88); ctx.fillRect(-0.055 * K, r * 0.7, 0.11 * K, 0.12 * K);
  // уши
  for (const s of [-1, 1]) { ctx.fillStyle = shade(skin, 0.9); stroke(0.012);
    ctx.beginPath(); ctx.ellipse(s * r * 0.95, r * 0.08, r * 0.13, r * 0.18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  // лицо с мягким объёмным градиентом
  const fg = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r * 1.1);
  fg.addColorStop(0, shade(skin, 1.1)); fg.addColorStop(0.7, skin); fg.addColorStop(1, shade(skin, 0.84));
  ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  if (look.variant === "gaunt") {
    stroke(0.011, "#8b7f6f");
    for (const yy of [-0.36, -0.08, 0.22, 0.52]) {
      ctx.beginPath(); ctx.moveTo(-r * 0.88, yy * r);
      ctx.quadraticCurveTo(-r * 0.2, (yy + 0.14) * r, r * 0.85, (yy - 0.09) * r); ctx.stroke();
    }
    // впалые щёки
    ctx.fillStyle = "rgba(80,70,60,0.22)";
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.52, r * 0.25, r * 0.18, r * 0.24, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  stroke(0.024); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  // Восковый блеск наносим на лицо ДО шапки, чтобы шапка была плотной и непрозрачной.
  if (look.variant === "faceless") {
    const wax = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.06, 0, 0, r * 0.95);
    wax.addColorStop(0, "rgba(255,255,255,0.72)");
    wax.addColorStop(0.45, "rgba(255,255,255,0.12)");
    wax.addColorStop(1, "rgba(120,110,105,0.22)");
    ctx.fillStyle = wax; ctx.beginPath(); ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2); ctx.fill();
  }

  // ---- ВОЛОСЫ (разный цвет и форма у каждого героя; у безликого шапка рисуется ниже)
  if (look.hair !== "bald" && look.variant !== "faceless") {
    ctx.fillStyle = hairCol; stroke(0.018);
    const capPath = () => { ctx.beginPath(); ctx.arc(0, 0, r * 1.04, Math.PI, Math.PI * 2); };
    if (look.hair === "afro") {
      for (let i = 0; i < 16; i++) { const a = Math.PI + (i / 15) * Math.PI;
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82 - r * 0.06, r * 0.28, 0, Math.PI * 2); ctx.fill(); }
    } else if (look.hair === "curly" || look.hair === "messy") {
      capPath(); ctx.lineTo(r * 0.86, -r * 0.42); ctx.lineTo(-r * 0.86, -r * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i * 0.11);
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.92, r * (look.hair === "curly" ? 0.18 : 0.12), 0, Math.PI * 2); ctx.fill(); }
    } else {
      const fr = look.hair === "slick" ? 0.6 : look.hair === "buzz" ? 0.82 : look.hair === "long" || look.hair === "bob" ? 0.36 : 0.48;
      capPath();
      ctx.lineTo(r * 0.86, -r * (fr - 0.05));
      if (look.hair === "spiky") for (let i = 4; i >= 0; i--) { const xx = -r * 0.8 + (i / 4) * r * 1.6; ctx.lineTo(xx, -r * (fr + (i % 2 ? 0.22 : 0.04))); }
      else { ctx.lineTo(r * 0.44, -r * (fr + 0.02)); ctx.lineTo(-r * 0.2, -r * (fr + 0.07)); }
      ctx.lineTo(-r * 0.82, -r * fr); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (look.hair === "long" || look.hair === "ponytail" || look.hair === "bob") {
      const len = look.hair === "bob" ? 0.55 : 1.1;
      ctx.fillStyle = hairCol;
      for (const s of [-1, 1]) { ctx.beginPath();
        ctx.moveTo(s * r * 0.78, -r * 0.3); ctx.quadraticCurveTo(s * r * 1.18, r * 0.3, s * r * 0.95, r * len);
        ctx.lineTo(s * r * 0.72, r * len); ctx.quadraticCurveTo(s * r * 0.85, r * 0.2, s * r * 0.7, -r * 0.2); ctx.closePath(); ctx.fill(); }
    }
    if (look.hair === "ponytail") {
      ctx.beginPath(); ctx.ellipse(r * 1.2, r * 0.28, r * 0.22, r * 0.48, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // пряди / блик
    ctx.strokeStyle = "rgba(255,255,255,0.14)"; ctx.lineWidth = 0.014 * K;
    ctx.beginPath(); ctx.arc(-r * 0.12, -r * 0.16, r * 0.72, Math.PI * 1.2, Math.PI * 1.55); ctx.stroke();
  }
  // ---- ШАПКА
  if (look.hat) {
    const hc = look.hat; ctx.fillStyle = hc; stroke(0.018);
    if (look.hatStyle === "ushanka") {
      ctx.beginPath(); ctx.ellipse(0, -r * 0.76, r * 1.04, r * 0.44, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#b9ad9c"; ctx.fillRect(-r * 1.06, -r * 0.82, r * 0.24, r * 0.62); ctx.fillRect(r * 0.82, -r * 0.82, r * 0.24, r * 0.62);
      ctx.fillStyle = hc; ctx.fillRect(-r * 1.02, -r * 0.86, r * 2.04, r * 0.18);
    } else if (look.hatStyle === "cap") {
      ctx.beginPath(); ctx.ellipse(0, -r * 0.72, r * 1.02, r * 0.4, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(r * 0.22, -r * 0.7, r * 0.98, r * 0.13, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
    } else {
      // плотная шапка с отворотом: полностью закрывает лоб, ничего не просвечивает
      ctx.beginPath(); ctx.roundRect(-r * 1.04, -r * 1.24, r * 2.08, r * 0.72, r * 0.2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = shade(hc, 0.78);
      ctx.beginPath(); ctx.roundRect(-r * 1.05, -r * 0.72, r * 2.1, r * 0.22, r * 0.07); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#d9d3c8"; ctx.beginPath(); ctx.arc(0, -r * 1.26, r * 0.12, 0, Math.PI * 2); ctx.fill();
    }
  }
  // ---- БОРОДА / ОЧКИ
  if (look.beard) {
    ctx.fillStyle = look.beard; stroke(0.01);
    ctx.beginPath(); ctx.moveTo(-r * 0.72, r * 0.22);
    ctx.quadraticCurveTo(-r * 0.6, r * 1.02, 0, r * 1.06);
    ctx.quadraticCurveTo(r * 0.6, r * 1.02, r * 0.72, r * 0.22);
    ctx.quadraticCurveTo(r * 0.3, r * 0.5, 0, r * 0.46);
    ctx.quadraticCurveTo(-r * 0.3, r * 0.5, -r * 0.72, r * 0.22); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (look.glasses) {
    stroke(0.016, "#2a2f36");
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.roundRect(s * r * 0.34 - r * 0.2, -r * 0.18, r * 0.4, r * 0.3, r * 0.06); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-r * 0.14, -r * 0.04); ctx.lineTo(r * 0.14, -r * 0.04); ctx.stroke();
  }
  if (look.variant === "faceless") {
    // ни глаз, ни носа, ни рта, ни дыхания — шапка и восковая кожа уже нарисованы
    ctx.restore();
    limb(shF, hF, p.bendF ?? 0.12, armW, look.body); hand(hF, look.outfit === "parka");
    drawProp(); // телефон в руке безликого
    return;
  }

  // ---- ГЛАЗА И РОТ
  let eyes = E.eyes;
  if (p.blink && ["oval", "wide", "lid"].includes(eyes)) eyes = "closed";
  const lx = (p.lookX ?? 0) * r;
  const [bt, bhh] = E.brow;
  for (const s of [-1, 1]) {
    const ex = s * r * 0.34, ey = -r * 0.02;
    ctx.fillStyle = INK;
    if (eyes === "oval") {
      ctx.beginPath(); ctx.ellipse(ex + lx * 0.06, ey, r * 0.095, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(ex + lx * 0.06 - r * 0.03, ey - r * 0.05, r * 0.03, r * 0.035, 0, 0, Math.PI * 2); ctx.fill();
    } else if (eyes === "wide") {
      ctx.fillStyle = "#fff"; stroke(0.016); ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.19, r * 0.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(ex + lx * 0.09, ey + (E.look ?? 0) * -r * 0.1, r * 0.045, r * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    } else if (eyes === "lid") {
      ctx.beginPath(); ctx.ellipse(ex + lx * 0.05, ey + r * 0.02, r * 0.09, r * 0.08, 0, 0, Math.PI * 2); ctx.fill();
      stroke(0.018); ctx.beginPath(); ctx.moveTo(ex - r * 0.14, ey - r * 0.045); ctx.lineTo(ex + r * 0.14, ey - r * 0.045); ctx.stroke();
    } else if (eyes === "happy") {
      stroke(0.022); ctx.beginPath(); ctx.arc(ex, ey + r * 0.07, r * 0.12, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (eyes === "closed") {
      stroke(0.018); ctx.beginPath(); ctx.arc(ex, ey - r * 0.08, r * 0.11, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
    } else if (eyes === "squeeze") {
      stroke(0.022); ctx.beginPath(); ctx.moveTo(ex - s * r * 0.13, ey - r * 0.08); ctx.lineTo(ex + s * r * 0.09, ey); ctx.lineTo(ex - s * r * 0.13, ey + r * 0.08); ctx.stroke();
    }
    const by = ey - r * 0.27 - bhh * r * 2 - (eyes === "wide" ? 0.04 * r : 0);
    const inner = ex - s * r * 0.13, outer = ex + s * r * 0.15;
    stroke(0.026); ctx.beginPath(); ctx.moveTo(outer, by + bt * r * 0.07); ctx.lineTo((inner + outer) / 2, by - r * 0.02); ctx.lineTo(inner, by - bt * r * 0.14); ctx.stroke();
  }
  if (E.cheeks) { ctx.fillStyle = "#ebb2a4"; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.55, r * 0.3, r * 0.2, r * 0.14, 0, 0, Math.PI * 2); ctx.fill(); } }
  const my = r * 0.45, mx = lx * 0.04;
  if (p.viseme) {
    // Артикуляция по буквам: форма губ меняется по виземе текущей буквы,
    // а не «вверх-вниз по синусу». Для M (пауза/губные) рот сомкнут.
    const V: Record<Viseme, [number, number]> = {
      A: [0.20, 0.22], O: [0.12, 0.14], U: [0.07, 0.085], E: [0.22, 0.09],
      I: [0.19, 0.045], M: [0, 0], F: [0.12, 0.035], S: [0.14, 0.028],
    };
    const [vw, vh] = V[p.viseme];
    stroke(0.018);
    if (p.viseme === "M") {
      ctx.beginPath(); ctx.moveTo(mx - r * 0.16, my + r * 0.01); ctx.quadraticCurveTo(mx, my - r * 0.02, mx + r * 0.16, my + r * 0.01); ctx.stroke();
    } else {
      const w = r * vw, h = r * vh;
      ctx.fillStyle = "#5e1f22";
      ctx.beginPath(); ctx.ellipse(mx, my + h * 0.45, w, h, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (p.viseme === "A" || p.viseme === "E" || p.viseme === "I") {
        stroke(0.019, "#fff"); ctx.beginPath(); ctx.moveTo(mx - w * 0.78, my + h * 0.06); ctx.lineTo(mx + w * 0.78, my + h * 0.06); ctx.stroke();
      }
      if (p.viseme === "A") {
        ctx.fillStyle = "#d66a6c"; ctx.beginPath(); ctx.ellipse(mx, my + h * 1.0, w * 0.55, h * 0.28, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (p.viseme === "F") {
        ctx.fillStyle = "#fff"; ctx.fillRect(mx - w * 0.8, my + h * 0.25, w * 1.6, h * 0.8);
      }
    }
  } else {
    let [mt, mp] = E.mouth;
    const tk = p.talk ?? 0;
    if (tk > 0.15 && ["flat", "smirk", "squiggle", "pressed"].includes(mt)) { mt = "open"; mp = 0.4 + 0.6 * tk; }
    stroke(0.018);
    if (mt === "flat") { ctx.beginPath(); ctx.moveTo(mx - r * 0.17, my); ctx.quadraticCurveTo(mx, my - mp * r * 0.12, mx + r * 0.17, my); ctx.stroke(); }
    else if (mt === "smirk") { ctx.beginPath(); ctx.moveTo(mx - r * 0.14, my); ctx.quadraticCurveTo(mx + r * 0.05, my + r * 0.12, mx + r * 0.22, my - r * 0.08); ctx.stroke(); }
    else if (mt === "squiggle") { ctx.beginPath(); for (let i = 0; i <= 16; i++) { const x = -r * 0.22 + (i / 16) * r * 0.44; const yy = my + Math.sin((x / r) * 20) * r * 0.045; i ? ctx.lineTo(mx + x, yy) : ctx.moveTo(mx + x, yy); } ctx.stroke(); }
    else if (mt === "pressed") { stroke(0.022); ctx.beginPath(); ctx.moveTo(mx - r * 0.13, my); ctx.lineTo(mx + r * 0.13, my); ctx.stroke(); }
    else if (mt === "o") { ctx.fillStyle = "#5e1f22"; ctx.beginPath(); ctx.ellipse(mx, my, r * 0.07 * (0.7 + mp), r * 0.09 * (0.7 + mp), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    else if (mt === "grin") {
      const mw = r * 0.36;
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(mx - mw, my - r * 0.05); ctx.quadraticCurveTo(mx, my + r * 0.36 * mp, mx + mw, my - r * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke();
      stroke(0.008); for (const k of [-0.5, -0.17, 0.17, 0.5]) { ctx.beginPath(); ctx.moveTo(mx + k * mw, my - r * 0.04); ctx.lineTo(mx + k * mw * 0.95, my + r * 0.13 * mp); ctx.stroke(); }
    } else if (mt === "open") {
      const mw = r * 0.24, mh = r * 0.08 + r * 0.24 * mp;
      ctx.fillStyle = "#5e1f22"; ctx.beginPath(); ctx.moveTo(mx - mw, my - r * 0.05); ctx.quadraticCurveTo(mx, my - r * 0.05 + mh * 1.9, mx + mw, my - r * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#d66a6c"; ctx.beginPath(); ctx.ellipse(mx, my + mh * 0.6, mw * 0.5, mh * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      stroke(0.024, "#fff"); ctx.beginPath(); ctx.moveTo(mx - mw * 0.75, my - r * 0.025); ctx.lineTo(mx + mw * 0.75, my - r * 0.025); ctx.stroke();
    }
  }
  if (E.sweat) { ctx.fillStyle = "#c9e6ff"; stroke(0.01, "#3d7fd0"); ctx.beginPath(); ctx.moveTo(r * 0.98, -r * 0.5); ctx.quadraticCurveTo(r * 1.1, -r * 0.25, r * 0.98, -r * 0.18); ctx.quadraticCurveTo(r * 0.86, -r * 0.25, r * 0.98, -r * 0.5); ctx.fill(); ctx.stroke(); }
  ctx.restore();

  // ---- ПЕРЕДНЯЯ РУКА + РЕКВИЗИТ
  limb(shF, hF, p.bendF ?? 0.12, armW, look.body);
  hand(hF, look.outfit === "parka");
  drawProp();
}
