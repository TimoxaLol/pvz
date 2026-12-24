// 2D toon-bean characters in the animation-engine style:
// ink outline, rim light, planted feet, expressive faces, frame-deterministic.

export type Mood = "neutral" | "smile" | "nervous" | "pale" | "shock" | "whisper" | "blank" | "gaunt";

export interface ActorSpec {
  id: string;
  skin: string;
  body: string;
  trim: string;
  hair: string;
  hat?: string;
  cheek: string;
  rim: string;
  ratio: number; // head width / height (~1.07)
  height: number; // px at scale 1
  mood: Mood;
}

const INK = "#0b0a12";

export const CAST: Record<string, ActorSpec> = {
  artem: {
    id: "artem", skin: "#f6cfae", body: "#3e6fa8", trim: "#27486f", hair: "#1d1a26",
    cheek: "#e88b7c", rim: "#ffd08a", ratio: 1.06, height: 430, mood: "neutral",
  },
  courier: {
    id: "courier", skin: "#e8b992", body: "#e8862d", trim: "#22456b", hair: "#201c1a",
    hat: "#22456b", cheek: "#d97a6c", rim: "#ffd08a", ratio: 1.05, height: 420, mood: "smile",
  },
  pyotr: {
    id: "pyotr", skin: "#e5c3a8", body: "#5f6b62", trim: "#3d463f", hair: "#544f4b",
    hat: "#424c45", cheek: "#c58476", rim: "#b9e2ff", ratio: 1.08, height: 415, mood: "whisper",
  },
  faceless: {
    id: "faceless", skin: "#d8d8dc", body: "#15151d", trim: "#0a0a10", hair: "#0f0f16",
    cheek: "#a8a8b2", rim: "#9fd8ff", ratio: 0.96, height: 510, mood: "blank",
  },
  gaunt: {
    id: "gaunt", skin: "#c8cdb8", body: "#4a4b55", trim: "#2f3038", hair: "#33343b",
    cheek: "#8f9b84", rim: "#c7e7ff", ratio: 0.88, height: 450, mood: "gaunt",
  },
};

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

export interface DrawOpts {
  x: number; // screen x of feet center
  y: number; // screen y of ground
  scale?: number;
  facing?: 1 | -1; // 1 = faces right, -1 = faces left
  walkPhase?: number; // radians; undefined = planted
  mood?: Mood;
  talking?: number; // 0..1 mouth open
  lean?: number; // radians
  bob?: number; // px vertical bob
  opacity?: number;
}

