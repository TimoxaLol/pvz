// Deterministic software 3D background renderer (Canvas 2D perspective projection).
// Full 3D world + moving virtual camera, no WebGL dependency: fast and reliable
// on CPU cloud runners. Every frame depends only on `t`, so chunks render in any order.
import { CUE } from "./timing";

const W = 540, H = 960;
type V3 = [number, number, number];
type P2 = [number, number];

interface Face {
  pts: V3[];
  color: V3; // rgb 0..255
  emissive?: number; // 0..1 unlit contribution
  stroke?: string;
  z?: number;
  proj?: P2[];
  tag?: string;
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

interface CamKey { t: number; eye: V3; aim: V3; fov: number }
const CAM_KEYS: CamKey[] = [
  { t: 0,     eye: [-6.5, 2.6, 11.5], aim: [0, 2.4, 1.5], fov: 48 },   // ПВЗ facade at night
  { t: 17.1,  eye: [-2.0, 2.1, 7.5],  aim: [0, 2.0, 2.0], fov: 46 },   // Артём arrives
  { t: 26.6,  eye: [-1.8, 2.0, 6.2],  aim: [0.3, 1.5, 3.6], fov: 44 }, // Gazelle rear doors
  { t: 37.5,  eye: [-0.8, 1.8, 4.4],  aim: [0.3, 1.5, 3.4], fov: 36 }, // stopwatch
  { t: 45.6,  eye: [0.4, 2.2, 2.0],   aim: [0.2, 1.4, 5.0], fov: 50 }, // Gazelle drives off
  { t: 51.5,  eye: [1.2, 2.2, -0.4],  aim: [-1.1, 1.4, -1.0], fov: 46 }, // desk inside
  { t: 63.4,  eye: [0.6, 2.0, 0.4],   aim: [-0.9, 1.5, -0.8], fov: 44 }, // Пётр
  { t: 72.4,  eye: [0.2, 1.9, 0.2],   aim: [-0.3, 1.6, -0.7], fov: 34 }, // whisper close-up
  { t: 84.0,  eye: [0.8, 2.0, 1.4],   aim: [-0.4, 1.7, -0.8], fov: 46 }, // Безликий enters
  { t: 95.0,  eye: [-0.2, 1.9, 0.0],  aim: [0.6, 1.9, -1.0], fov: 34 }, // blank face description
  { t: 113.0, eye: [-0.3, 1.8, -0.3], aim: [0.5, 2.0, -1.0], fov: 34 }, // look him in the face
  { t: 122.0, eye: [1.0, 2.1, 0.6],   aim: [-1.0, 1.5, -1.2], fov: 44 }, // gaunt client
  { t: 137.0, eye: [3.3, 2.3, -1.4],  aim: [4.8, 2.0, -2.2], fov: 42 }, // CCTV monitors
  { t: 142.5, eye: [2.2, 2.0, -2.8],  aim: [4.8, 1.8, -4.5], fov: 40 }, // peek from warehouse corner
  { t: 148.5, eye: [2.4, 2.0, -3.2],  aim: [4.8, 1.8, -5.2], fov: 36 }, // forest map in the corner
  { t: 159.5, eye: [1.0, 2.0, -1.0],  aim: [0.0, 1.7, -5.5], fov: 48 }, // clock 02:00 / empty warehouse
  { t: 180,   eye: [0.0, 2.0, -1.0],  aim: [0.0, 1.7, -5.5], fov: 48 },
];

function camAt(t: number): { eye: V3; aim: V3; fov: number } {
  let i = 0;
  while (i < CAM_KEYS.length - 2 && t > CAM_KEYS[i + 1].t) i++;
  const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
  const u = Math.max(0, Math.min(1, (t - a.t) / Math.max(0.001, b.t - a.t)));
  const s = u * u * (3 - 2 * u);
  const lerp3 = (p: V3, q: V3): V3 => [
    p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s,
  ];
  const eye = lerp3(a.eye, b.eye);
  eye[0] += Math.sin(t * 1.3) * 0.035;
  eye[1] += Math.cos(t * 1.7) * 0.02;
  return { eye, aim: lerp3(a.aim, b.aim), fov: a.fov + (b.fov - a.fov) * s };
}

// ---------- geometry helpers ----------
function quad(faces: Face[], pts: V3[], color: V3, emissive = 0, stroke?: string, tag?: string) {
  faces.push({ pts, color, emissive, stroke, tag });
}
function box(faces: Face[], c: V3, size: V3, color: V3, emissive = 0, stroke?: string) {
  const [x, y, z] = c, [w, h, d] = size;
  const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, z0 = z - d / 2, z1 = z + d / 2;
  quad(faces, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], color, emissive, stroke); // +Z
  quad(faces, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], color, emissive, stroke); // -Z
  quad(faces, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], color, emissive, stroke); // +X
  quad(faces, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], color, emissive, stroke); // -X
  quad(faces, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], color, emissive, stroke); // +Y
  quad(faces, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], color, emissive, stroke); // -Y
}

