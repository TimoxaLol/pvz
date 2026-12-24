import { CAST, DrawOpts, ActorSpec } from "./characters";

export interface Placed { spec: ActorSpec; opts: DrawOpts }

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u: number) => { const s = clamp(u); return s * s * (3 - 2 * s); };
const lerp = (a: number, b: number, u: number) => a + (b - a) * ease(u);

/** 2D character staging keyed to narration time; deterministic for any frame. */
export function actorsAt(t: number, talking = 0): Placed[] {
  const out: Placed[] = [];

  // 1. 0–17s: Артём walks up to the ПВЗ from the snowy road
  if (t < 27) {
    const u = clamp((t - 2) / 15);
    out.push({ spec: CAST.artem, opts: {
      x: lerp(60, 520, u), y: 1600 + (1 - u) * 30, scale: lerp(0.72, 1.02, u),
      facing: 1, walkPhase: t > 2 && t < 16.8 ? t * 5.6 : undefined,
      mood: "neutral", talking,
    }});
  }

  // 2. 27–50s: доставщик с задней двери газели, расписка, секундомер, отъезд
  if (t >= 26.5 && t < 51) {
    const u = clamp((t - 26.5) / 3);
    out.push({ spec: CAST.courier, opts: {
      x: lerp(920, 690, u), y: 1540, scale: lerp(0.7, 1.02, u),
      facing: -1, walkPhase: t < 29.5 ? t * 5 : undefined, mood: "neutral", talking,
    }});
    out.push({ spec: CAST.artem, opts: {
      x: 350, y: 1580, scale: 1.02, facing: 1,
      lean: t > 37.5 && t < 40.5 ? 0.08 : 0,
      mood: t > 37.5 ? "nervous" : "neutral", talking,
    }});
  }

  // 3. 51–63s: за столом ждёт клиентов, тик-тик секундомера
  if (t >= 51 && t < 63.4) {
    out.push({ spec: CAST.artem, opts: {
      x: 430, y: 1560, scale: 1.08, facing: 1,
      mood: t > 56 ? "nervous" : "neutral", talking,
      bob: Math.sin(t * 1.4) * 2,
    }});
  }

  // 4. 63–81.6s: Пётр забирает посылку, наклоняется к уху, шепчет и уходит
  if (t >= 63.3 && t < 81.8) {
    const enter = clamp((t - 63.3) / 3.5);
    const leave = clamp((t - 79.6) / 2.2);
    out.push({ spec: CAST.artem, opts: {
      x: 390, y: 1560, scale: 1.08, facing: 1,
      lean: t > 69.5 && t < 79.6 ? 0.10 : 0,
      mood: t > 70 ? "nervous" : "neutral", talking,
    }});
    out.push({ spec: CAST.pyotr, opts: {
      x: lerp(lerp(1060, 620, enter), 1130, leave), y: 1555, scale: 1.02,
      facing: -1, walkPhase: (t < 66.8 || t > 79.6) ? t * 5.2 : undefined,
      mood: "whisper", talking: (t >= 72.4 && t < 79.56) ? 0.6 : 0,
      opacity: 1 - leave * 0.3,
    }});
  }

  // 5. 84–121s: безликий, Артём бледнеет, говорит фразу Петра и смотрит ему в лицо
  if (t >= 83.8 && t < 121.3) {
    const enter = clamp((t - 83.8) / 4.2);
    const leave = clamp((t - 117.9) / 3.2);
    out.push({ spec: CAST.artem, opts: {
      x: 380, y: 1560, scale: 1.08, facing: 1,
      mood: t >= CUE_PALE ? "pale" : "neutral", talking,
    }});
    out.push({ spec: CAST.faceless, opts: {
      x: lerp(lerp(1090, 690, enter), 1140, leave), y: 1610, scale: 1.12,
      facing: -1, walkPhase: (t < 88 || t > 117.9) ? t * 3.4 : undefined,
      mood: "blank", opacity: 1 - leave * 0.25,
    }});
  }

  // 6. 122–170s: клиент с тощей кожей; камеры пусты; выглядывает из-за угла
  if (t >= 121.8 && t < CUE_FINALE) {
    const enter = clamp((t - 121.8) / 3.5);
    out.push({ spec: CAST.gaunt, opts: {
      x: lerp(1060, 650, enter), y: 1540, scale: 1.05,
      facing: -1, walkPhase: t < 125.3 ? t * 4.2 : undefined,
      mood: "gaunt", talking,
      opacity: t > 142 ? 0.98 : 1,
    }});
    // Артём уходит к складу и камерам, затем выглядывает из-за угла
    if (t < 136.8) {
      out.push({ spec: CAST.artem, opts: {
        x: t < 132.5 ? 330 : lerp(330, 120, clamp((t - 132.5) / 4)),
        y: 1560, scale: 1.08, facing: 1,
        walkPhase: t > 132.5 && t < 136.5 ? t * 5 : undefined,
        mood: "nervous", talking,
      }});
    } else if (t >= 140.4 && t < 148.2) {
      out.push({ spec: CAST.artem, opts: {
        x: 130, y: 1560, scale: 1.02, facing: 1,
        lean: 0.14, mood: "shock", talking, opacity: 0.96,
      }});
    }
  }
  return out;
}

const CUE_PALE = 103.14;
const CUE_FINALE = 170.2;
