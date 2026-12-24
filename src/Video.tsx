import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { render3d } from "./scene3d";
import { drawActor } from "./characters";
import { actorsAt } from "./stage";
import { Captions } from "./captions";
import { FilmLook, ShiftHud, Stopwatch, CctvOverlay, PeekCorner, MapReveal, Finale } from "./overlays";
import { FPS, TOTAL, CUE, SFX } from "./timing";
import words from "./words.json";

const W = 1080, H = 1920;
const W3D = 540, H3D = 960;

const Backdrop3D: React.FC<{ t: number }> = ({ t }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (ref.current) render3d(ref.current, t);
  }, [t]);
  return <canvas ref={ref} width={W3D} height={H3D} style={{ width: "100%", height: "100%", display: "block" }} />;
};

const Actors2D: React.FC<{ t: number }> = ({ t }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, W, H);
    const speaking = (words as { w: string; s: number; e: number }[]).some((w) => t >= w.s && t <= w.e) ? 0.75 : 0;
    for (const p of actorsAt(t, speaking)) drawActor(g, p.spec, p.opts);
  }, [t]);
  return <canvas ref={ref} width={W} height={H} style={{ width: "100%", height: "100%", display: "block" }} />;
};

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const dark = t >= CUE.finale;

  return (
    <AbsoluteFill style={{ backgroundColor: "#070d18" }}>
      {!dark && <Backdrop3D t={t} />}
      {!dark && <Actors2D t={t} />}
      {!dark && <FilmLook />}
      <ShiftHud t={t} />
      <Stopwatch t={t} />
      <CctvOverlay t={t} />
      <PeekCorner t={t} />
      <MapReveal t={t} />
      {!dark && <Captions t={t} bottom={200} />}

      {/* Spliced narration: Roger intro + Jack's whisper + Roger rest (word timings match) */}
      <Audio src={staticFile("roger_a.mp3")} />
      <Sequence from={Math.round(72.40 * FPS)} name="Pyotr whisper">
        <Audio src={staticFile("voice_jack.mp3")} volume={1.05} />
      </Sequence>
      <Sequence from={Math.round((72.40 + 7.1575) * FPS)} name="Roger part 2">
        <Audio src={staticFile("roger_b.mp3")} />
      </Sequence>
      <Audio src={staticFile("music_bed.mp3")} volume={0.22} />

      {SFX.map((c, i) => (
        <Sequence key={i} from={Math.round(c.at * FPS)} name={`sfx ${c.file}`}>
          <Audio src={staticFile(c.file)} volume={c.volume} />
        </Sequence>
      ))}

      <Finale t={t} start={CUE.finale} />
    </AbsoluteFill>
  );
};
