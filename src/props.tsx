// Реквизит ночного ПВЗ «Werty»: реалистичные материалы, мягкие тени, светящиеся вывески.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, Sign, Clock, canvasTex, bonkAt, useSec } from "./kit";
import type { V3 } from "./kit";

const INK = "rgba(8,12,20,0.55)";

// ---------- texture helpers ----------
const noiseTex = (base: string, grain: string, seed = 7) => canvasTex(256, 256, (g) => {
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    g.fillStyle = `rgba(${grain},${(rnd() * 0.14).toFixed(3)})`;
    g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 3);
  }
});

const makeFloorTex = () => canvasTex(512, 512, (g) => {
  g.fillStyle = "#4c5662"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) {
    const v = ((x * 7 + y * 13) % 9) * 2;
    g.fillStyle = `rgb(${74 + v},${84 + v},${96 + v})`;
    g.fillRect(x + 2, y + 2, 60, 60);
  }
  g.strokeStyle = "rgba(18,24,32,0.6)"; g.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
  }
});

const makeMapTex = () => canvasTex(640, 800, (g) => {
  g.fillStyle = "#e8dec2"; g.fillRect(0, 0, 640, 800);
  g.strokeStyle = "rgba(90,80,55,0.2)"; g.lineWidth = 2;
  for (let i = 0; i < 640; i += 40) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 800); g.stroke(); }
  for (let i = 0; i < 800; i += 40) { g.beginPath(); g.moveTo(0, i); g.lineTo(640, i); g.stroke(); }
  // лес
  g.fillStyle = "#7d9270";
  for (let i = 0; i < 160; i++) {
    const x = (i * 97 + 23) % 620, y = (i * 173 + 41) % 760;
    g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x - 10, y + 10); g.lineTo(x + 10, y + 10); g.closePath(); g.fill();
  }
  // единственная дорога
  g.strokeStyle = "#4e4437"; g.lineWidth = 22; g.lineCap = "round";
  g.beginPath(); g.moveTo(320, 780); g.bezierCurveTo(300, 560, 350, 420, 320, 240); g.stroke();
  // наша точка ПВЗ
  g.fillStyle = "#d44533"; g.beginPath(); g.arc(320, 470, 14, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#241c16"; g.font = "900 30px Arial, sans-serif"; g.textAlign = "left";
  g.fillText("ПВЗ", 345, 480);
  // дом в глубине леса
  g.fillStyle = "#2b211a"; g.fillRect(275, 128, 90, 70);
  g.beginPath(); g.moveTo(260, 132); g.lineTo(320, 86); g.lineTo(380, 132); g.closePath(); g.fill();
  g.strokeStyle = "#b52c22"; g.lineWidth = 7; g.beginPath(); g.arc(320, 178, 95, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#241c16"; g.font = "900 38px Arial Black, Arial, sans-serif"; g.textAlign = "center";
  g.fillText("Там сидит", 320, 690);
  g.fillStyle = "#a82118"; g.font = "900 52px Arial Black, Arial, sans-serif";
  g.fillText("СМОТРИТЕЛЬ", 320, 748);
});

