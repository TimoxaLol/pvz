import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import words from "./words.json";

const { fontFamily } = loadFont("normal", { weights: ["800", "900"], subsets: ["latin", "cyrillic"] });

export interface Word { w: string; s: number; e: number }

// Group word timings into short caption phrases (<= 7 words, split on pauses).
export function buildGroups(list: Word[]): Word[][] {
  const out: Word[][] = [];
  let cur: Word[] = [];
  for (const w of list) {
    const gap = cur.length ? w.s - cur[cur.length - 1].e : 0;
    if (cur.length && (gap > 0.42 || cur.length >= 7)) { out.push(cur); cur = []; }
    cur.push(w);
  }
  if (cur.length) out.push(cur);
  return out;
}

const GROUPS = buildGroups(words as Word[]);

export const Captions: React.FC<{ t: number; bottom?: number }> = ({ t, bottom = 250 }) => {
  let idx = -1;
  for (let i = 0; i < GROUPS.length; i++) {
    const g = GROUPS[i];
    const next = GROUPS[i + 1];
    if (t >= g[0].s - 0.05 && t < (next ? next[0].s - 0.05 : g[g.length - 1].e + 0.8)) { idx = i; break; }
  }
  if (idx < 0) return null;
  const g = GROUPS[idx];
  const enter = interpolate(t, [g[0].s - 0.05, g[0].s + 0.08], [0.86, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: bottom, pointerEvents: "none" }}>
      <div style={{
        display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline",
        gap: "0 18px", maxWidth: 940, fontFamily, fontWeight: 900, fontSize: 68, lineHeight: 1.14,
        textAlign: "center", transform: `scale(${enter})`,
      }}>
        {g.map((w, i) => {
          const active = t >= w.s - 0.02 && t <= w.e + 0.04;
          return (
            <span key={i} style={{
              color: active ? "#ffc266" : "#f3f5f8",
              WebkitTextStroke: "5px #0b0a12",
              paintOrder: "stroke fill",
              textShadow: "0 6px 0 #0b0a12, 0 12px 28px rgba(0,0,0,0.7)",
              transform: active ? "scale(1.07) translateY(-4px)" : "scale(1)",
              display: "inline-block",
            }}>{w.w}</span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