function buildWorld(t: number): Face[] {
  const F: Face[] = [];
  const WALL: V3 = [42, 56, 76], WALL2: V3 = [30, 42, 59];
  const SNOW: V3 = [48, 62, 80], DARK: V3 = [18, 26, 38];
  const INK = "rgba(4,8,16,0.55)";

  // snowy ground + subtle road strip
  quad(F, [[-30, 0, 30], [30, 0, 30], [30, 0, -30], [-30, 0, -30]], SNOW);
  quad(F, [[-2.2, 0.01, 30], [2.2, 0.01, 30], [2.2, 0.01, -30], [-2.2, 0.01, -30]], [26, 36, 50]);

  // ПВЗ shell
  box(F, [0, 2.2, -6.2], [10, 4.4, 0.3], WALL, 0, INK);
  box(F, [-5, 2.2, -2.3], [0.3, 4.4, 8.0], WALL2, 0, INK);
  box(F, [5, 2.2, -2.3], [0.3, 4.4, 8.0], WALL2, 0, INK);
  box(F, [0, 4.5, -2.3], [10.6, 0.3, 8.4], DARK, 0, INK);
  box(F, [0, 0.05, -2.3], [10, 0.1, 8], [43, 54, 70]);

  // front facade pillars + ПВЗ sign header
  for (const x of [-5, -1.7, 1.7, 5]) box(F, [x, 2.2, 1.7], [0.25, 4.4, 0.35], [51, 68, 92], 0, INK);
  box(F, [0, 4.05, 1.7], [10.4, 0.75, 0.4], [26, 44, 68], 0.22, INK);
  quad(F, [[-3.8, 3.75, 1.93], [3.8, 3.75, 1.93], [3.8, 4.35, 1.93], [-3.8, 4.35, 1.93]], [255, 180, 84], 0.95, undefined, "sign");
  // translucent glass panes (only upper dark edge so interior stays visible)
  quad(F, [[-4.8, 3.35, 1.75], [4.8, 3.35, 1.75], [4.8, 3.72, 1.75], [-4.8, 3.72, 1.75]], [110, 150, 185], 0.4);

  // ceiling fluorescent panel
  box(F, [0, 4.28, -2.4], [4.2, 0.08, 0.7], [210, 238, 255], 0.95);

  // counter / desk + scanner + PC
  box(F, [-1.2, 0.53, -0.6], [3.4, 1.05, 0.85], [108, 82, 60], 0, INK);
  box(F, [-1.2, 1.08, -0.6], [3.6, 0.08, 1.0], [142, 108, 78], 0, INK);
  box(F, [-0.4, 1.4, -0.8], [0.7, 0.5, 0.08], [16, 24, 32], 0.15, INK);
  quad(F, [[-0.7, 1.22, -0.75], [-0.1, 1.22, -0.75], [-0.1, 1.58, -0.75], [-0.7, 1.58, -0.75]], [40, 120, 150], 0.8);

  // shelves with parcels at the back wall
  let seed = 17;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let row = 0; row < 3; row++) box(F, [0, 0.9 + row * 1.05, -5.5], [8.4, 0.08, 0.9], [62, 75, 92], 0, INK);
  for (let i = 0; i < 22; i++) {
    const pw = 0.35 + rnd() * 0.45, ph = 0.3 + rnd() * 0.35, pd = 0.35 + rnd() * 0.35;
    const shade: V3 = [150 + Math.floor(rnd() * 25), 118 + Math.floor(rnd() * 20), 82 + Math.floor(rnd() * 15)];
    box(F, [-3.7 + (i % 11) * 0.72, 0.94 + Math.floor(i / 11) * 1.05 + ph / 2, -5.45], [pw, ph, pd], shade, 0, INK);
  }

  // CCTV monitors on the right wall
  for (let i = 0; i < 3; i++) {
    quad(F, [[4.82, 1.57 + i, -2.65 + i * 0.35], [4.82, 1.57 + i, -1.75 + i * 0.35],
      [4.82, 2.43 + i, -1.75 + i * 0.35], [4.82, 2.43 + i, -2.65 + i * 0.35]], [12, 24, 28], 0.7, "#7bd8c0", i === 0 ? "cctv" : undefined);
  }

  // wall clock
  const handAngle = -(t / 180) * Math.PI * 1.2;
  quad(F, [[-2.82, 2.83, -6.02], [-1.98, 2.83, -6.02], [-1.98, 3.67, -6.02], [-2.82, 3.67, -6.02]], [228, 226, 216], 0.85, "#1b1c22", "clock");
  const cx = -2.4, cy = 3.25, cz = -6.0;
  quad(F, [[cx, cy, cz], [cx + Math.sin(handAngle) * 0.06, cy + Math.cos(handAngle) * 0.06, cz],
    [cx + Math.sin(handAngle) * 0.3 + 0.03, cy + Math.cos(handAngle) * 0.3, cz],
    [cx + Math.sin(handAngle) * 0.3 - 0.03, cy + Math.cos(handAngle) * 0.3, cz]], [20, 20, 26], 0.9);

  // forest map pinned in the corner
  quad(F, [[4.82, 1.05, -5.9], [4.82, 1.05, -4.5], [4.82, 2.47, -4.5], [4.82, 2.47, -5.9]],
    [215, 202, 174], 0.85, "#4b3a28", "map");

  // street lamp + sodium glow
  box(F, [3.6, 2.5, 4.2], [0.12, 5.0, 0.12], [43, 51, 63]);
  box(F, [3.0, 4.95, 4.2], [1.2, 0.1, 0.12], [43, 51, 63]);
  box(F, [2.45, 4.82, 4.2], [0.32, 0.24, 0.32], [255, 207, 128], 1);

  // pine trees along the road
  for (let i = 0; i < 14; i++) {
    const x = -14 + i * 2.2, z = 9 + (i % 3) * 2.4;
    box(F, [x, 0.7, z], [0.18, 1.4, 0.18], [45, 33, 27]);
    quad(F, [[x, 4.2, z], [x - 0.85, 1.0, z], [x + 0.85, 1.0, z]], [20, 42, 44], 0, INK);
    quad(F, [[x, 4.2, z], [x, 1.0, z - 0.85], [x, 1.0, z + 0.85]], [16, 34, 36], 0, INK);
  }

  // Gazelle van (rear doors face the ПВЗ); drives off at CUE.gazelleLeave
  const leave = Math.max(0, t - CUE.gazelleLeave);
  const gx = 0.3 + leave * 0.7, gz = 4.5 + leave * 4.6;
  const van: V3 = [214, 222, 232], stripe: V3 = [30, 95, 168], tire: V3 = [17, 19, 23];
  box(F, [gx, 1.4, gz], [2.2, 2.0, 4.0], van, 0, INK);
  // blue livery stripe on both sides and rear
  box(F, [gx, 1.15, gz], [2.24, 0.32, 4.02], stripe, 0.1);
  // rear door seam + handles
  quad(F, [[gx - 0.03, 0.45, gz - 2.02], [gx + 0.03, 0.45, gz - 2.02], [gx + 0.03, 2.35, gz - 2.02], [gx - 0.03, 2.35, gz - 2.02]], [80, 88, 100]);
  // cab + windshield
  box(F, [gx, 1.25, gz + 2.5], [2.1, 1.75, 1.25], [194, 204, 214], 0, INK);
  quad(F, [[gx - 0.92, 1.26, gz + 3.14], [gx + 0.92, 1.26, gz + 3.14], [gx + 0.92, 2.0, gz + 3.14], [gx - 0.92, 2.0, gz + 3.14]], [24, 44, 62], 0.35);
  for (const wx of [-1.05, 1.05]) for (const wz of [-1.25, 1.7]) box(F, [gx + wx, 0.43, gz + wz], [0.24, 0.84, 0.84], tire);
  for (const lx of [-0.75, 0.75]) box(F, [gx + lx, 1.0, gz + 3.15], [0.32, 0.2, 0.06], [255, 240, 200], 1);
  for (const lx of [-0.8, 0.8]) box(F, [gx + lx, 1.0, gz - 2.03], [0.26, 0.18, 0.06], [220, 48, 36], 1);

  return F;
}