const makeCctvTex = (empty: boolean, sec: number) => canvasTex(512, 320, (g) => {
  g.fillStyle = "#0d1b1c"; g.fillRect(0, 0, 512, 320);
  if (empty) {
    // пустая стойка под камерой
    g.fillStyle = "#243738"; g.fillRect(0, 225, 512, 95);
    g.fillStyle = "#5d6d6c"; g.fillRect(120, 190, 272, 40);
    g.strokeStyle = "rgba(130,220,190,0.25)"; g.lineWidth = 2;
    for (let y = 0; y < 320; y += 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    g.fillStyle = "#8ef0cf"; g.font = "900 32px Arial, sans-serif"; g.textAlign = "center";
    g.fillText("ПУСТО", 256, 110);
  } else {
    g.fillStyle = "#2a3d3d"; g.fillRect(80, 140, 160, 120);
    g.fillStyle = "#8ef0cf"; g.font = "900 24px Arial, sans-serif"; g.textAlign = "left";
    g.fillText("CAM 01", 18, 34);
  }
  g.fillStyle = "#a8ffdf"; g.font = "700 20px monospace"; g.textAlign = "left";
  g.fillText(`02:${String(Math.floor(sec / 60) % 60).padStart(2, "0")}:${String(Math.floor(sec) % 60).padStart(2, "0")}`, 18, 298);
  g.fillStyle = "#ff4d4d"; g.beginPath(); g.arc(485, 28, 8, 0, Math.PI * 2); g.fill();
});

const stopwatchTex = (sec: number) => canvasTex(256, 256, (g) => {
  g.fillStyle = "#f4f1e6"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#1b1f26"; g.lineWidth = 12; g.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30;
    g.lineWidth = i % 5 ? 2 : 5;
    g.beginPath();
    g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96);
    g.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); g.stroke();
  }
  g.fillStyle = "#1b1f26"; g.font = "900 34px monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(`${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.floor(sec) % 60).padStart(2, "0")}`, 128, 92);
  g.font = "700 18px Arial"; g.fillText("СЕКУНДОМЕР", 128, 178);
  const a = (sec * Math.PI) / 30;
  g.lineWidth = 6; g.beginPath(); g.moveTo(128, 128);
  g.lineTo(128 + Math.sin(a) * 90, 128 - Math.cos(a) * 90); g.stroke();
  g.fillStyle = "#d63a2b"; g.beginPath(); g.arc(128, 128, 8, 0, Math.PI * 2); g.fill();
});

// ---------- окружение ----------
export const Asphalt: React.FC<{ wet?: boolean }> = ({ wet = true }) => {
  const tex = useMemo(() => noiseTex("#202a36", "160,180,210", 13), []);
  return (<>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[34, 34]} />
      <meshStandardMaterial map={tex} roughness={wet ? 0.36 : 0.88} metalness={wet ? 0.18 : 0} color="#c8d5e4" />
    </mesh>
    {/* дорога в лес */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 4]} receiveShadow>
      <planeGeometry args={[3.4, 24]} />
      <meshStandardMaterial color="#1a2330" roughness={0.28} metalness={0.22} />
    </mesh>
    {[1.5, 4.5, 7.5, 10.5].map((z) => (
      <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, z]}>
        <planeGeometry args={[0.1, 1.1]} /><meshStandardMaterial color="#b9b39a" emissive="#d8c88a" emissiveIntensity={0.15} />
      </mesh>
    ))}
    {/* сугробы по краям дороги */}
    {[-2.2, 2.2].map((x) => <mesh key={x} position={[x, 0.08, 4]} receiveShadow>
      <boxGeometry args={[0.9, 0.16, 22]} /><meshStandardMaterial color="#94a8c0" roughness={0.95} />
    </mesh>)}
  </>);
};

export const StreetLamp: React.FC<{ p?: V3 }> = ({ p = [2.4, 0, 3.4] }) => (
  <group position={p}>
    <Box p={[0, 2.4, 0]} s={[0.12, 4.8, 0.12]} c="#39434f" metal={0.5} r={0.45} />
    <Box p={[-0.5, 4.76, 0]} s={[1.05, 0.1, 0.1]} c="#39434f" metal={0.5} r={0.45} />
    <Box p={[-0.95, 4.62, 0]} s={[0.38, 0.18, 0.28]} c="#3a414b" metal={0.4} />
    <mesh position={[-0.95, 4.5, 0]}><planeGeometry args={[0.3, 0.22]} /><meshBasicMaterial color={[2.2, 1.55, 0.8]} toneMapped={false} /></mesh>
    {/* объёмный конус света в мороси */}
    <mesh position={[-0.95, 2.25, 0]}>
      <coneGeometry args={[2.1, 4.5, 24, 1, true]} />
      <meshBasicMaterial color="#ffbe6a" transparent opacity={0.045} depthWrite={false} side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending} />
    </mesh>
  </group>
);

