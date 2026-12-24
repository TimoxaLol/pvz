// Scene / cue timings in seconds, aligned to the word-timed narration
// (roger[0:72.40] + jack[0:7.1575] + roger[77.90:end] => 175.14s).
export const FPS = 30;
export const TOTAL_SECONDS = 180;
export const TOTAL = TOTAL_SECONDS * FPS;

export const CUE = {
  arrival: 17.08,
  gazelleArrive: 26.61,
  stopwatchIn: 37.50,
  stopwatchTap: 39.44,
  gazelleLeave: 45.60,
  interior: 51.25,
  pyotrEnter: 63.36,
  pyotrLean: 69.55,
  pyotrWhisper: 72.40, // Jack voice, 7.1575s
  pyotrLeave: 79.56,
  facelessEnter: 84.00,
  artemPale: 103.14,
  facelessLook: 112.99,
  facelessLeave: 117.90,
  gauntEnter: 122.00,
  cctv: 137.00,
  peekCorner: 142.10,
  mapReveal: 148.00,
  twoAm: 159.48,
  finale: 170.20,
};

export const SFX: { at: number; file: string; volume: number }[] = [
  { at: 2.0, file: "sfx/open-1.wav", volume: 0.35 },
  { at: CUE.arrival - 0.4, file: "sfx/drop-1.wav", volume: 0.4 },
  { at: CUE.gazelleArrive - 0.5, file: "sfx/impact-soft-1.wav", volume: 0.55 },
  { at: 29.25, file: "sfx/drop-2.wav", volume: 0.45 },
  { at: 32.8, file: "sfx/click-soft-2.wav", volume: 0.4 },
  { at: CUE.stopwatchTap, file: "sfx/click-firm-1.wav", volume: 0.75 },
  { at: CUE.gazelleLeave + 0.3, file: "sfx/whoosh-2.wav", volume: 0.6 },
  { at: CUE.interior, file: "sfx/open-2.wav", volume: 0.4 },
  { at: 56.1, file: "sfx/tick-1.wav", volume: 0.3 },
  { at: 57.3, file: "sfx/tick-2.wav", volume: 0.3 },
  { at: 58.5, file: "sfx/tick-1.wav", volume: 0.3 },
  { at: CUE.pyotrEnter, file: "sfx/open-1.wav", volume: 0.4 },
  { at: CUE.pyotrWhisper, file: "sfx/click-soft-1.wav", volume: 0.25 },
  { at: CUE.pyotrLeave, file: "sfx/close-1.wav", volume: 0.4 },
  { at: CUE.facelessEnter, file: "sfx/impact-3.wav", volume: 0.65 },
  { at: CUE.facelessLook, file: "sfx/impact-soft-2.wav", volume: 0.5 },
  { at: CUE.facelessLeave, file: "sfx/close-2.wav", volume: 0.45 },
  { at: CUE.gauntEnter, file: "sfx/open-1.wav", volume: 0.4 },
  { at: CUE.cctv, file: "sfx/toggle-on.wav", volume: 0.45 },
  { at: CUE.peekCorner, file: "sfx/impact-soft-1.wav", volume: 0.5 },
  { at: CUE.mapReveal, file: "sfx/error.wav", volume: 0.55 },
  { at: CUE.twoAm, file: "sfx/tick-1.wav", volume: 0.5 },
  { at: CUE.finale, file: "sfx/impact-1.wav", volume: 0.65 },
  { at: CUE.finale + 1.6, file: "sfx/select-1.wav", volume: 0.35 },
  { at: CUE.finale + 2.5, file: "sfx/select-2.wav", volume: 0.35 },
];