// ---------- projection + shading ----------
const MOON = norm([-0.5, 0.85, -0.4]);
const LAMP_POS: V3 = [2.45, 4.82, 4.2];
const INDOOR_POS: V3 = [0, 3.8, -2.4];

function project(p: V3, eye: V3, fwd: V3, right: V3, up: V3, focal: number): P2 | null {
  const d = sub(p, eye);
  const z = dot(d, fwd);
  if (z < 0.12) return null;
  return [W / 2 + (dot(d, right) / z) * focal, H / 2 - (dot(d, up) / z) * focal];
}

function shade(f: Face, eye: V3, t: number): string {
  const e = f.emissive ?? 0;
  if (e >= 0.99) return `rgb(${f.color[0]},${f.color[1]},${f.color[2]})`;
  const a = sub(f.pts[1], f.pts[0]), b = sub(f.pts[2], f.pts[0]);
  const n = norm(cross(a, b));
  const center: V3 = [
    f.pts.reduce((s, p) => s + p[0], 0) / f.pts.length,
    f.pts.reduce((s, p) => s + p[1], 0) / f.pts.length,
    f.pts.reduce((s, p) => s + p[2], 0) / f.pts.length,
  ];
  const toLamp = norm(sub(LAMP_POS, center));
  const toIndoor = norm(sub(INDOOR_POS, center));
  const dLamp = Math.hypot(...sub(LAMP_POS, center));
  const dInd = Math.hypot(...sub(INDOOR_POS, center));
  const flicker = 0.94 + Math.sin(t * 11) * 0.035 + Math.sin(t * 3.7) * 0.025;
  const moon = Math.max(0, dot(n, MOON)) * 0.72;
  const lamp = Math.max(0, dot(n, toLamp)) * (16 / (dLamp * dLamp + 4)) * 1.5 * flicker;
  const indoor = Math.max(0, dot(n, toIndoor)) * (18 / (dInd * dInd + 4)) * 1.4;
  const light = 0.34 + moon + lamp + indoor + (toLamp[1] < 0 ? 0 : 0);
  const k = Math.min(1.45, light) * (1 - e) + e * 1.2;
  const fog = Math.max(0, Math.min(0.72, ((f.z ?? 10) - 6) * 0.025));
  const fogC: V3 = [11, 21, 38];
  const out = f.color.map((c, i) => Math.round(Math.min(255, c * k * (1 - fog) + fogC[i] * fog)));
  return `rgb(${out[0]},${out[1]},${out[2]})`;
}