/** Draw one bean character with ink outline, rim light and contact shadow. */
export function drawActor(g: CanvasRenderingContext2D, spec: ActorSpec, o: DrawOpts) {
  const s = o.scale ?? 1;
  const face = o.facing ?? 1;
  const mood = o.mood ?? spec.mood;
  g.save();
  g.globalAlpha *= o.opacity ?? 1;
  g.translate(o.x, o.y + (o.bob ?? 0));
  g.scale(s * face, s);
  g.rotate(o.lean ?? 0);

  const H = spec.height;
  const headH = H * 0.34;
  const headW = headH * spec.ratio;
  const bodyH = H * 0.48;
  const bodyW = headW * 1.08;
  const footY = 0;
  const bodyTop = -bodyH - H * 0.055;
  const headCY = bodyTop - headH * 0.48;
  const stride = o.walkPhase === undefined ? 0 : Math.sin(o.walkPhase) * H * 0.075;
  const liftL = o.walkPhase === undefined ? 0 : Math.max(0, Math.cos(o.walkPhase)) * H * 0.035;
  const liftR = o.walkPhase === undefined ? 0 : Math.max(0, -Math.cos(o.walkPhase)) * H * 0.035;

  // planted contact shadow (stays with the feet)
  g.save();
  g.fillStyle = "rgba(4,8,18,0.42)";
  g.beginPath();
  g.ellipse(0, footY + 6, bodyW * 0.62, H * 0.035, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // legs & boots
  const legW = bodyW * 0.24;
  const legH = H * 0.14;
  for (const [dx, lift] of [[-bodyW * 0.23, liftL], [bodyW * 0.23, liftR]] as [number, number][]) {
    g.save();
    g.translate(dx + (o.walkPhase === undefined ? 0 : stride * (dx < 0 ? 1 : -1) * 0.5), -legH - lift);
    roundRect(g, -legW / 2, -legH * 0.35, legW, legH * 1.35, legW * 0.45);
    g.fillStyle = spec.trim; g.fill();
    g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    // boot
    roundRect(g, -legW * 0.6, legH * 0.72, legW * 1.55, legH * 0.42, legW * 0.2);
    g.fillStyle = "#1c1b24"; g.fill(); g.stroke();
    g.restore();
  }

  // body (bean capsule)
  g.save();
  roundRect(g, -bodyW / 2, bodyTop, bodyW, bodyH, bodyW * 0.42);
  const bg = g.createLinearGradient(-bodyW / 2, 0, bodyW / 2, 0);
  bg.addColorStop(0, spec.trim);
  bg.addColorStop(0.42, spec.body);
  bg.addColorStop(0.88, spec.body);
  bg.addColorStop(1, spec.rim);
  g.fillStyle = bg; g.fill();
  g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  // rim edge (>= 20% brighter than cheek beside it)
  g.beginPath();
  g.moveTo(bodyW * 0.45, bodyTop + bodyH * 0.18);
  g.quadraticCurveTo(bodyW * 0.5, bodyTop + bodyH * 0.5, bodyW * 0.42, bodyTop + bodyH * 0.8);
  g.strokeStyle = spec.rim; g.lineWidth = 5; g.globalAlpha = 0.9; g.stroke();
  g.restore();

  // arms
  const armW = bodyW * 0.19;
  const swing = o.walkPhase === undefined ? 0 : Math.sin(o.walkPhase) * 0.32;
  for (const side of [-1, 1]) {
    g.save();
    g.translate(side * bodyW * 0.46, bodyTop + bodyH * 0.2);
    g.rotate(side * (0.16 + swing * side));
    roundRect(g, -armW / 2, 0, armW, bodyH * 0.58, armW * 0.5);
    g.fillStyle = spec.body; g.fill();
    g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(0, bodyH * 0.58, armW * 0.55, 0, Math.PI * 2);
    g.fillStyle = spec.skin; g.fill(); g.stroke();
    g.restore();
  }

  // head
  g.save();
  g.translate(0, headCY);
  const rx = headW / 2, ry = headH / 2;
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  const hg = g.createLinearGradient(-rx, -ry, rx, ry);
  hg.addColorStop(0, spec.skin);
  hg.addColorStop(0.7, spec.skin);
  hg.addColorStop(1, spec.rim);
  g.fillStyle = hg; g.fill();
  g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  // bright rim arc
  g.beginPath(); g.ellipse(0, 0, rx - 3, ry - 3, 0, -0.8, 0.55);
  g.strokeStyle = spec.rim; g.lineWidth = 6; g.stroke();

  // hair / hat
  if (spec.hat) {
    g.beginPath();
    g.ellipse(0, -ry * 0.62, rx * 1.09, ry * 0.22, 0, 0, Math.PI * 2);
    g.fillStyle = spec.hat; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.beginPath();
    g.ellipse(0, -ry * 0.82, rx * 0.86, ry * 0.42, 0, Math.PI, Math.PI * 2);
    g.fillStyle = spec.hat; g.fill(); g.stroke();
  } else if (mood !== "blank" && mood !== "gaunt") {
    g.beginPath();
    g.moveTo(-rx * 0.94, -ry * 0.18);
    g.quadraticCurveTo(-rx * 0.6, -ry * 1.28, 0, -ry * 1.05);
    g.quadraticCurveTo(rx * 0.7, -ry * 1.3, rx * 0.96, -ry * 0.15);
    g.quadraticCurveTo(rx * 0.5, -ry * 0.55, 0, -ry * 0.45);
    g.quadraticCurveTo(-rx * 0.45, -ry * 0.52, -rx * 0.94, -ry * 0.18);
    g.fillStyle = spec.hair; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  } else if (mood === "gaunt") {
    g.beginPath();
    g.moveTo(-rx * 0.9, -ry * 0.35);
    g.quadraticCurveTo(0, -ry * 1.22, rx * 0.9, -ry * 0.35);
    g.quadraticCurveTo(0, -ry * 0.62, -rx * 0.9, -ry * 0.35);
    g.fillStyle = spec.hair; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  }

  // face
  if (mood === "blank") {
    // no eyes, no mouth: smooth blank face with a cold vertical sheen
    g.beginPath();
    g.ellipse(rx * 0.12, 0, rx * 0.24, ry * 0.72, 0.1, 0, Math.PI * 2);
    g.fillStyle = "rgba(159,216,255,0.16)"; g.fill();
  } else {
    const eyeX = rx * 0.34, eyeY = -ry * 0.02;
    const eyeRy = mood === "shock" ? ry * 0.19 : mood === "nervous" || mood === "pale" ? ry * 0.14 : ry * 0.11;
    for (const side of [-1, 1]) {
      g.beginPath(); g.ellipse(side * eyeX, eyeY, rx * 0.075, eyeRy, 0, 0, Math.PI * 2);
      g.fillStyle = INK; g.fill();
      g.beginPath(); g.arc(side * eyeX - 2, eyeY - eyeRy * 0.35, Math.max(1.5, rx * 0.025), 0, Math.PI * 2);
      g.fillStyle = "#ffffff"; g.fill();
    }
    // cheeks
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(side * rx * 0.58, ry * 0.27, rx * 0.13, ry * 0.08, 0, 0, Math.PI * 2);
      g.fillStyle = mood === "pale" || mood === "gaunt" ? "rgba(90,100,110,0.25)" : spec.cheek;
      g.globalAlpha *= 0.65; g.fill(); g.globalAlpha /= 0.65;
    }
    // brows
    if (mood === "nervous" || mood === "shock" || mood === "pale") {
      g.strokeStyle = INK; g.lineWidth = 3.5;
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(side * eyeX - rx * 0.13, eyeY - ry * 0.3);
        g.lineTo(side * eyeX + rx * 0.12, eyeY - ry * (mood === "shock" ? 0.44 : 0.24));
        g.stroke();
      }
    }
    // mouth
    const open = o.talking ?? 0;
    g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 3.5;
    if (mood === "whisper") {
      g.beginPath(); g.arc(rx * 0.05, ry * 0.52, rx * 0.07 + open * 3, 0, Math.PI * 2); g.fill();
    } else if (open > 0.12) {
      g.beginPath(); g.ellipse(0, ry * 0.52, rx * 0.14, ry * (0.06 + 0.11 * open), 0, 0, Math.PI * 2); g.fill();
    } else if (mood === "smile") {
      g.beginPath(); g.arc(0, ry * 0.42, rx * 0.18, 0.15, Math.PI - 0.15); g.stroke();
    } else if (mood === "nervous" || mood === "shock" || mood === "pale" || mood === "gaunt") {
      g.beginPath(); g.ellipse(0, ry * 0.54, rx * 0.1, ry * 0.05, 0, 0, Math.PI * 2); g.stroke();
    } else {
      g.beginPath(); g.moveTo(-rx * 0.12, ry * 0.52); g.lineTo(rx * 0.12, ry * 0.52); g.stroke();
    }
    if (mood === "gaunt") {
      // sunken cheeks / hollow eyes
      g.strokeStyle = "rgba(30,35,30,0.55)"; g.lineWidth = 3;
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(side * rx * 0.62, ry * 0.04);
        g.quadraticCurveTo(side * rx * 0.38, ry * 0.35, side * rx * 0.58, ry * 0.55);
        g.stroke();
      }
    }
  }
  g.restore();
  g.restore();
}
