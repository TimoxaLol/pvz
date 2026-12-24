// Детализированный реквизит ночного ПВЗ «Werty»: текстурированные материалы, скруглённые формы,
// реальные крепления/опоры (ничего не висит в воздухе), мягкие тени и практический свет.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Box, Sign, Clock, canvasTex, useCanvasTex, useSec } from "./kit";
import type { V3 } from "./kit";

// мягкая скруглённая деталь (без мультяшной обводки рёбер)
export const RoundedBox: React.FC<{ p: V3; s: V3; c: string; r?: number; rot?: V3; metal?: number; rough?: number;
  e?: string; ei?: number; map?: THREE.Texture | null; shadow?: boolean }> =
  ({ p, s, c, r = 0.04, rot = [0, 0, 0], metal = 0.05, rough = 0.6, e = "#000", ei = 0, map = null, shadow = true }) => {
    const geo = useMemo(() => new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.min(r, Math.min(...s) * 0.4)), [s[0], s[1], s[2], r]);
    return <mesh position={p} rotation={rot} geometry={geo} castShadow={shadow} receiveShadow>
      <meshStandardMaterial color={c} roughness={rough} metalness={metal} emissive={e} emissiveIntensity={ei} map={map} />
    </mesh>;
  };

// ---------- процедурные текстуры ----------
const noiseTex = (base: string, grain: string, seed = 7) => canvasTex(256, 256, (g) => {
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    g.fillStyle = `rgba(${grain},${(rnd() * 0.14).toFixed(3)})`;
    g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 3);
  }
});

const corrugatedTex = () => canvasTex(512, 512, (g) => {
  g.fillStyle = "#3b4d60"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 16) {
    const gr = g.createLinearGradient(x, 0, x + 16, 0);
    gr.addColorStop(0, "#26384a"); gr.addColorStop(0.45, "#4a5e73"); gr.addColorStop(1, "#2d4053");
    g.fillStyle = gr; g.fillRect(x, 0, 16, 512);
  }
  g.fillStyle = "rgba(10,16,24,0.22)";
  for (let y = 96; y < 512; y += 160) g.fillRect(0, y, 512, 3);
});