export const Pine: React.FC<{ p: V3; h?: number }> = ({ p, h = 4 }) => (
  <group position={p}>
    <Box p={[0, h * 0.12, 0]} s={[0.18, h * 0.24, 0.18]} c="#3b2c23" line={false} />
    {[0, 1, 2].map((k) => (
      <mesh key={k} position={[0, h * (0.3 + k * 0.22), 0]} castShadow receiveShadow>
        <coneGeometry args={[h * (0.28 - k * 0.055), h * 0.38, 7]} />
        <meshStandardMaterial color={k === 2 ? "#1d3d3c" : "#17302f"} roughness={0.92} />
      </mesh>
    ))}
    <mesh position={[0, h * 0.76, 0]} castShadow>
      <coneGeometry args={[h * 0.13, h * 0.16, 7]} />
      <meshStandardMaterial color="#9eb2c8" roughness={0.95} />
    </mesh>
  </group>
);

export const Facade: React.FC<{ sec: number }> = ({ sec }) => {
  const glow = 0.85 + 0.05 * Math.sin(sec * 7);
  return (<>
    {/* корпус ПВЗ */}
    <Box p={[0, 2.2, -1.8]} s={[8.4, 4.4, 0.35]} c="#35485c" line={false} />
    <Box p={[-4.2, 2.2, 0.4]} s={[0.3, 4.4, 4.6]} c="#2b3c4f" line={false} />
    <Box p={[4.2, 2.2, 0.4]} s={[0.3, 4.4, 4.6]} c="#2b3c4f" line={false} />
    <Box p={[0, 4.5, 0.4]} s={[8.8, 0.28, 4.9]} c="#1c2836" />
    <Box p={[0, 0.06, 0.4]} s={[8.4, 0.12, 4.6]} c="#4a5665" line={false} />
    {/* козырёк со снегом */}
    <Box p={[0, 3.55, 2.15]} s={[8.8, 0.14, 0.8]} c="#25384d" />
    <Box p={[0, 3.65, 2.15]} s={[8.7, 0.06, 0.78]} c="#a8bcd2" line={false} />
    {/* светящаяся вывеска */}
    <Box p={[0, 3.98, 2.35]} s={[5.6, 0.72, 0.14]} c="#16273c" e="#ffb455" ei={glow} />
    <Sign p={[0, 3.98, 2.43]} w={5.35} h={0.6} text="ПВЗ  WERTY" bg="#ffb24c" fg="#1b1c22" glow={1.25} sz={96} />
    {/* витрина: тёплый свет изнутри + рамы + конденсация */}
    <mesh position={[0, 1.85, 2.62]}><planeGeometry args={[7.4, 2.7]} />
      <meshStandardMaterial color="#8fb3c4" emissive="#ffd9a0" emissiveIntensity={0.45} roughness={0.22} metalness={0.15} transparent opacity={0.62} />
    </mesh>
    {[-3.7, -1.85, 0, 1.85, 3.7].map((x) => <Box key={x} p={[x, 1.85, 2.66]} s={[0.09, 2.8, 0.09]} c="#1f2d3c" metal={0.5} />)}
    <Box p={[0, 3.22, 2.66]} s={[7.6, 0.1, 0.1]} c="#1f2d3c" metal={0.5} />
    <Box p={[0, 0.5, 2.66]} s={[7.6, 0.1, 0.1]} c="#1f2d3c" metal={0.5} />
    {/* входная дверь */}
    <Box p={[-2.75, 1.4, 2.68]} s={[1.25, 2.45, 0.08]} c="#2a4358" metal={0.4} />
    <mesh position={[-2.75, 1.5, 2.73]}><planeGeometry args={[0.9, 1.55]} />
      <meshStandardMaterial color="#9ab9c7" emissive="#ffdcaa" emissiveIntensity={0.3} roughness={0.18} transparent opacity={0.55} />
    </mesh>
    <Box p={[-2.3, 1.25, 2.75]} s={[0.16, 0.05, 0.05]} c="#cfd6dc" metal={0.85} />
    {/* настенный фонарь у двери */}
    <Box p={[-3.6, 2.65, 2.75]} s={[0.28, 0.18, 0.18]} c="#ffd48c" e="#ffc266" ei={1.4} />
    {/* кондиционер, труба, почтовый ящик, знак парковки — детали, чтобы не было пустой стены */}
    <Box p={[3.4, 3.05, 2.7]} s={[0.9, 0.45, 0.3]} c="#9aa8b4" metal={0.2} />
    <Box p={[3.4, 3.05, 2.86]} s={[0.62, 0.26, 0.02]} c="#2b3540" />
    <Sign p={[2.9, 1.8, 2.68]} w={0.95} h={0.62} text="ВЫДАЧА" bg="#1f3145" fg="#ffffff" glow={0.4} sz={70} />
    <Box p={[3.6, 1.1, 2.7]} s={[0.42, 0.55, 0.28]} c="#5f7182" metal={0.4} />
  </>);
};