// Deterministic snow positions
const SNOW_N = 420;
let sseed = 991;
const srnd = () => { sseed = (sseed * 1103515245 + 12345) & 0x7fffffff; return sseed / 0x7fffffff; };
const SNOW_BASE: V3[] = Array.from({ length: SNOW_N }, () => [(srnd() - 0.5) * 24, srnd() * 9, (srnd() - 0.5) * 24]);

function drawLabel(g: CanvasRenderingContext2D, tag: string, proj: P2[], scale: number) {
  const xs = proj.map(p => p[0]), ys = proj.map(p => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const w = Math.max(...xs) - Math.min(...xs);
  const h = Math.max(...ys) - Math.min(...ys);
  if (w < 20 || h < 8) return;
  g.save();
  g.translate(cx, cy);
  if (tag === "sign") {
    g.fillStyle = "#ffc266";
    g.font = `900 ${Math.min(24, h * 0.55)}px Arial`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("ПВЗ  •  НОЧНАЯ СМЕНА", 0, 0);
  } else if (tag === "map") {
    g.fillStyle = "#4d6649";
    g.font = `900 ${Math.min(14, w * 0.14)}px Arial`;
    g.textAlign = "center";
    g.fillText("ЛЕС · ДОМ", 0, -h * 0.2);
    g.fillStyle = "#1a120c";
    g.font = `900 ${Math.min(12, w * 0.12)}px Arial`;
    g.fillText("СМОТРИТЕЛЬ", 0, h * 0.32);
  } else if (tag === "cctv") {
    g.fillStyle = "#7bd8c0";
    g.font = `bold ${Math.min(11, h * 0.16)}px monospace`;
    g.textAlign = "left";
    g.fillText("CAM 01", -w * 0.42, -h * 0.34);
  } else if (tag === "clock") {
    g.strokeStyle = "#16171d"; g.lineWidth = 2;
    g.font = `bold ${Math.min(12, h * 0.16)}px Arial`;
    g.textAlign = "center"; g.textBaseline = "middle";
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
      g.fillText(String(n), Math.cos(a) * w * 0.36, Math.sin(a) * h * 0.36);
    }
  }
  g.restore();
  void scale;
}