const makeFloorTex = () => canvasTex(512, 512, (g) => {
  g.fillStyle = "#4c5662"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) for (let x = 0; x < 512; x += 128) {
    const v = ((x * 7 + y * 13) % 9) * 2;
    g.fillStyle = `rgb(${72 + v},${82 + v},${94 + v})`;
    g.fillRect(x + 2, y + 2, 124, 124);
  }
  g.strokeStyle = "rgba(16,22,30,0.55)"; g.lineWidth = 3;
  for (let i = 0; i <= 512; i += 128) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
  }
  // потёртости и следы от обуви
  let s = 991; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(22,28,36,${(rnd() * 0.1).toFixed(3)})`;
    g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 4 + rnd() * 18, 2 + rnd() * 6, rnd() * 3, 0, Math.PI * 2); g.fill();
  }
});

const parcelTex = (labelText: string) => canvasTex(256, 256, (g) => {
  g.fillStyle = "#c79b68"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(90,60,30,0.14)";
  for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 256, 1);
  g.fillStyle = "#e6d6b6"; g.fillRect(114, 0, 28, 256);           // скотч
  g.fillStyle = "#f7f4ea"; g.fillRect(24, 150, 86, 64);           // наклейка
  g.fillStyle = "#222"; g.font = "900 17px Arial"; g.fillText(labelText, 30, 173);
  for (let i = 0; i < 26; i++) { const w = (i * 7) % 3 ? 2 : 4; g.fillRect(30 + i * 2.7, 180, w, 26); }
  g.strokeStyle = "rgba(80,52,28,0.4)"; g.lineWidth = 3; g.strokeRect(2, 2, 252, 252);
});

const makeMapTex = () => canvasTex(640, 800, (g) => {
  g.fillStyle = "#e8dec2"; g.fillRect(0, 0, 640, 800);
  g.strokeStyle = "rgba(90,80,55,0.2)"; g.lineWidth = 2;
  for (let i = 0; i < 640; i += 40) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 800); g.stroke(); }
  for (let i = 0; i < 800; i += 40) { g.beginPath(); g.moveTo(0, i); g.lineTo(640, i); g.stroke(); }
  // лес: плотные посадки
  let s = 77; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * 620, y = rnd() * 760, h = 10 + rnd() * 9;
    g.fillStyle = i % 3 ? "#72896a" : "#5c755a";
    g.beginPath(); g.moveTo(x, y - h); g.lineTo(x - h * 0.7, y + h * 0.7); g.lineTo(x + h * 0.7, y + h * 0.7); g.closePath(); g.fill();
  }
  g.strokeStyle = "#5a4d3c"; g.lineWidth = 24; g.lineCap = "round";
  g.beginPath(); g.moveTo(320, 780); g.bezierCurveTo(300, 560, 350, 420, 320, 240); g.stroke();
  g.strokeStyle = "#b7aa8e"; g.lineWidth = 2; g.setLineDash([12, 14]);
  g.beginPath(); g.moveTo(320, 780); g.bezierCurveTo(300, 560, 350, 420, 320, 240); g.stroke(); g.setLineDash([]);
  g.fillStyle = "#d44533"; g.beginPath(); g.arc(320, 470, 15, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#241c16"; g.font = "900 30px Arial, sans-serif"; g.textAlign = "left"; g.fillText("ПВЗ", 345, 480);
  g.fillStyle = "#2b211a"; g.fillRect(275, 128, 90, 70);
  g.beginPath(); g.moveTo(260, 132); g.lineTo(320, 86); g.lineTo(380, 132); g.closePath(); g.fill();
  g.fillStyle = "#ffd28a"; g.fillRect(306, 158, 26, 40);
  g.strokeStyle = "#b52c22"; g.lineWidth = 7; g.beginPath(); g.arc(320, 178, 95, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#241c16"; g.font = "900 38px Arial Black, Arial, sans-serif"; g.textAlign = "center";
  g.fillText("Там сидит", 320, 690);
  g.fillStyle = "#a82118"; g.font = "900 52px Arial Black, Arial, sans-serif"; g.fillText("СМОТРИТЕЛЬ", 320, 748);
});

const drawCctv = (g: CanvasRenderingContext2D, empty: boolean, sec: number) => {
  g.fillStyle = "#0b1718"; g.fillRect(0, 0, 512, 320);
  if (empty) {
    g.fillStyle = "#203133"; g.fillRect(0, 225, 512, 95);
    g.fillStyle = "#5d6d6c"; g.fillRect(120, 190, 272, 40);
    g.strokeStyle = "rgba(130,220,190,0.16)"; g.lineWidth = 2;
    for (let y = 0; y < 320; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    g.fillStyle = "#8ef0cf"; g.font = "900 32px Arial, sans-serif"; g.textAlign = "center"; g.fillText("ПУСТО", 256, 110);
  } else {
    g.fillStyle = "#2a3d3d"; g.fillRect(80, 140, 160, 120);
    g.fillStyle = "#8ef0cf"; g.font = "900 24px Arial, sans-serif"; g.textAlign = "left"; g.fillText("CAM 01", 18, 34);
  }
  g.fillStyle = "#a8ffdf"; g.font = "700 20px monospace"; g.textAlign = "left";
  g.fillText(`02:${String(Math.floor(sec / 60) % 60).padStart(2, "0")}:${String(Math.floor(sec) % 60).padStart(2, "0")}`, 18, 298);
  g.fillStyle = "#ff4d4d"; g.beginPath(); g.arc(485, 28, 8, 0, Math.PI * 2); g.fill();
};

const drawStopwatch = (g: CanvasRenderingContext2D, sec: number) => {
  g.fillStyle = "#f4f1e6"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#1b1f26"; g.lineWidth = 12; g.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30;
    g.lineWidth = i % 5 ? 2 : 5; g.beginPath();
    g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96);
    g.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); g.stroke();
  }
  g.fillStyle = "#1b1f26"; g.font = "900 34px monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(`${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec) % 60).padStart(2, "0")}`, 128, 92);
  g.font = "700 17px Arial"; g.fillText("СЕКУНДОМЕР", 128, 178);
  const a = (sec * Math.PI) / 30;
  g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128);
  g.lineTo(128 + Math.sin(a) * 90, 128 - Math.cos(a) * 90); g.stroke();
  g.fillStyle = "#d63a2b"; g.beginPath(); g.arc(128, 128, 8, 0, Math.PI * 2); g.fill();
};

// ---------- реквизит с реальными деталями ----------
export const Parcel: React.FC<{ p: V3; s?: V3; code?: string }> = ({ p, s = [0.42, 0.3, 0.4], code = "W-042" }) => {
  const tex = useMemo(() => parcelTex(code), [code]);
  return <group position={p}>
    <RoundedBox p={[0, 0, 0]} s={s} c="#c79b68" r={0.018} rough={0.88} map={tex} />
    <mesh position={[0, s[1] / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.055, s[2]]} /><meshStandardMaterial color="#eee2ca" roughness={0.35} />
    </mesh>
  </group>;
};

export const Asphalt: React.FC<{ wet?: boolean }> = ({ wet = true }) => {
  const tex = useMemo(() => noiseTex("#202a36", "160,180,210", 13), []);
  return (<>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[36, 36]} />
      <meshStandardMaterial map={tex} roughness={wet ? 0.42 : 0.88} metalness={wet ? 0.12 : 0} color="#c8d5e4" />
    </mesh>
    {/* мокрые лужи с отражением света вывески */}
    {[[-3.1, 2.8, 1.4], [1.9, 5.4, 1.8], [-1.6, 8.0, 1.2], [2.7, 1.4, 0.9]].map(([x, z, w], i) => (
      <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.006, z]} receiveShadow>
        <circleGeometry args={[w * 0.5, 24]} />
        <meshStandardMaterial color="#3e5970" roughness={0.06} metalness={0.65} transparent opacity={0.72} />
      </mesh>
    ))}
    {/* асфальтовая дорога в лес + разметка */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 5]} receiveShadow>
      <planeGeometry args={[3.6, 26]} />
      <meshStandardMaterial color="#1a2330" roughness={0.3} metalness={0.2} />
    </mesh>
    {[1.5, 4.5, 7.5, 10.5, 13.5].map((z) => (
      <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, z]}>
        <planeGeometry args={[0.1, 1.1]} /><meshStandardMaterial color="#b9b39a" emissive="#d8c88a" emissiveIntensity={0.12} />
      </mesh>
    ))}
    {/* неровные сугробы по краям дороги */}
    {[-2.3, 2.3].map((x) => [1, 3, 5, 7, 9, 11].map((z, i) => (
      <mesh key={x + "_" + z} position={[x + Math.sin(i) * 0.14, 0.06, z]} scale={[1.2, 0.5 + (i % 3) * 0.16, 1.4]} castShadow receiveShadow>
        <sphereGeometry args={[0.58, 10, 7]} /><meshStandardMaterial color="#9db1c8" roughness={0.95} />
      </mesh>
    )))}
  </>);
};

export const StreetLamp: React.FC<{ p?: V3 }> = ({ p = [2.4, 0, 3.4] }) => (
  <group position={p}>
    <mesh position={[0, 0.16, 0]} castShadow><cylinderGeometry args={[0.24, 0.28, 0.32, 10]} />
      <meshStandardMaterial color="#39434f" metalness={0.4} roughness={0.6} /></mesh>
    <mesh position={[0, 2.5, 0]} castShadow><cylinderGeometry args={[0.065, 0.11, 4.8, 10]} />
      <meshStandardMaterial color="#3d4854" metalness={0.55} roughness={0.45} /></mesh>
    {/* изогнутая консоль */}
    <mesh position={[-0.48, 4.9, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.045, 0.05, 1.05, 8]} /><meshStandardMaterial color="#3d4854" metalness={0.55} roughness={0.45} /></mesh>
    <RoundedBox p={[-0.98, 4.72, 0]} s={[0.46, 0.16, 0.3]} c="#303942" r={0.03} metal={0.4} />
    <mesh position={[-0.98, 4.62, 0]}><planeGeometry args={[0.36, 0.22]} />
      <meshBasicMaterial color={[2.3, 1.6, 0.85]} toneMapped={false} /></mesh>
    {/* мягкий конус света в мороси + световой круг на асфальте */}
    <mesh position={[-0.98, 2.3, 0]}>
      <coneGeometry args={[2.0, 4.6, 20, 1, true]} />
      <meshBasicMaterial color="#ffbe6a" transparent opacity={0.05} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.98, 0.01, 0]}>
      <circleGeometry args={[2.1, 24]} />
      <meshBasicMaterial color="#ffae5c" transparent opacity={0.08} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  </group>
);

export const Pine: React.FC<{ p: V3; h?: number }> = ({ p, h = 4 }) => {
  let s = Math.round((p[0] + 20) * 137 + (p[2] + 20) * 71);
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  return <group position={p} rotation={[0, rnd() * 6.28, 0]}>
    <mesh position={[0, h * 0.14, 0]} castShadow><cylinderGeometry args={[0.075, 0.13, h * 0.28, 8]} />
      <meshStandardMaterial color="#3b2c23" roughness={0.95} /></mesh>
    {[0, 1, 2, 3, 4].map((k) => (
      <group key={k} position={[0, h * (0.24 + k * 0.14), 0]} rotation={[rnd() * 0.08, rnd() * 6.28, rnd() * 0.08]}>
        <mesh castShadow receiveShadow>
          <coneGeometry args={[h * (0.3 - k * 0.045), h * 0.28, 9]} />
          <meshStandardMaterial color={k % 2 ? "#193532" : "#142b2a"} roughness={0.92} />
        </mesh>
        <mesh position={[0, h * 0.085, 0]}>
          <coneGeometry args={[h * (0.24 - k * 0.038), h * 0.06, 9]} />
          <meshStandardMaterial color="#a8bdd4" roughness={0.95} />
        </mesh>
      </group>
    ))}
  </group>;
};

export const Facade: React.FC<{ sec: number }> = ({ sec }) => {
  const corr = useMemo(() => corrugatedTex(), []);
  const glow = 0.88 + 0.04 * Math.sin(sec * 7);
  return (<>
    {/* корпус: цоколь + гофрированный металл + карниз */}
    <Box p={[0, 0.45, 0.4]} s={[8.4, 0.9, 4.6]} c="#39434e" line={false} />
    <mesh position={[0, 2.45, 1.62]} castShadow receiveShadow>
      <planeGeometry args={[8.4, 3.1]} /><meshStandardMaterial map={corr} roughness={0.7} metalness={0.25} side={THREE.DoubleSide} />
    </mesh>
    <Box p={[-4.2, 2.2, 0.4]} s={[0.3, 4.4, 4.6]} c="#2b3c4f" line={false} />
    <Box p={[4.2, 2.2, 0.4]} s={[0.3, 4.4, 4.6]} c="#2b3c4f" line={false} />
    <Box p={[0, 4.5, 0.4]} s={[8.8, 0.28, 4.9]} c="#1c2836" />
    <Box p={[0, 0.06, 0.4]} s={[8.4, 0.12, 4.6]} c="#4a5665" line={false} />
    {/* козырёк с наледью и сосульками */}
    <Box p={[0, 3.55, 2.15]} s={[8.8, 0.14, 0.8]} c="#25384d" />
    <RoundedBox p={[0, 3.65, 2.15]} s={[8.7, 0.07, 0.78]} c="#a8bcd2" r={0.03} rough={0.9} />
    {[-3.6, -2.2, -0.5, 1.3, 3.0].map((x, i) => (
      <mesh key={i} position={[x, 3.46 - (i % 2) * 0.05, 2.52]} castShadow>
        <coneGeometry args={[0.03, 0.16 + (i % 3) * 0.07, 6]} /><meshStandardMaterial color="#c8dcf0" roughness={0.2} transparent opacity={0.85} />
      </mesh>
    ))}
    {/* световая коробка вывески с объёмным бортом */}
    <RoundedBox p={[0, 3.98, 2.36]} s={[5.7, 0.78, 0.18]} c="#16273c" r={0.04} />
    <Box p={[0, 3.98, 2.44]} s={[5.6, 0.7, 0.04]} c="#ffb455" e="#ffb455" ei={glow} line={false} />
    <Sign p={[0, 3.98, 2.47]} w={5.35} h={0.6} text="ПВЗ  WERTY" bg="#ffb24c" fg="#1b1c22" glow={1.25} sz={96} />
    {/* витрина: рамы, стекло с конденсацией, тёплый интерьер за ним */}
    <mesh position={[0, 1.85, 2.62]}><planeGeometry args={[7.4, 2.7]} />
      <meshStandardMaterial color="#8fb3c4" emissive="#ffd9a0" emissiveIntensity={0.5} roughness={0.2} metalness={0.15} transparent opacity={0.66} />
    </mesh>
    {[-3.7, -1.85, 0, 1.85, 3.7].map((x) => <Box key={x} p={[x, 1.85, 2.66]} s={[0.09, 2.8, 0.09]} c="#1f2d3c" metal={0.5} />)}
    <Box p={[0, 3.22, 2.66]} s={[7.6, 0.1, 0.1]} c="#1f2d3c" metal={0.5} />
    <Box p={[0, 0.5, 2.66]} s={[7.6, 0.1, 0.1]} c="#1f2d3c" metal={0.5} />
    {/* входная дверь с ручкой, петлями и наклейкой режима */}
    <RoundedBox p={[-2.75, 1.4, 2.68]} s={[1.25, 2.45, 0.09]} c="#2a4358" r={0.03} metal={0.4} />
    <mesh position={[-2.75, 1.5, 2.74]}><planeGeometry args={[0.9, 1.55]} />
      <meshStandardMaterial color="#9ab9c7" emissive="#ffdcaa" emissiveIntensity={0.32} roughness={0.18} transparent opacity={0.55} />
    </mesh>
    <mesh position={[-2.3, 1.25, 2.76]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.022, 0.022, 0.26, 8]} /><meshStandardMaterial color="#cfd6dc" metalness={0.85} roughness={0.25} />
    </mesh>
    <Sign p={[-2.75, 2.15, 2.76]} w={0.72} h={0.2} text="22:00–06:00" bg="#1b2c3e" fg="#ffd79a" glow={0.35} sz={42} />
    {/* настенный фонарь у двери */}
    <RoundedBox p={[-3.6, 2.68, 2.76]} s={[0.3, 0.2, 0.2]} c="#3a414b" r={0.02} />
    <mesh position={[-3.6, 2.56, 2.76]}><planeGeometry args={[0.24, 0.14]} />
      <meshBasicMaterial color={[2.1, 1.5, 0.85]} toneMapped={false} /></mesh>
    {/* купол камеры над входом */}
    <Box p={[-3.25, 3.25, 2.72]} s={[0.12, 0.08, 0.16]} c="#252e38" />
    <mesh position={[-3.25, 3.14, 2.78]} castShadow><sphereGeometry args={[0.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#d8dde2" roughness={0.25} metalness={0.3} /></mesh>
    {/* кондиционер, труба, почтовый ящик, знак выдачи — детали фасада */}
    <RoundedBox p={[3.4, 3.05, 2.72]} s={[0.95, 0.46, 0.32]} c="#9aa8b4" r={0.04} />
    <mesh position={[3.4, 3.05, 2.89]}><circleGeometry args={[0.17, 16]} />
      <meshStandardMaterial color="#2b3540" roughness={0.5} /></mesh>
    <Sign p={[2.9, 1.8, 2.69]} w={0.95} h={0.62} text="ВЫДАЧА" bg="#1f3145" fg="#ffffff" glow={0.4} sz={70} />
    <RoundedBox p={[3.6, 1.1, 2.72]} s={[0.42, 0.55, 0.28]} c="#5f7182" r={0.02} metal={0.4} />
    {/* бетонная ступенька у входа */}
    <Box p={[-2.75, 0.07, 3.05]} s={[1.6, 0.14, 0.55]} c="#6a7580" line={false} />
  </>);
};

// ---------- Газель с детализированным кузовом, колёсами и конвейером ----------
export const Gazelle: React.FC<{ leave: number; sec: number }> = ({ leave, sec }) => {
  const gz = 5.8 + leave * 5.2;
  const gx = 0.3 + leave * 0.4;
  const slide = Math.max(0, Math.min(1, (sec - 29) / 6));
  return (<group position={[gx, 0, gz]}>
    {/* рама и кузов */}
    <Box p={[0, 0.62, 0]} s={[1.85, 0.16, 4.2]} c="#252c34" line={false} />
    <RoundedBox p={[0, 1.46, -0.25]} s={[2.15, 2.0, 3.2]} c="#cdd6e0" r={0.08} metal={0.25} rough={0.45} />
    <Box p={[0, 1.0, -0.25]} s={[2.19, 0.3, 3.24]} c="#225b9c" r={0.45} />
    {/* рёбра жёсткости бортов */}
    {[-1.35, -0.75, -0.15, 0.45].map((z) => <Box key={z} p={[1.09, 1.55, z]} s={[0.03, 1.65, 0.04]} c="#b0bac4" line={false} />)}
    {/* распахнутые задние двери с петлями */}
    <RoundedBox p={[-1.08, 1.46, -1.88]} s={[0.08, 1.95, 0.95]} c="#b8c3ce" r={0.02} rot={[0, -0.85, 0]} />
    <RoundedBox p={[1.08, 1.46, -1.88]} s={[0.08, 1.95, 0.95]} c="#b8c3ce" r={0.02} rot={[0, 0.85, 0]} />
    <Box p={[0, 1.46, -1.84]} s={[1.85, 1.9, 0.06]} c="#1d2733" />
    {/* выдвижной роликовый рельс с посылками (все опираются на рельс) */}
    <Box p={[0, 0.88, -2.15 - slide * 1.35]} s={[0.9, 0.06, 2.9]} c="#8b96a2" metal={0.8} r={0.3} />
    {[0, 1, 2, 3, 4].map((i) => {
      const pz = -1.4 - i * 0.5 - slide * (1.3 + i * 0.18);
      return <Parcel key={i} p={[0, 1.08, pz]} s={[0.44 + (i % 2) * 0.08, 0.34, 0.42]} code={`W-0${i + 1}`} />;
    })}
    {/* кабина: ветровое стекло, дворники, зеркала, решётка, бампер, фары */}
    <RoundedBox p={[0, 1.2, 2.35]} s={[2.05, 1.75, 1.25]} c="#c0cbd6" r={0.1} metal={0.2} />
    <mesh position={[0, 1.62, 2.98]} rotation={[-0.08, 0, 0]}><planeGeometry args={[1.75, 0.72]} />
      <meshStandardMaterial color="#1b3448" roughness={0.12} metalness={0.35} /></mesh>
    {[-0.45, 0.45].map((x) => <mesh key={x} position={[x, 1.32, 3.0]} rotation={[0, 0, 0.35]}>
      <boxGeometry args={[0.02, 0.42, 0.02]} /><meshStandardMaterial color="#181c22" /></mesh>)}
    {[-1.12, 1.12].map((x) => <group key={x}>
      <Box p={[x * 1.05, 1.66, 2.92]} s={[0.06, 0.28, 0.04]} c="#252c34" line={false} />
      <RoundedBox p={[x * 1.18, 1.68, 2.9]} s={[0.16, 0.24, 0.08]} c="#2b333d" r={0.02} />
    </group>)}
    <Box p={[0, 0.95, 3.0]} s={[1.2, 0.32, 0.06]} c="#2b333d" metal={0.5} />
    <Box p={[0, 0.45, 3.04]} s={[2.1, 0.16, 0.22]} c="#39434f" metal={0.4} />
    {/* колёса с дисками и арками */}
    {[-1.04, 1.04].flatMap((x) => [-1.15, 1.75].map((z) => <group key={x + "_" + z} position={[x, 0.42, z]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.42, 0.42, 0.24, 18]} />
        <meshStandardMaterial color="#171a20" roughness={0.95} /></mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[x > 0 ? 0.13 : -0.13, 0, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.02, 14]} /><meshStandardMaterial color="#aeb8c2" metalness={0.75} roughness={0.35} /></mesh>
    </group>))}
    {/* фары и стоп-сигналы с мягким свечением */}
    {[-0.75, 0.75].map((x) => <group key={x}>
      <RoundedBox p={[x, 0.98, 3.02]} s={[0.28, 0.18, 0.06]} c="#fff0c8" r={0.02} e="#ffe2a0" ei={2.0} />
      <RoundedBox p={[x, 0.98, -1.88]} s={[0.28, 0.18, 0.06]} c="#ff3830" r={0.02} e="#ff2a20" ei={1.8} />
    </group>)}
    <Sign p={[0, 0.62, 3.02]} w={0.42} h={0.14} text="А123АА" bg="#f3f2e8" fg="#1c2633" glow={0.05} sz={34} />
  </group>);
};

// ---------- секундомер: корпус, заводная головка, кнопки, ремешок ----------
export const Stopwatch: React.FC<{ p?: V3; sec: number; scale?: number; hand?: boolean }> =
  ({ p = [0.4, 1.35, 0.3], sec, scale = 1, hand = false }) => {
    const tex = useCanvasTex(256, 256, (g) => drawStopwatch(g, sec), [Math.floor(sec * 2)]);
    return (<group position={p} scale={[scale, scale, scale]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.23, 0.23, 0.06, 32]} />
        <meshStandardMaterial color="#9aa4b0" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.03]}>
        <torusGeometry args={[0.215, 0.016, 8, 32]} />
        <meshStandardMaterial color="#d0d8e0" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.035]}><circleGeometry args={[0.2, 32]} />
        <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.35} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.27, 0]} castShadow><cylinderGeometry args={[0.035, 0.035, 0.09, 12]} />
        <meshStandardMaterial color="#aeb8c2" metalness={0.85} roughness={0.28} /></mesh>
      <Box p={[0.19, 0.13, 0]} s={[0.07, 0.05, 0.05]} c="#b4bec8" metal={0.8} />
      <Box p={[-0.19, 0.13, 0]} s={[0.07, 0.05, 0.05]} c="#b4bec8" metal={0.8} />
      {hand ? <Box p={[0, -0.34, 0]} s={[0.055, 0.3, 0.045]} c="#d9c6a8" /> :
        <Box p={[0, -0.25, 0]} s={[0.28, 0.03, 0.12]} c="#3a4048" />}
    </group>);
  };

// ---------- интерьер ПВЗ ----------
export const Counter: React.FC<{ sec: number; mapVisible?: boolean; cctvEmpty?: boolean }> =
  ({ sec, mapVisible = false, cctvEmpty = false }) => {
    const floor = useMemo(() => makeFloorTex(), []);
    return (<>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial map={floor} roughness={0.46} metalness={0.08} color="#c8d2dc" />
      </mesh>
      <Box p={[0, 3.15, 0]} s={[8, 0.12, 8]} c="#d5d8dc" line={false} />
      <Box p={[0, 1.6, -3.2]} s={[8, 3.2, 0.14]} c="#46596c" line={false} />
      <Box p={[-3.95, 1.6, 0]} s={[0.14, 3.2, 8]} c="#3c4e60" line={false} />
      <Box p={[3.95, 1.6, 0]} s={[0.14, 3.2, 8]} c="#3c4e60" line={false} />
      {/* потолочные светильники с металлическим корпусом */}
      {[-1.4, 1.4].map((z) => <group key={z}>
        <Box p={[0, 3.1, z]} s={[2.45, 0.07, 0.24]} c="#7d8895" metal={0.5} line={false} />
        <Box p={[0, 3.05, z]} s={[2.35, 0.03, 0.18]} c="#eef7ff" e="#dbeeff" ei={1.4} line={false} />
      </group>)}
      {/* стойка выдачи: корпус, цоколь, столешница с кромкой, ящики с ручками */}
      <Box p={[-0.9, 0.54, 0.35]} s={[3.2, 1.0, 0.85]} c="#5a6c7d" r={0.65} />
      <Box p={[-0.9, 0.07, 0.4]} s={[3.15, 0.14, 0.8]} c="#2b333c" metal={0.5} line={false} />
      <RoundedBox p={[-0.9, 1.07, 0.35]} s={[3.4, 0.07, 1.0]} c="#a9b4bf" r={0.012} rough={0.35} />
      {[-1.85, -0.9, 0.05].map((x) => <group key={x}>
        <Box p={[x, 0.65, 0.79]} s={[0.82, 0.42, 0.02]} c="#4b5c6d" line={false} />
        <mesh position={[x, 0.65, 0.815]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.22, 8]} /><meshStandardMaterial color="#cfd6dc" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>)}
      {/* сканер с лазерным окном, монитор, клавиатура, принтер чеков, лампа */}
      <RoundedBox p={[-0.25, 1.15, 0.35]} s={[0.42, 0.12, 0.36]} c="#222831" r={0.02} />
      <mesh position={[-0.25, 1.215, 0.35]}><planeGeometry args={[0.3, 0.22]} />
        <meshBasicMaterial color="#43d4a8" toneMapped={false} /></mesh>
      <mesh position={[-0.25, 1.218, 0.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.26, 0.006]} /><meshBasicMaterial color="#ff3b30" toneMapped={false} /></mesh>
      <Monitor2 p={[-1.65, 1.12, 0.12]} />
      <RoundedBox p={[-1.1, 1.13, 0.55]} s={[0.5, 0.03, 0.18]} c="#2b323b" r={0.006} />
      {[0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4].map((c) => (
        <Box key={r + "_" + c} p={[-1.28 + c * 0.09, 1.15, 0.49 + r * 0.06]} s={[0.075, 0.015, 0.05]} c="#3b434e" line={false} />
      )))}
      <RoundedBox p={[-1.85, 1.24, 0.15]} s={[0.32, 0.25, 0.3]} c="#323a44" r={0.02} />
      <Box p={[-1.85, 1.37, 0.2]} s={[0.22, 0.01, 0.08]} c="#f4f2e8" line={false} />
      {/* секундомер на стойке (опирается на столешницу y=1.105) */}
      <Stopwatch p={[0.35, 1.14, 0.58]} sec={sec - 39.44} scale={0.48} />
      {/* посылки на стойке и у клиента */}
      <Parcel p={[0.35, 1.27, 0.2]} s={[0.42, 0.3, 0.36]} code="W-117" />
      <Parcel p={[0.38, 1.53, 0.18]} s={[0.32, 0.2, 0.3]} code="W-118" />
      <Sign p={[-0.9, 0.68, 0.79]} w={1.35} h={0.42} text="ВЫДАЧА" bg="#2463a6" fg="#ffffff" glow={0.2} sz={80} />
      {/* часы и вывеска на стене */}
      <Clock p={[-2.35, 2.5, -3.11]} r={0.28} hh={sec < 100 ? 10 : 2} mm={sec < 100 ? 7 : 0} />
      <Sign p={[1.95, 2.45, -3.11]} w={1.6} h={0.45} text="ПВЗ WERTY" bg="#e49b3c" fg="#1d2430" glow={0.45} sz={80} />
      {/* стеллажи: стойки, полки, коробки с наклейками и штрихкодами */}
      {[-0.2, 1.55].map((x, r) => <group key={r} position={[x, 0, -2.75]}>
        {[0, 1, 2].map((k) => <Box key={k} p={[0, 0.35 + k * 0.85, 0]} s={[1.5, 0.06, 0.65]} c="#536478" />)}
        {[-0.65, 0.65].map((sx) => <Box key={sx} p={[sx, 1.4, 0]} s={[0.06, 2.8, 0.65]} c="#536478" />)}
        {[0, 1, 2].flatMap((row) => [0, 1, 2].map((col) =>
          <Parcel key={row + "_" + col} p={[-0.45 + col * 0.45, 0.55 + row * 0.85, 0]}
            s={[0.34 + (col % 2) * 0.06, 0.32 + ((row + col) % 2) * 0.1, 0.34]}
            code={`W-${row}${col}${r}`} />))}
      </group>)}
      {/* мониторы камер на кронштейне, огнетушитель с рукавом, объявление, коврик, урна */}
      <Box p={[3.82, 1.75, -1.35]} s={[0.14, 0.1, 0.1]} c="#2a323b" line={false} />
      <CctvMonitor p={[3.6, 1.75, -1.35]} rotY={-Math.PI / 2} empty={cctvEmpty} sec={sec} />
      <group position={[3.65, 0.45, -2.4]}>
        <mesh castShadow><cylinderGeometry args={[0.12, 0.12, 0.72, 14]} />
          <meshStandardMaterial color="#c0342b" roughness={0.4} metalness={0.35} /></mesh>
        <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.04, 0.04, 0.1, 8]} />
          <meshStandardMaterial color="#2b3038" /></mesh>
        <mesh position={[0.1, 0.28, 0]} rotation={[0, 0, -0.4]}><cylinderGeometry args={[0.018, 0.018, 0.36, 6]} />
          <meshStandardMaterial color="#1c2026" /></mesh>
      </group>
      <Sign p={[-3.86, 1.8, -1.4]} w={0.7} h={0.95} text="КАМЕРЫ" bg="#e8e4d8" fg="#26313d" glow={0.15} rotY={Math.PI / 2} sz={52} />
      <RoundedBox p={[-0.5, 0.012, 1.6]} s={[2.2, 0.024, 0.9]} c="#263442" r={0.006} rough={0.95} />
      <group position={[2.9, 0.28, 1.2]}>
        <mesh castShadow><cylinderGeometry args={[0.19, 0.16, 0.56, 14]} />
          <meshStandardMaterial color="#465562" roughness={0.6} /></mesh>
        <mesh position={[0, 0.29, 0]}><torusGeometry args={[0.19, 0.02, 8, 16]} />
          <meshStandardMaterial color="#8c99a6" metalness={0.6} /></mesh>
      </group>
      {/* стеклянная входная дверь и витрина с рамами (за спиной клиентов) */}
      <Box p={[-1.2, 1.45, 2.9]} s={[1.3, 2.9, 0.08]} c="#223648" metal={0.4} />
      <mesh position={[-1.2, 1.55, 2.95]}><planeGeometry args={[1.05, 2.2]} />
        <meshStandardMaterial color="#6a8aa0" emissive="#7fa3c0" emissiveIntensity={0.18} roughness={0.2} transparent opacity={0.45} />
      </mesh>
      <mesh position={[-1.2, 1.0, 2.97]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.016, 0.016, 0.22, 8]} /><meshStandardMaterial color="#c8d1d8" metalness={0.8} />
      </mesh>
      <Box p={[0.9, 1.45, 2.9]} s={[4.8, 2.9, 0.08]} c="#223648" metal={0.4} />
      <mesh position={[0.9, 1.55, 2.95]}><planeGeometry args={[4.5, 2.2]} />
        <meshStandardMaterial color="#6a8aa0" emissive="#7fa3c0" emissiveIntensity={0.14} roughness={0.2} transparent opacity={0.42} />
      </mesh>
      {mapVisible ? <PinnedMap p={[3.85, 1.55, -2.3]} rotY={-Math.PI / 2} /> : null}
    </>);
  };

const Monitor2: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <RoundedBox p={[0, 0.25, 0]} s={[0.55, 0.38, 0.04]} c="#252c35" r={0.01} />
    <mesh position={[0, 0.25, 0.024]}><planeGeometry args={[0.48, 0.3]} />
      <meshBasicMaterial color="#2c8fb8" toneMapped={false} /></mesh>
    <mesh position={[0, 0.04, -0.02]}><cylinderGeometry args={[0.025, 0.035, 0.1, 8]} />
      <meshStandardMaterial color="#252c35" metalness={0.5} /></mesh>
    <RoundedBox p={[0, 0.0, -0.02]} s={[0.26, 0.02, 0.18]} c="#252c35" r={0.006} />
  </group>
);

export const CctvMonitor: React.FC<{ p: V3; rotY?: number; empty?: boolean; sec: number }> =
  ({ p, rotY = 0, empty = false, sec }) => {
    const tex = useCanvasTex(512, 320, (g) => drawCctv(g, empty, sec), [empty, Math.floor(sec)]);
    return (<group position={p} rotation={[0, rotY, 0]}>
      <RoundedBox p={[0, 0, 0]} s={[0.95, 0.68, 0.06]} c="#202830" r={0.02} />
      <mesh position={[0, 0, 0.035]}><planeGeometry args={[0.86, 0.56]} />
        <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0.38, -0.3, 0.04]}><circleGeometry args={[0.012, 8]} />
        <meshBasicMaterial color="#44e0a0" /></mesh>
    </group>);
  };

export const PinnedMap: React.FC<{ p: V3; rotY?: number; scale?: number }> = ({ p, rotY = 0, scale = 1 }) => {
  const tex = useMemo(() => makeMapTex(), []);
  return (<group position={p} rotation={[0, rotY, 0]} scale={[scale, scale, scale]}>
    <mesh rotation={[0, -0.02, 0.015]} castShadow receiveShadow><planeGeometry args={[0.85, 1.06]} />
      <meshStandardMaterial map={tex} roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
    {[[-0.34, 0.5], [0.34, 0.48]].map(([x, y], i) =>
      <mesh key={i} position={[x, y, 0.01]} rotation={[0, 0, i ? -0.24 : 0.18]}>
        <planeGeometry args={[0.18, 0.055]} /><meshStandardMaterial color="#d9d6c4" transparent opacity={0.78} roughness={0.3} />
      </mesh>)}
  </group>);
};

// ---------- склад ----------
export const Warehouse: React.FC<{ sec: number; cctvEmpty?: boolean }> = ({ sec, cctvEmpty = true }) => {
  const floor = useMemo(() => noiseTex("#3c4650", "140,160,180", 31), []);
  return (<>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[9, 9]} /><meshStandardMaterial map={floor} roughness={0.58} color="#b8c3ce" />
    </mesh>
    <Box p={[0, 3.2, 0]} s={[9, 0.12, 9]} c="#28323e" line={false} />
    <Box p={[0, 1.6, -3.5]} s={[9, 3.2, 0.14]} c="#374656" line={false} />
    <Box p={[-4.4, 1.6, 0]} s={[0.14, 3.2, 9]} c="#2d3b49" line={false} />
    <Box p={[4.4, 1.6, 0]} s={[0.14, 3.2, 9]} c="#2d3b49" line={false} />
    {/* высокие стеллажи с паллетами и коробками */}
    {[-3.0, 1.9].map((x, r) => <group key={r} position={[x, 0, -2.6]}>
      {[0, 1, 2, 3].map((k) => <Box key={k} p={[0, 0.3 + k * 0.75, 0]} s={[1.9, 0.06, 0.9]} c="#485a6c" />)}
      {[-0.92, 0.92].map((sx) => <Box key={sx} p={[sx, 1.6, 0]} s={[0.07, 3.2, 0.9]} c="#485a6c" />)}
      {[0, 1, 2, 3].flatMap((row) => [0, 1, 2, 3].map((col) =>
        <Parcel key={row + "_" + col} p={[-0.66 + col * 0.44, 0.5 + row * 0.75, 0]}
          s={[0.36, 0.34 + ((row + col) % 2) * 0.12, 0.4]} code={`S-${r}${row}${col}`} />))}
    </group>)}
    {/* бетонная колонна, из-за которой выглядывает Артём */}
    <Box p={[0.5, 1.6, -0.8]} s={[0.55, 3.2, 1.2]} c="#415265" />
    <Box p={[0.5, 0.08, -0.8]} s={[0.68, 0.16, 1.32]} c="#313c48" line={false} />
    {/* промышленный подвесной светильник с конусом и подвесом */}
    <mesh position={[0.4, 3.12, -0.4]}><cylinderGeometry args={[0.015, 0.015, 0.2, 6]} />
      <meshStandardMaterial color="#303844" metalness={0.6} /></mesh>
    <mesh position={[0.4, 2.94, -0.4]} castShadow>
      <coneGeometry args={[0.36, 0.22, 18, 1, true]} /><meshStandardMaterial color="#6d7885" metalness={0.45} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0.4, 2.84, -0.4]}><sphereGeometry args={[0.09, 10, 8]} />
      <meshBasicMaterial color={[2.0, 1.55, 0.95]} toneMapped={false} /></mesh>
    <mesh position={[0.4, 1.4, -0.4]} rotation={[-Math.PI / 2, 0, 0]}>
      <coneGeometry args={[1.7, 2.9, 18, 1, true]} />
      <meshBasicMaterial color="#ffbe78" transparent opacity={0.045} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
    </mesh>
    {/* мониторы камер на кронштейнах + купольная камера */}
    <CctvMonitor p={[3.9, 1.85, -1.0]} rotY={-Math.PI / 2} empty={cctvEmpty} sec={sec} />
    <CctvMonitor p={[3.9, 1.1, -1.0]} rotY={-Math.PI / 2} empty={false} sec={sec} />
    <Box p={[2.3, 2.85, -3.38]} s={[0.1, 0.08, 0.16]} c="#252e38" />
    <mesh position={[2.3, 2.74, -3.3]} castShadow><sphereGeometry args={[0.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#d8dde2" roughness={0.25} metalness={0.3} /></mesh>
    <PinnedMap p={[4.25, 1.6, -2.35]} rotY={-Math.PI / 2} scale={1.15} />
    <Parcel p={[3.9, 0.42, 0.1]} s={[0.65, 0.84, 0.65]} code="СМОТР" />
  </>);
};

// ---------- морось / снег (только снаружи) ----------
export const SnowFlakes: React.FC<{ count?: number }> = ({ count = 110 }) => {
  const sec = useSec();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    return g;
  }, [count]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  let s = 431;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < count; i++) {
    const x0 = rnd() * 10 - 5, z0 = rnd() * 10 - 4, sp = 0.35 + rnd() * 0.55;
    pos.setXYZ(i, x0 + Math.sin(sec * 0.9 + i) * 0.16, 4.4 - ((sec * sp + i * 0.37) % 4.4), z0);
  }
  pos.needsUpdate = true;
  return <points geometry={geo}>
    <pointsMaterial color="#dceaff" size={0.032} sizeAttenuation transparent opacity={0.6} depthWrite={false} />
  </points>;
};

export { bonkAt } from "./kit";