// ---------- Газель с задней дверью и конвейером посылок ----------
export const Gazelle: React.FC<{ leave: number; sec: number }> = ({ leave, sec }) => {
  const gz = 5.8 + leave * 5.2;
  const gx = 0.3 + leave * 0.4;
  const slide = Math.max(0, Math.min(1, (sec - 29) / 6));
  return (<group>
    <group position={[gx, 0, gz]}>
      <Box p={[0, 1.42, 0]} s={[2.15, 2.0, 3.7]} c="#cdd6e0" r={0.5} />
      <Box p={[0, 1.0, 0]} s={[2.19, 0.32, 3.74]} c="#225b9c" r={0.4} />
      {/* распахнутые задние двери */}
      <Box p={[-1.08, 1.42, -1.95]} s={[0.08, 1.95, 0.95]} c="#b8c3ce" rot={[0, -0.85, 0]} />
      <Box p={[1.08, 1.42, -1.95]} s={[0.08, 1.95, 0.95]} c="#b8c3ce" rot={[0, 0.85, 0]} />
      {/* проём кузова и рельс */}
      <Box p={[0, 1.42, -1.86]} s={[1.85, 1.9, 0.06]} c="#1d2733" />
      <Box p={[0, 0.88, -2.15 - slide * 1.35]} s={[0.9, 0.06, 2.9]} c="#8b96a2" metal={0.8} r={0.3} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Box key={i} p={[0, 1.08, -1.4 - i * 0.5 - slide * (1.3 + i * 0.18)]}
          s={[0.44 + (i % 2) * 0.08, 0.34, 0.42]} c={i % 2 ? "#c79b68" : "#b88755"} />
      ))}
      {/* кабина */}
      <Box p={[0, 1.2, 2.45]} s={[2.05, 1.75, 1.2]} c="#c0cbd6" r={0.45} />
      <mesh position={[0, 1.62, 3.06]}><planeGeometry args={[1.75, 0.72]} />
        <meshStandardMaterial color="#1b3448" roughness={0.15} metalness={0.3} /></mesh>
      {[-1.05, 1.05].flatMap((x) => [-1.1, 1.75].map((z) =>
        <mesh key={x + "" + z} position={[x, 0.42, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.22, 16]} /><meshStandardMaterial color="#171a20" roughness={0.9} />
        </mesh>))}
      {[-0.75, 0.75].map((x) => <Box key={x} p={[x, 0.98, -1.87]} s={[0.28, 0.18, 0.06]} c="#ff3830" e="#ff2a20" ei={1.8} />)}
      {[-0.75, 0.75].map((x) => <Box key={x} p={[x, 0.98, 3.07]} s={[0.28, 0.18, 0.06]} c="#fff0c8" e="#ffe2a0" ei={2.0} />)}
    </group>
  </group>);
};

