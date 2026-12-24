import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";

const { fontFamily } = loadFont("normal", { weights: ["700", "900"], subsets: ["latin", "cyrillic"] });

export const FilmLook: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {/* cold cinematic vignette */}
    <div style={{
      position: "absolute", inset: 0,
      background: "radial-gradient(ellipse at 50% 46%, transparent 42%, rgba(3,7,16,0.72) 100%)",
    }} />
    {/* subtle blue night grade */}
    <div style={{ position: "absolute", inset: 0, background: "rgba(12,26,52,0.12)", mixBlendMode: "multiply" }} />
  </AbsoluteFill>
);

export const ShiftHud: React.FC<{ t: number }> = ({ t }) => {
  const intro = t < 20;
  const twoAm = t >= 159.4 && t < 170.2;
  if (!intro && !twoAm) return null;
  const op = intro
    ? interpolate(t, [0, 0.8, 18, 20], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : interpolate(t, [159.4, 160.2, 169, 170.2], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (twoAm) {
    return (
      <AbsoluteFill style={{ opacity: op, padding: "80px 56px", pointerEvents: "none", fontFamily }}>
        <div style={{
          alignSelf: "flex-end",
          background: "rgba(8,16,30,0.78)", border: "3px solid #ffb454", borderRadius: 18,
          padding: "14px 28px", color: "#ffd18a", fontWeight: 900, fontSize: 44,
        }}>02:00 · до утра 4 часа</div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ opacity: op, padding: "70px 56px", pointerEvents: "none", fontFamily }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{
          background: "rgba(8,16,30,0.72)", border: "3px solid #ffb454", borderRadius: 18,
          padding: "14px 24px", color: "#ffd18a", fontWeight: 900, fontSize: 34, letterSpacing: 1,
        }}>
          НОЧНАЯ СМЕНА · 22:00–06:00
        </div>
        <div style={{
          background: "rgba(8,16,30,0.72)", border: "3px solid #7bd8c0", borderRadius: 18,
          padding: "14px 24px", color: "#a7f0dc", fontWeight: 900, fontSize: 36,
        }}>
          10 000 ₽
        </div>
      </div>
      <div style={{
        position: "absolute", right: 56, bottom: 430,
        color: "#dce8f8", fontWeight: 900, fontSize: 74,
        textShadow: "0 5px 0 #0b0a12",
      }}>22:00</div>
    </AbsoluteFill>
  );
};

/** Big stopwatch in frame: courier starts it with his finger. */
export const Stopwatch: React.FC<{ t: number }> = ({ t }) => {
  if (t < 37.3 || t > 43.6) return null;
  const started = Math.max(0, t - 39.44);
  const op = interpolate(t, [37.3, 38, 42.6, 43.6], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const scale = interpolate(t, [37.3, 38.5], [0.8, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: op, justifyContent: "center", alignItems: "center", pointerEvents: "none", fontFamily }}>
      <div style={{ transform: `scale(${scale}) translateY(110px)`, position: "relative" }}>
        <svg width="420" height="420" viewBox="0 0 420 420">
          <circle cx="210" cy="210" r="184" fill="#101722" stroke="#dce6f2" strokeWidth="14" />
          <circle cx="210" cy="210" r="160" fill="#182236" stroke="#ffb454" strokeWidth="4" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
            return <line key={i} x1={210 + Math.cos(a) * 132} y1={210 + Math.sin(a) * 132}
              x2={210 + Math.cos(a) * 152} y2={210 + Math.sin(a) * 152} stroke="#e6eef8" strokeWidth="6" />;
          })}
          <line x1="210" y1="210" x2={210 + Math.sin(started * 0.65) * 128} y2={210 - Math.cos(started * 0.65) * 128}
            stroke="#ffb454" strokeWidth="9" strokeLinecap="round" />
          <circle cx="210" cy="210" r="12" fill="#ffb454" />
          <rect x="186" y="4" width="48" height="22" rx="8" fill="#dce6f2" />
        </svg>
        <div style={{
          position: "absolute", right: 40, bottom: 70,
          color: "#f3f5f8", fontWeight: 900, fontSize: 56, textShadow: "0 4px 0 #0b0a12",
        }}>{started.toFixed(1)} с</div>
        {/* courier's finger tapping the button at 39.44s */}
        {t > 38.6 && t < 40.6 && (
          <div style={{
            position: "absolute", top: -26, left: 184, width: 52, height: 96,
            background: "#e8b992", border: "5px solid #0b0a12", borderRadius: 28,
            transform: `rotate(-14deg) translateY(${interpolate(t, [38.6, 39.44, 40.6], [-70, 0, -60], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
          }} />
        )}
      </div>
    </AbsoluteFill>
  );
};

export const CctvOverlay: React.FC<{ t: number }> = ({ t }) => {
  if (t < 136.8 || t > 140.8) return null;
  const op = interpolate(t, [136.8, 137.4, 140.2, 140.8], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: op, justifyContent: "center", alignItems: "center", pointerEvents: "none", fontFamily }}>
      <div style={{
        width: 900, height: 560, border: "8px solid #182b34", borderRadius: 18,
        background: "repeating-linear-gradient(0deg, #0a1418 0 6px, #102027 6px 8px)",
        boxShadow: "0 0 80px rgba(123,216,192,0.18)", position: "relative", overflow: "hidden",
      }}>
        <div style={{ position: "absolute", left: 32, top: 24, color: "#7bd8c0", fontWeight: 900, fontSize: 40, fontFamily: "monospace" }}>
          КАМЕРА 01 · ПУСТО
        </div>
        <div style={{ position: "absolute", inset: 0, opacity: 0.12, background: "repeating-linear-gradient(0deg, transparent 0 3px, #b6ffe8 3px 4px)" }} />
        <div style={{
          position: "absolute", left: 60, top: 80, width: 780, height: 430,
          border: "3px dashed rgba(123,216,192,0.25)", display: "flex", alignItems: "center", justifyContent: "center",
          color: "rgba(123,216,192,0.55)", fontWeight: 900, fontSize: 54,
        }}>НИКОГО НЕТ</div>
      </div>
    </AbsoluteFill>
  );
};

export const MapReveal: React.FC<{ t: number }> = ({ t }) => {
  if (t < 147.8 || t > 159.5) return null;
  const op = interpolate(t, [147.8, 148.6, 158.4, 159.5], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const z = interpolate(t, [147.8, 158], [0.82, 1.08], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: op, justifyContent: "center", alignItems: "center", pointerEvents: "none", fontFamily }}>
      <div style={{
        transform: `scale(${z}) rotate(-2deg)`, width: 900, height: 700,
        background: "#d8cbb0", border: "18px solid #4b3a28", boxShadow: "0 20px 80px rgba(0,0,0,0.8)",
        position: "relative", overflow: "hidden",
      }}>
        <svg width="100%" height="100%" viewBox="0 0 864 664">
          <rect width="864" height="664" fill="#d8cbb0" />
          {Array.from({ length: 150 }).map((_, i) => {
            const x = 24 + ((i * 79) % 810), y = 24 + ((i * 151) % 600);
            return <polygon key={i} points={`${x},${y - 16} ${x - 12},${y + 12} ${x + 12},${y + 12}`} fill="#476146" opacity="0.9" />;
          })}
          <path d="M 110 600 C 280 490, 240 330, 470 210" stroke="#9a7850" strokeWidth="16" fill="none" strokeLinecap="round" />
          <rect x="455" y="150" width="82" height="66" fill="#2b1e17" stroke="#0b0a12" strokeWidth="5" />
          <polygon points="444,152 496,108 548,152" fill="#2b1e17" stroke="#0b0a12" strokeWidth="5" />
          <rect x="486" y="178" width="20" height="24" fill="#ffb454" />
          <circle cx="496" cy="190" r={interpolate(t, [150.8, 158], [48, 90], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
            fill="none" stroke="#c02626" strokeWidth="7" opacity="0.8" />
        </svg>
        <div style={{
          position: "absolute", bottom: 42, width: "100%", textAlign: "center",
          color: "#1a120c", fontWeight: 900, fontSize: 50, letterSpacing: 1,
        }}>Там сидит СМОТРИТЕЛЬ</div>
      </div>
    </AbsoluteFill>
  );
};

/** Dark warehouse corner in the foreground as Артём peeks out at the motionless client. */
export const PeekCorner: React.FC<{ t: number }> = ({ t }) => {
  if (t < 140.4 || t > 148.2) return null;
  const op = interpolate(t, [140.4, 141.4, 147.2, 148.2], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shift = interpolate(t, [140.4, 143.5], [80, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ opacity: op, pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: -20 - shift, top: 0, bottom: 0, width: 340,
        background: "linear-gradient(90deg, #05080f 0%, #0b111d 72%, rgba(11,17,29,0) 100%)",
        borderRight: "10px solid #060910",
        boxShadow: "30px 0 70px rgba(0,0,0,0.6)",
      }} />
    </AbsoluteFill>
  );
};

export const Finale: React.FC<{ t: number; start: number }> = ({ t, start }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (t < start) return null;
  const local = t - start;
  const op = interpolate(local, [0, 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const q = spring({ frame: Math.max(0, frame - Math.round(start * fps)), fps, config: { damping: 14, stiffness: 90 } });
  const a = spring({ frame: Math.max(0, frame - Math.round((start + 1.6) * fps)), fps, config: { damping: 14, stiffness: 90 } });
  const b = spring({ frame: Math.max(0, frame - Math.round((start + 2.5) * fps)), fps, config: { damping: 14, stiffness: 90 } });
  return (
    <AbsoluteFill style={{ background: "#030408", opacity: op, justifyContent: "center", alignItems: "center", fontFamily, padding: 60 }}>
      <div style={{
        color: "#f3f5f8", fontWeight: 900, fontSize: 84, textAlign: "center",
        transform: `translateY(${(1 - q) * 45}px)`, textShadow: "0 8px 30px rgba(0,0,0,0.9)",
      }}>Что будешь делать?</div>
      <div style={{ height: 90 }} />
      <div style={{
        width: 880, padding: "32px 36px", borderRadius: 22,
        border: "4px solid #ffb454", background: "rgba(255,180,84,0.10)",
        color: "#ffd18a", fontWeight: 900, fontSize: 46, textAlign: "center",
        transform: `translateY(${(1 - a) * 35}px)`,
      }}>Отдашь заказ</div>
      <div style={{ height: 32 }} />
      <div style={{
        width: 880, padding: "32px 36px", borderRadius: 22,
        border: "4px solid #7bd8c0", background: "rgba(123,216,192,0.10)",
        color: "#b9f5e4", fontWeight: 900, fontSize: 44, textAlign: "center",
        transform: `translateY(${(1 - b) * 35}px)`,
      }}>Уйдёшь из ПВЗ к старому леснику в лесу</div>
      <div style={{ position: "absolute", bottom: 110, color: "#7f8ba0", fontWeight: 700, fontSize: 32 }}>
        Часть 1 · 22:00 — 02:00
      </div>
    </AbsoluteFill>
  );
};