/** Render one deterministic 3D frame into the canvas. */
export function render3d(canvas: HTMLCanvasElement, t: number) {
  const g = canvas.getContext("2d");
  if (!g) return;
  // deep night gradient sky
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#050b18"); sky.addColorStop(0.55, "#0d1b30"); sky.addColorStop(1, "#14243a");
  g.fillStyle = sky; g.fillRect(0, 0, W, H);

  const cam = camAt(t);
  const fwd = norm(sub(cam.aim, cam.eye));
  const right = norm(cross(fwd, [0, 1, 0]));
  const up = cross(right, fwd);
  const focal = (H / 2) / Math.tan((cam.fov * Math.PI) / 360);

  const faces = buildWorld(t);
  // project + backface cull + depth sort (painter's algorithm)
  const vis: Face[] = [];
  for (const f of faces) {
    const proj: P2[] = [];
    let ok = true, zSum = 0;
    for (const p of f.pts) {
      const q = project(p, cam.eye, fwd, right, up, focal);
      if (!q) { ok = false; break; }
      proj.push(q);
      zSum += dot(sub(p, cam.eye), fwd);
    }
    if (!ok) continue;
    // cull faces turned away from camera
    const n = norm(cross(sub(f.pts[1], f.pts[0]), sub(f.pts[2], f.pts[0])));
    const center: V3 = [
      f.pts.reduce((s, p) => s + p[0], 0) / f.pts.length,
      f.pts.reduce((s, p) => s + p[1], 0) / f.pts.length,
      f.pts.reduce((s, p) => s + p[2], 0) / f.pts.length,
    ];
    if (dot(n, sub(cam.eye, center)) <= 0 && !f.tag) continue;
    f.proj = proj;
    f.z = zSum / f.pts.length;
    vis.push(f);
  }
  vis.sort((a, b) => (b.z ?? 0) - (a.z ?? 0));

  for (const f of vis) {
    const p = f.proj!;
    g.beginPath();
    g.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]);
    g.closePath();
    g.fillStyle = shade(f, cam.eye, t);
    g.fill();
    if (f.stroke) { g.strokeStyle = f.stroke; g.lineWidth = 1.4; g.stroke(); }
    if (f.tag) drawLabel(g, f.tag, p, focal);
  }

  // 3D snow / powder particles in front of the world
  g.fillStyle = "rgba(230,242,255,0.78)";
  for (let i = 0; i < SNOW_N; i++) {
    const b = SNOW_BASE[i];
    const p: V3 = [
      ((b[0] + Math.sin(t * 0.7 + i) * 0.3 + 12) % 24 + 24) % 24 - 12,
      ((b[1] - t * (0.9 + (i % 5) * 0.18)) % 9 + 9) % 9,
      b[2],
    ];
    const q = project(p, cam.eye, fwd, right, up, focal);
    if (!q || q[0] < 0 || q[0] > W || q[1] < 0 || q[1] > H) continue;
    const z = dot(sub(p, cam.eye), fwd);
    const r = Math.max(0.8, Math.min(3.6, focal * 0.018 / z));
    g.globalAlpha = Math.max(0.2, Math.min(0.85, 12 / (z + 6)));
    g.beginPath(); g.arc(q[0], q[1], r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;

  // warm sodium lamp halo when outside
  if (t < 52) {
    const lamp = project(LAMP_POS, cam.eye, fwd, right, up, focal);
    if (lamp) {
      const halo = g.createRadialGradient(lamp[0], lamp[1], 2, lamp[0], lamp[1], 95);
      halo.addColorStop(0, "rgba(255,190,100,0.42)");
      halo.addColorStop(1, "rgba(255,190,100,0)");
      g.fillStyle = halo; g.fillRect(lamp[0] - 95, lamp[1] - 95, 190, 190);
    }
  }
}