// ---------- секундомер (в кадре) ----------
export const Stopwatch: React.FC<{ p?: V3; sec: number; scale?: number; hand?: boolean }> =
  ({ p = [0.4, 1.35, 0.3], sec, scale = 1, hand = false }) => {
    const tex = useMemo(() => stopwatchTex(sec), [Math.floor(sec * 2)]);
    return (<group position={p} scale={[scale, scale, scale]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.06, 32]} />
        <meshStandardMaterial color="#9aa4b0" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, 0.035]}><circleGeometry args={[0.2, 32]} />
        <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.35} roughness={0.4} />
      </mesh>
      <Box p={[0, 0.27, 0]} s={[0.06, 0.1, 0.05]} c="#9aa4b0" metal={0.8} />
      {hand ? <Box p={[0, -0.32, 0]} s={[0.07, 0.28, 0.07]} c="#d9c6a8" /> : null}
    </group>);
  };

// ---------- интерьер ПВЗ ----------
export const Counter: React.FC<{ sec: number; mapVisible?: boolean; cctvEmpty?: boolean }> =
  ({ sec, mapVisible = false, cctvEmpty = false }) => {
    const floor = useMemo(() => makeFloorTex(), []);
    return (<>
      {/* пол, потолок, стены */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial map={floor} roughness={0.42} metalness={0.08} color="#c8d2dc" />
      </mesh>
      <Box p={[0, 3.15, 0]} s={[8, 0.12, 8]} c="#d5d8dc" line={false} />
      <Box p={[0, 1.6, -3.2]} s={[8, 3.2, 0.14]} c="#46596c" line={false} />
      <Box p={[-3.95, 1.6, 0]} s={[0.14, 3.2, 8]} c="#3c4e60" line={false} />
      <Box p={[3.95, 1.6, 0]} s={[0.14, 3.2, 8]} c="#3c4e60" line={false} />
      {/* люминесцентные лампы (реалистичный источник теней) */}
      {[-1.4, 1.4].map((z) => <Box key={z} p={[0, 3.07, z]} s={[2.4, 0.05, 0.2]} c="#eef7ff" e="#dbeeff" ei={1.35} line={false} />)}
      {/* стойка выдачи */}
      <Box p={[-0.9, 0.52, 0.35]} s={[3.2, 1.04, 0.85]} c="#5a6c7d" r={0.65} />
      <Box p={[-0.9, 1.07, 0.35]} s={[3.4, 0.07, 1.0]} c="#8f9ba8" r={0.35} />
      {/* сканер, монитор, клавиатура, стопка посылок, бланки */}
      <Box p={[-0.25, 1.16, 0.35]} s={[0.42, 0.12, 0.36]} c="#222831" r={0.4} />
      <mesh position={[-0.25, 1.23, 0.35]}><planeGeometry args={[0.3, 0.22]} />
        <meshBasicMaterial color="#43d4a8" toneMapped={false} /></mesh>
      <Monitor2 p={[-1.65, 1.12, 0.12]} />
      <Box p={[-1.1, 1.13, 0.55]} s={[0.5, 0.03, 0.17]} c="#2b323b" metal={0.4} />
      <Box p={[0.35, 1.24, 0.2]} s={[0.42, 0.3, 0.36]} c="#c29460" />
      <Box p={[0.35, 1.48, 0.2]} s={[0.34, 0.2, 0.3]} c="#b1804d" />
      <Sign p={[-0.9, 0.68, 0.79]} w={1.35} h={0.42} text="ВЫДАЧА" bg="#2463a6" fg="#ffffff" glow={0.2} sz={80} />
      {/* часы на стене */}
      <Clock p={[-2.35, 2.5, -3.11]} r={0.28} hh={sec < 100 ? 10 : 2} mm={sec < 100 ? 7 : 0} />
      <Sign p={[1.95, 2.45, -3.11]} w={1.6} h={0.45} text="ПВЗ WERTY" bg="#e49b3c" fg="#1d2430" glow={0.45} sz={80} />
      {/* стеллажи с посылками (более 15 предметов в кадре) */}
      {[-0.2, 1.55].map((x, r) => <group key={r} position={[x, 0, -2.75]}>
        {[0, 1, 2].map((k) => <Box key={k} p={[0, 0.35 + k * 0.85, 0]} s={[1.5, 0.06, 0.65]} c="#536478" />)}
        {[-0.65, 0.65].map((sx) => <Box key={sx} p={[sx, 1.4, 0]} s={[0.06, 2.8, 0.65]} c="#536478" />)}
        {[0, 1, 2].flatMap((row) => [0, 1, 2].map((col) =>
          <Box key={row + "_" + col} p={[-0.45 + col * 0.45, 0.55 + row * 0.85, 0]}
            s={[0.34 + (col % 2) * 0.06, 0.32 + ((row + col) % 2) * 0.1, 0.34]}
            c={["#c29460", "#d3a875", "#b3814d", "#be9260"][(row * 3 + col + r) % 4]} />))}
      </group>)}
      {/* мониторы камер, огнетушитель, объявление, коврик, урна */}
      <CctvMonitor p={[3.6, 1.75, -1.35]} rotY={-Math.PI / 2} empty={cctvEmpty} sec={sec} />
      <Box p={[3.65, 0.45, -2.4]} s={[0.24, 0.75, 0.24]} c="#c0342b" r={0.35} />
      <Sign p={[-3.86, 1.8, -1.4]} w={0.7} h={0.95} text="КАМЕРЫ" bg="#e8e4d8" fg="#26313d" glow={0.15} rotY={Math.PI / 2} sz={52} />
      <Box p={[-0.5, 0.012, 1.6]} s={[2.2, 0.02, 0.9]} c="#263442" line={false} />
      <Box p={[2.9, 0.28, 1.2]} s={[0.38, 0.56, 0.38]} c="#465562" r={0.6} />
      {/* стеклянная входная дверь с конденсацией (за спиной клиентов) */}
      <Box p={[-1.2, 1.45, 2.9]} s={[1.3, 2.9, 0.08]} c="#223648" metal={0.4} />
      <mesh position={[-1.2, 1.55, 2.95]}><planeGeometry args={[1.05, 2.2]} />
        <meshStandardMaterial color="#6a8aa0" emissive="#7fa3c0" emissiveIntensity={0.18} roughness={0.2} transparent opacity={0.45} />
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
    <Box p={[0, 0.25, 0]} s={[0.55, 0.38, 0.04]} c="#252c35" />
    <mesh position={[0, 0.25, 0.024]}><planeGeometry args={[0.48, 0.3]} />
      <meshBasicMaterial color="#2c8fb8" toneMapped={false} /></mesh>
    <Box p={[0, 0.04, -0.02]} s={[0.06, 0.1, 0.06]} c="#252c35" />
  </group>
);

export const CctvMonitor: React.FC<{ p: V3; rotY?: number; empty?: boolean; sec: number }> =
  ({ p, rotY = 0, empty = false, sec }) => {
    const tex = useMemo(() => makeCctvTex(empty, sec), [empty, Math.floor(sec)]);
    return (<group position={p} rotation={[0, rotY, 0]}>
      <Box p={[0, 0, 0]} s={[0.95, 0.68, 0.06]} c="#202830" />
      <mesh position={[0, 0, 0.035]}><planeGeometry args={[0.86, 0.56]} />
        <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.9} roughness={0.3} />
      </mesh>
    </group>);
  };

export const PinnedMap: React.FC<{ p: V3; rotY?: number; scale?: number }> = ({ p, rotY = 0, scale = 1 }) => {
  const tex = useMemo(() => makeMapTex(), []);
  return (<group position={p} rotation={[0, rotY, 0]} scale={[scale, scale, scale]}>
    <mesh rotation={[0, -0.03, 0.02]} castShadow><planeGeometry args={[0.85, 1.06]} />
      <meshStandardMaterial map={tex} roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
    {[[-0.34, 0.5], [0.34, 0.48]].map(([x, y], i) =>
      <mesh key={i} position={[x, y, 0.012]} rotation={[0, 0, i ? -0.24 : 0.18]}>
        <planeGeometry args={[0.18, 0.055]} /><meshStandardMaterial color="#d9d6c4" transparent opacity={0.75} roughness={0.3} />
      </mesh>)}
  </group>);
};

// ---------- склад / угол с камерами и картой ----------
export const Warehouse: React.FC<{ sec: number; cctvEmpty?: boolean }> = ({ sec, cctvEmpty = true }) => {
  const floor = useMemo(() => noiseTex("#3c4650", "140,160,180", 31), []);
  return (<>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[9, 9]} /><meshStandardMaterial map={floor} roughness={0.55} color="#b8c3ce" />
    </mesh>
    <Box p={[0, 3.2, 0]} s={[9, 0.12, 9]} c="#28323e" line={false} />
    <Box p={[0, 1.6, -3.5]} s={[9, 3.2, 0.14]} c="#374656" line={false} />
    <Box p={[-4.4, 1.6, 0]} s={[0.14, 3.2, 9]} c="#2d3b49" line={false} />
    <Box p={[4.4, 1.6, 0]} s={[0.14, 3.2, 9]} c="#2d3b49" line={false} />
    {/* высокие стеллажи с коробками */}
    {[-3.0, 1.9].map((x, r) => <group key={r} position={[x, 0, -2.6]}>
      {[0, 1, 2, 3].map((k) => <Box key={k} p={[0, 0.3 + k * 0.75, 0]} s={[1.9, 0.06, 0.9]} c="#485a6c" />)}
      {[-0.92, 0.92].map((sx) => <Box key={sx} p={[sx, 1.6, 0]} s={[0.07, 3.2, 0.9]} c="#485a6c" />)}
      {[0, 1, 2, 3].flatMap((row) => [0, 1, 2, 3].map((col) =>
        <Box key={row + "_" + col} p={[-0.66 + col * 0.44, 0.5 + row * 0.75, 0]}
          s={[0.36, 0.34 + ((row + col) % 2) * 0.12, 0.4]}
          c={["#b88956", "#c99b68", "#a97848", "#d0a574"][(row * 4 + col + r) % 4]} />))}
    </group>)}
    {/* угол-колонна, из-за которого выглядывает Артём */}
    <Box p={[0.5, 1.6, -0.8]} s={[0.55, 3.2, 1.2]} c="#415265" />
    {/* лампа под потолком */}
    <Box p={[0.4, 3.0, -0.4]} s={[0.7, 0.06, 0.2]} c="#fff0d0" e="#ffd29a" ei={1.5} line={false} />
    <Box p={[0.4, 3.09, -0.4]} s={[0.06, 0.2, 0.06]} c="#2b3440" />
    {/* монитор камер на стене */}
    <CctvMonitor p={[3.9, 1.85, -1.0]} rotY={-Math.PI / 2} empty={cctvEmpty} sec={sec} />
    <CctvMonitor p={[3.9, 1.1, -1.0]} rotY={-Math.PI / 2} empty={false} sec={sec} />
    {/* карта, приколотая скотчем в углу */}
    <PinnedMap p={[4.25, 1.6, -2.35]} rotY={-Math.PI / 2} scale={1.15} />
    <Box p={[3.9, 0.42, 0.1]} s={[0.65, 0.84, 0.65]} c="#a87b4c" />
  </>);
};

// ---------- морось / снег (детерминировано по времени) ----------
export const SnowFlakes: React.FC<{ count?: number }> = ({ count = 90 }) => {
  const sec = useSec();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const arr = new Float32Array(count * 3);
    let s = 9123;
    const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let i = 0; i < count; i++) arr[i * 3] = rnd() * 10 - 5;
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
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
    <pointsMaterial color="#dceaff" size={0.035} sizeAttenuation transparent opacity={0.55} depthWrite={false} />
  </points>;
};

export { bonkAt };
