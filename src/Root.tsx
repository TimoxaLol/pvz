import React from "react";
import { Composition } from "remotion";
import { Video, TOTAL } from "./Video";

export const Root: React.FC = () => <>
  <Composition id="Video" component={Video} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
  {/* Сегмент для параллельного рендера на нескольких репозиториях GitHub Actions.
      fromFrame/toFrame сдвигают все шоты, субтитры и дорожки так, что сегменты
      склеиваются покадрово и посэмплово без швов. */}
  <Composition id="Segment" component={Video} durationInFrames={TOTAL} fps={30} width={1080} height={1920}
    defaultProps={{ fromFrame: 0, toFrame: TOTAL, noAudio: false }}
    calculateMetadata={({ props }) => {
      const from = Math.max(0, Math.min(TOTAL, Number((props as any).fromFrame ?? 0)));
      const to = Math.max(from + 1, Math.min(TOTAL, Number((props as any).toFrame ?? TOTAL)));
      return { durationInFrames: to - from };
    }} />
</>;
