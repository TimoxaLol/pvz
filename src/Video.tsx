// Ночная смена в ПВЗ «Werty» — 25 шотов по таймингам голоса, дудлы в 3D (three.js),
// детализированный реквизит, мягкий свет и реальные тени, активная камера, походка и мимика.
import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { FPS, Scene3D, Doodle, Actor, REST_F, REST_B, HIP, HEAD_Z } from "./kit";
import { Asphalt, StreetLamp, Pine, Facade, Gazelle, Stopwatch, Counter, Warehouse, SnowFlakes } from "./props";
import plan from "./plan.json";

const { fontFamily } = loadFont("normal", { weights: ["900"], subsets: ["latin", "cyrillic"] });

// ================================================================ ПЕРСОНАЖИ (разные силуэты, цвета, одежда)
// Артём: синяя рабочая куртка-жилет с бейджем и ланьярдом, каштановые взъерошенные волосы,
// всё время за стойкой выдачи; эмоции меняются по словам.
const ARTEM: Actor = {
  pos: [-0.75, 0, -0.32], seed: 1, scale: 0.96,
  look: { body: "#2f6fb5", hair: "messy", hairColor: "#3b271c", skin: "#f2d8c2",
    outfit: "vest", lanyard: true, badge: "WERTY", trousers: "#273444", shoes: "#1b2027", build: 1.0 },
  expr: [
    [0, "neutral"], [11.5, "curious"], [15.2, "grin"], [17.07, "neutral"],
    [25.8, "curious"], [33.63, "neutral"], [40.7, "nervous"], [44.5, "realize"],
    [50.2, "neutral"], [55.93, "nervous"], [61.5, "realize"], [63.47, "neutral"],
    [69.53, "nervous"], [79.57, "shock"], [81.7, "smug"], [85.23, "realize"],
    [87.3, "shock"], [92.3, "nervous"], [104.73, "pale"], [108.0, "nervous"],
    [111.9, "pale"], [112.99, "shock"], [118.23, "stern"], [121.47, "nervous"],
    [130.9, "realize"], [136.5, "shock"], [140.83, "shock"], [142.89, "pale"],
    [149.23, "shock"], [152.0, "realize"], [156.5, "pale"], [159.37, "nervous"],
    [166.13, "realize"], [170.47, "shock"],
  ],
  handF: [
    [0, REST_F[0], REST_F[1]], [40.4, REST_F[0], REST_F[1]], [40.7, -0.42, HEAD_Z - 0.15], [43.5, -0.42, HEAD_Z - 0.15], [43.8, REST_F[0], REST_F[1]],
    [107.8, REST_F[0], REST_F[1]], [108.1, -0.36, HIP + 0.35], [111.3, -0.36, HIP + 0.35], [111.6, REST_F[0], REST_F[1]],
    [142.6, REST_F[0], REST_F[1]], [142.9, -0.44, 1.35], [148.6, -0.44, 1.35], [149.0, REST_F[0], REST_F[1]],
  ],
  lean: [[69.2, 0, 0], [69.6, 0.13, 0], [79.4, 0.13, 0], [79.7, 0, 0]],
  talk: [[0.2, 6.6], [15.2, 17.0], [40.7, 43.5], [54.0, 55.8], [61.0, 63.2], [108.0, 111.3], [142.9, 148.8], [159.4, 166.0], [170.5, 175.0]],
  walk: [[17.07, -0.6, 5.8], [20.5, -1.2, 3.3], [25.8, -0.9, 2.4]],
};

// Доставщик: широкий тёмно-синий парка с оранжевой полосой, чёрная кепка, короткая стрижка.
const COURIER: Actor = {
  pos: [0.9, 0, 3.4], seed: 2, scale: 1.02,
  look: { body: "#24344a", hair: "buzz", hairColor: "#1b1a1c", hat: "#c96b27", hatStyle: "cap",
    outfit: "courier", trousers: "#1e2733", shoes: "#15191f", build: 1.18, skin: "#e5c6ab" },
  expr: [[0, "stern"], [37.5, "blank"], [45.6, "stern"]],
  handB: [[0, REST_B[0], REST_B[1]], [37.2, REST_B[0], REST_B[1]], [37.5, 0.42, HEAD_Z - 0.22], [45.4, 0.42, HEAD_Z - 0.22], [45.7, REST_B[0], REST_B[1]]],
  hidden: [[48.0, 200]],
};

// Пётр: плотный, ушанка, седая борода, очки, оливковое пальто, пакет/посылка.
const PYOTR: Actor = {
  pos: [-0.15, 0, 1.25], seed: 3, scale: 0.98,
  look: { body: "#5b6b52", hair: "bowl", hairColor: "#77726b", hat: "#3b4552", hatStyle: "ushanka",
    beard: "#8e8981", glasses: true, outfit: "coat", scarf: "#8a4a3a",
    trousers: "#343a42", shoes: "#1e2228", build: 1.14, skin: "#e8cdb4" },
  expr: [[63.47, "neutral"], [69.53, "whisper"], [79.57, "smug"]],
  handF: [[63.4, REST_F[0], REST_F[1]], [66.0, -0.36, HIP + 0.42], [69.4, -0.36, HIP + 0.42], [69.7, REST_F[0], REST_F[1]],
    [79.4, REST_F[0], REST_F[1]], [79.6, -0.38, HIP + 0.24], [80.5, -0.38, HIP + 0.24], [80.8, REST_F[0], REST_F[1]]],
  talk: [[69.53, 79.56]],
  walk: [[63.47, 2.3, 1.5], [67.0, 0.15, 1.25], [79.57, 0.15, 1.25], [81.7, 2.6, 1.7]],
  hidden: [[81.8, 200]],
};

// Безликий: высокий, худой, чёрное длинное пальто, светлые приглаженные волосы под шапкой,
// телефон в руке, гладкая восковая кожа без черт.
const FACELESS: Actor = {
  pos: [0.55, 0, 1.3], seed: 4, scale: 1.06,
  look: { body: "#1e232c", hair: "slick", hairColor: "#c8c1b4", hat: "#252a33", hatStyle: "beanie",
    variant: "faceless", outfit: "coat", prop: "phone", scarf: "#343a44",
    trousers: "#181c24", shoes: "#12151b", build: 0.88, skin: "#f1ece2" },
  expr: [[0, "blank"]],
  handF: [[0, REST_F[0], REST_F[1]], [87.3, -0.24, HIP + 0.5], [118.2, -0.24, HIP + 0.5]],
  walk: [[87.3, 2.4, 1.5], [91.5, 0.55, 1.3], [118.23, 0.55, 1.3], [121.4, 2.8, 2.4]],
  hidden: [[121.5, 200]],
};

// «Тощая кожа»: очень высокий, узкий, рваное пальто, редкие седые длинные волосы, распечатка.
const GAUNT: Actor = {
  pos: [0.6, 0, 1.3], seed: 5, scale: 1.10,
  look: { body: "#4a443a", hair: "long", hairColor: "#6d665c", variant: "gaunt", outfit: "ragged",
    prop: "clipboard", trousers: "#3a352f", shoes: "#221e1a", build: 0.72, skin: "#d8d2c2" },
  expr: [[0, "blank"], [130.9, "stern"], [149.2, "blank"]],
  handF: [[0, -0.32, HIP + 0.05], [130.9, -0.32, HIP + 0.05], [131.1, -0.44, HIP + 0.62], [149.2, -0.44, HIP + 0.62]],
  walk: [[121.47, 2.3, 1.6], [125.0, 0.6, 1.3]],
  hidden: [[149.3, 200]],
};

// ================================================================ ДЕКОРАЦИИ ШОТОВ
const Exterior: React.FC<{ sec: number }> = ({ sec }) => (<>
  <Asphalt /><StreetLamp /><Facade sec={sec} />
  {[-8.5, -6.2, -4.7, 5.2, 6.8, 8.4].map((x, i) => <Pine key={i} p={[x, 0, 5.5 + (i % 3) * 2.4]} h={3.8 + (i % 3) * 0.7} />)}
  {[-6.5, -4.2, 4.4, 6.3, 8.1].map((x, i) => <Pine key={"b" + i} p={[x, 0, -4 - (i % 2) * 2]} h={4.2 + (i % 2) * 0.8} />)}
  <SnowFlakes />
</>);

const Interior: React.FC<{ sec: number; mapVisible?: boolean; cctvEmpty?: boolean }> = ({ sec, mapVisible, cctvEmpty }) =>
  <Counter sec={sec} mapVisible={mapVisible} cctvEmpty={cctvEmpty} />;

const FinaleCard: React.FC = () => {
  const t = 170.47 + useCurrentFrame() / FPS;
  const a = interpolate(t, [170.47, 171.0], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const b = interpolate(t, [171.6, 172.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const c = interpolate(t, [172.5, 173.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: "#05070b", justifyContent: "center", alignItems: "center", fontFamily, color: "#fff" }}>
      <div style={{ position: "absolute", top: 560, fontSize: 82, fontWeight: 900, textAlign: "center",
        opacity: a, transform: `scale(${interpolate(a, [0, 1], [0.9, 1])})`, textShadow: "0 8px 30px rgba(0,0,0,0.8)" }}>
        Что будешь делать?
      </div>
      <div style={{ position: "absolute", top: 800, fontSize: 66, fontWeight: 900, color: "#ffc266", opacity: b, textAlign: "center" }}>
        Отдашь заказ
      </div>
      <div style={{ position: "absolute", top: 920, fontSize: 46, fontWeight: 900, color: "#aab4c4", opacity: b }}>или</div>
      <div style={{ position: "absolute", top: 1020, fontSize: 56, fontWeight: 900, opacity: c, textAlign: "center", maxWidth: 900, lineHeight: 1.2 }}>
        Уйдёшь из ПВЗ к старому леснику в лесу
      </div>
    </AbsoluteFill>
  );
};

// ================================================================ 25 ШОТОВ (секунды голоса)
// Активная камера: наезд, боковой параллакс, смена ракурса и fov внутри каждого шота.
type CamK = [number, [number, number, number], [number, number, number], number?];
const cam = (...keys: CamK[]) => keys;
const k = (t: number, p: [number, number, number], l: [number, number, number], fov = 74): CamK => [t, p, l, fov];

const SHOTS: { t0: number; t1: number; el: React.ReactNode }[] = [
  // 0: 0–6.70 — хук: ПВЗ в лесу, Артём подходит под моросью
  { t0: 0, t1: 6.70, el: (
    <Scene3D t0={0} cam={cam(
      k(0, [-3.6, 2.1, 10.4], [0, 1.8, 2.4], 70),
      k(3.2, [-2.5, 1.75, 8.6], [-0.2, 1.75, 2.6], 74),
      k(6.7, [-1.4, 1.5, 7.0], [-0.4, 1.6, 2.5], 76))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 9, 28]}>
      <Exterior sec={0} />
      <Doodle a={{ ...ARTEM, pos: [-1.1, 0, 7.2], walk: [[0, -1.1, 7.2], [6.7, -1.2, 4.4]] }} />
    </Scene3D>) },
  // 1: 6.70–17.07 — «одна дорога, лес за спиной»: проезд по дороге к фасаду
  { t0: 6.70, t1: 17.07, el: (
    <Scene3D t0={6.70} cam={cam(
      k(6.70, [4.2, 2.2, 10.2], [-0.4, 1.9, 2.0], 72),
      k(11.8, [2.6, 1.85, 8.0], [-0.3, 1.85, 2.1], 74),
      k(17.07, [0.7, 1.55, 6.5], [-0.4, 1.75, 2.2], 76))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 9, 28]}>
      <Exterior sec={6.7} />
    </Scene3D>) },
  // 2: 17.07–25.80 — Артём приходит, вывеска светится в мороси
  { t0: 17.07, t1: 25.80, el: (
    <Scene3D t0={17.07} cam={cam(
      k(17.07, [-2.6, 1.45, 6.9], [-0.6, 1.5, 3.2], 74),
      k(21.5, [-1.9, 1.4, 5.7], [-0.6, 1.5, 3.0], 72),
      k(25.8, [-1.2, 1.35, 4.9], [-0.5, 1.45, 3.0], 70))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 8, 24]}>
      <Exterior sec={17.07} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 3: 25.80–33.63 — Газель с задней двери, посылки по рельсу, расписка
  { t0: 25.80, t1: 33.63, el: (
    <Scene3D t0={25.80} cam={cam(
      k(25.80, [3.9, 1.5, 2.4], [0.2, 1.3, 4.4], 74),
      k(29.8, [3.2, 1.35, 2.8], [0.3, 1.25, 4.2], 70),
      k(33.63, [2.3, 1.3, 3.2], [0.4, 1.25, 4.0], 68))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 8, 22]}>
      <Exterior sec={25.80} /><Gazelle leave={0} sec={25.80} />
      <Doodle a={{ ...ARTEM, pos: [-0.9, 0, 3.2], walk: undefined }} />
      <Doodle a={COURIER} />
    </Scene3D>) },
  // 4: 33.63–40.70 — доставщик достаёт секундомер и щёлкает пальцем (секундомер в его руке)
  { t0: 33.63, t1: 40.70, el: (
    <Scene3D t0={33.63} cam={cam(
      k(33.63, [2.6, 1.45, 2.7], [0.9, 1.25, 3.5], 72),
      k(37.6, [2.05, 1.3, 2.85], [1.1, 1.15, 3.45], 64),
      k(40.7, [1.6, 1.28, 2.95], [1.1, 1.1, 3.45], 62))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 8, 22]}>
      <Exterior sec={33.63} /><Gazelle leave={0} sec={33.63} />
      <Stopwatch p={[1.30, 0.78, 3.48]} sec={2.2 + Math.max(0, 33.63 + 4.0 - 37.63)} scale={0.62} hand />
      <Doodle a={COURIER} />
    </Scene3D>) },
  // 5: 40.70–50.20 — «А чего это ты запустил?» — Газель уезжает в лес
  { t0: 40.70, t1: 50.20, el: (
    <Scene3D t0={40.70} cam={cam(
      k(40.70, [3.3, 1.5, 2.6], [0.3, 1.3, 4.8], 76),
      k(45.6, [2.7, 1.4, 2.7], [0.35, 1.25, 6.2], 72),
      k(50.2, [2.0, 1.35, 2.9], [0.3, 1.2, 8.5], 68))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 8, 24]}>
      <Exterior sec={40.70} />
      <Gazelle leave={Math.min(1.4, Math.max(0, (40.70 + 4.9 - 45.6) / 4.5))} sec={40.70 + 4.9} />
      <Doodle a={{ ...ARTEM, pos: [-0.9, 0, 3.2], walk: undefined }} />
      <Doodle a={COURIER} />
    </Scene3D>) },
  // 6: 50.20–55.93 — вернулся за стол, включил сканер
  { t0: 50.20, t1: 55.93, el: (
    <Scene3D t0={50.20} cam={cam(
      k(50.20, [1.7, 1.42, 2.6], [-0.6, 1.25, -0.1], 74),
      k(53.0, [1.35, 1.35, 2.2], [-0.65, 1.25, -0.2], 72),
      k(55.93, [1.0, 1.3, 1.9], [-0.7, 1.22, -0.3], 70))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={50.20} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 7: 55.93–63.47 — тик-тик секундомера на стойке, часы 10:07
  { t0: 55.93, t1: 63.47, el: (
    <Scene3D t0={55.93} cam={cam(
      k(55.93, [1.35, 1.42, 1.9], [0.2, 1.18, 0.5], 70),
      k(59.7, [0.85, 1.32, 1.55], [0.32, 1.16, 0.55], 64),
      k(63.47, [0.45, 1.28, 1.35], [0.35, 1.16, 0.55], 60))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={55.93} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 8: 63.47–69.53 — первым зашёл Пётр
  { t0: 63.47, t1: 69.53, el: (
    <Scene3D t0={63.47} cam={cam(
      k(63.47, [2.1, 1.45, 2.5], [-0.1, 1.25, 0.6], 76),
      k(66.5, [1.75, 1.35, 2.2], [-0.1, 1.25, 0.7], 72),
      k(69.53, [1.4, 1.3, 2.0], [-0.15, 1.25, 0.7], 70))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={63.47} /><Doodle a={ARTEM} /><Doodle a={PYOTR} />
    </Scene3D>) },
  // 9: 69.53–79.57 — Пётр наклонился к уху и прошептал
  { t0: 69.53, t1: 79.57, el: (
    <Scene3D t0={69.53} cam={cam(
      k(69.53, [1.55, 1.42, 2.2], [-0.2, 1.28, 0.55], 70),
      k(74.5, [1.1, 1.35, 1.95], [-0.3, 1.32, 0.55], 66),
      k(79.57, [0.75, 1.32, 1.85], [-0.35, 1.35, 0.6], 64))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={69.53} /><Doodle a={ARTEM} /><Doodle a={PYOTR} />
    </Scene3D>) },
  // 10: 79.57–81.70 — ушёл без оглядки
  { t0: 79.57, t1: 81.70, el: (
    <Scene3D t0={79.57} cam={cam(
      k(79.57, [1.6, 1.4, 2.2], [0.1, 1.25, 0.7], 74),
      k(81.70, [1.25, 1.35, 2.0], [0.6, 1.25, 1.3], 76))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={79.57} /><Doodle a={ARTEM} /><Doodle a={PYOTR} />
    </Scene3D>) },
  // 11: 81.70–87.30 — «Блять, ну и приколы…» — дверь снова открылась
  { t0: 81.70, t1: 87.30, el: (
    <Scene3D t0={81.70} cam={cam(
      k(81.70, [-0.9, 1.4, 2.2], [-0.6, 1.3, -0.2], 74),
      k(84.5, [-0.5, 1.35, 2.0], [-0.6, 1.3, 0.2], 72),
      k(87.30, [-0.1, 1.32, 1.9], [-0.2, 1.3, 1.2], 70))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={81.70} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 12: 87.30–92.30 — вошёл он: куртка, шапка, телефон
  { t0: 87.30, t1: 92.30, el: (
    <Scene3D t0={87.30} cam={cam(
      k(87.30, [2.1, 1.5, 2.6], [0.0, 1.3, 0.7], 76),
      k(89.8, [1.7, 1.38, 2.25], [0.15, 1.3, 0.9], 72),
      k(92.30, [1.3, 1.32, 2.05], [0.3, 1.32, 1.0], 68))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={87.30} /><Doodle a={ARTEM} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 13: 92.30–100.43 — «А лица нет… ровная гладкая кожа, как залитый воск» (наезд на лицо)
  { t0: 92.30, t1: 100.43, el: (
    <Scene3D t0={92.30} cam={cam(
      k(92.30, [0.7, 1.42, 3.0], [0.55, 1.45, 1.3], 70),
      k(96.4, [0.5, 1.5, 2.5], [0.55, 1.52, 1.3], 64),
      k(100.43, [0.35, 1.55, 2.15], [0.55, 1.56, 1.3], 60))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={92.30} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 14: 100.43–104.73 — дыхания на стекле нет (вид со стойки на дверь за спиной)
  { t0: 100.43, t1: 104.73, el: (
    <Scene3D t0={100.43} cam={cam(
      k(100.43, [1.55, 1.42, 0.45], [0.2, 1.45, 2.7], 74),
      k(104.73, [1.2, 1.4, 0.25], [0.3, 1.45, 2.7], 70))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={100.43} /><Doodle a={{ ...FACELESS, scale: 0.95, walk: undefined }} />
    </Scene3D>) },
  // 15: 104.73–111.90 — Артём побледнел, выдал заготовку
  { t0: 104.73, t1: 111.90, el: (
    <Scene3D t0={104.73} cam={cam(
      k(104.73, [1.9, 1.5, 2.4], [-0.2, 1.35, 0.4], 74),
      k(108.0, [1.5, 1.4, 2.1], [-0.45, 1.35, 0.1], 70),
      k(111.90, [1.1, 1.35, 1.95], [-0.55, 1.35, -0.1], 66))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={104.73} /><Doodle a={ARTEM} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 16: 111.90–118.23 — «А я посмотрел ему в лицо» — резкий наезд, секундомер тикает громче
  { t0: 111.90, t1: 118.23, el: (
    <Scene3D t0={111.90} cam={cam(
      k(111.90, [-1.4, 1.45, 1.9], [0.45, 1.42, 1.2], 72),
      k(114.8, [-0.95, 1.5, 1.65], [0.55, 1.5, 1.3], 64),
      k(118.23, [-0.55, 1.55, 1.5], [0.55, 1.55, 1.3], 58))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={111.90} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 17: 118.23–121.47 — развернулся и ушёл в ту же дорогу
  { t0: 118.23, t1: 121.47, el: (
    <Scene3D t0={118.23} cam={cam(
      k(118.23, [1.7, 1.45, 2.5], [0.4, 1.3, 1.3], 76),
      k(121.47, [1.35, 1.4, 2.25], [0.9, 1.3, 1.8], 74))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={118.23} /><Doodle a={ARTEM} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 18: 121.47–130.90 — пришёл ещё один: тощая кожа, длинные пальцы, распечатка
  { t0: 121.47, t1: 130.90, el: (
    <Scene3D t0={121.47} cam={cam(
      k(121.47, [2.1, 1.55, 2.6], [0.0, 1.35, 0.65], 76),
      k(126.2, [1.7, 1.42, 2.25], [0.25, 1.35, 0.95], 70),
      k(130.90, [1.35, 1.38, 2.05], [0.4, 1.35, 1.1], 66))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={121.47} /><Doodle a={ARTEM} /><Doodle a={GAUNT} />
    </Scene3D>) },
  // 19: 130.90–138.93 — распечатка на стойке, прошёл к складу, решил глянуть в камеры
  { t0: 130.90, t1: 138.93, el: (
    <Scene3D t0={130.90} cam={cam(
      k(130.90, [1.3, 1.45, 2.3], [-0.35, 1.28, -0.05], 74),
      k(135.0, [0.9, 1.4, 1.95], [-0.5, 1.28, -0.3], 72),
      k(138.93, [0.6, 1.35, 1.75], [-0.6, 1.28, -0.5], 70))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={130.90} /><Doodle a={ARTEM} /><Doodle a={GAUNT} />
    </Scene3D>) },
  // 20: 138.93–149.23 — монитор: пусто; выглянул из-за угла — он всё ещё стоит
  { t0: 138.93, t1: 149.23, el: (
    <Scene3D t0={138.93} cam={cam(
      k(138.93, [1.9, 1.5, 1.7], [1.5, 1.35, -1.2], 74),
      k(143.5, [1.45, 1.4, 1.2], [0.8, 1.3, -1.4], 70),
      k(149.23, [0.95, 1.35, 0.7], [0.5, 1.28, -1.9], 68))}
      light="pvzWarehouse" bg="#101927" fog={["#101927", 8, 22]}>
      <Warehouse sec={138.93} cctvEmpty />
      <Doodle a={{ ...ARTEM, pos: [-0.25, 0, -0.15], scale: 0.96, walk: undefined }} />
      <Doodle a={{ ...GAUNT, pos: [1.55, 0, -2.2], scale: 0.78, walk: undefined }} />
    </Scene3D>) },
  // 21: 149.23–159.37 — карта на скотче: «Там сидит СМОТРИТЕЛЬ»
  { t0: 149.23, t1: 159.37, el: (
    <Scene3D t0={149.23} cam={cam(
      k(149.23, [2.3, 1.5, 0.0], [3.8, 1.55, -2.2], 72),
      k(154.2, [2.0, 1.48, -0.25], [3.9, 1.58, -2.3], 66),
      k(159.37, [1.7, 1.45, -0.45], [3.95, 1.6, -2.3], 62))}
      light="pvzWarehouse" bg="#101927" fog={["#101927", 8, 22]}>
      <Warehouse sec={149.23} cctvEmpty />
      <Doodle a={{ ...ARTEM, pos: [2.4, 0, -0.9], scale: 0.92, walk: undefined }} />
    </Scene3D>) },
  // 22: 159.37–166.13 — часы 02:00, секундомер не сбросился
  { t0: 159.37, t1: 166.13, el: (
    <Scene3D t0={159.37} cam={cam(
      k(159.37, [1.65, 1.48, 2.25], [-0.7, 1.32, -0.8], 74),
      k(162.7, [1.3, 1.4, 2.0], [-0.65, 1.3, -0.5], 70),
      k(166.13, [0.9, 1.32, 1.75], [-0.2, 1.25, 0.1], 66))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={159.37} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 23: 166.13–170.47 — кто был клиентом, а кто предупреждением
  { t0: 166.13, t1: 170.47, el: (
    <Scene3D t0={166.13} cam={cam(
      k(166.13, [2.0, 1.5, 2.5], [-0.5, 1.35, -0.2], 76),
      k(168.3, [1.55, 1.42, 2.15], [-0.6, 1.35, -0.3], 72),
      k(170.47, [1.15, 1.38, 1.9], [-0.7, 1.35, -0.35], 68))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={166.13} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 24: 170.47–175.70 — финал на чёрном фоне
  { t0: 170.47, t1: 175.70, el: <FinaleCard /> },
];

// ================================================================ СУБТИТРЫ (Ricks Clips)
const Caption: React.FC<{ fromFrame: number }> = ({ fromFrame }) => {
  const f = useCurrentFrame() + fromFrame;
  const { fps } = useVideoConfig();
  if (f >= Math.round(170.47 * FPS)) return null;
  const g = plan.groups.find((x) => f >= x.start && f < Math.max(x.end, x.start + 6));
  if (!g) return null;
  const s = spring({ frame: f - g.start, fps, config: { damping: 11, stiffness: 240, mass: 0.55 } });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 520, pointerEvents: "none" }}>
      <div style={{ fontFamily, fontWeight: 900, fontSize: 88, lineHeight: 1.06, color: "white", textAlign: "center", maxWidth: 940,
        transform: `scale(${interpolate(s, [0, 1], [0.76, 1])})`, WebkitTextStroke: "16px black", paintOrder: "stroke fill",
        textShadow: "0 6px 0 rgba(0,0,0,0.55)" }}>{g.text}</div>
    </AbsoluteFill>
  );
};

export type VideoProps = { noAudio?: boolean; fromFrame?: number };
export const TOTAL = Math.round(SHOTS[SHOTS.length - 1].t1 * FPS);
export const Video: React.FC<VideoProps> = ({ noAudio = false, fromFrame = 0 }) => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b111c" }}>
      {SHOTS.map((s, i) => (
        <Sequence key={i} from={Math.round(s.t0 * FPS) - fromFrame} durationInFrames={Math.round((s.t1 - s.t0) * FPS)}>{s.el}</Sequence>
      ))}
      <Caption fromFrame={fromFrame} />
      {/* голос: Роджер + шёпот Пётра (Джек) + Роджер; тихая музыка, без звуковых эффектов */}
      {!noAudio ? <>
        <Sequence from={-fromFrame}>
          <Audio src={staticFile("roger_a.mp3")} />
        </Sequence>
        <Sequence from={Math.round(72.40 * FPS) - fromFrame} name="Пётр шёпотом">
          <Audio src={staticFile("voice_jack.mp3")} volume={1.05} />
        </Sequence>
        <Sequence from={Math.round((72.40 + 7.1575) * FPS) - fromFrame} name="Роджер продолжение">
          <Audio src={staticFile("roger_b.mp3")} />
        </Sequence>
        <Sequence from={-fromFrame}>
          <Audio src={staticFile("music.mp3")} loop
            volume={(f) => interpolate(f, [0, 25, TOTAL - 45, TOTAL], [0, 0.11, 0.11, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
        </Sequence>
      </> : null}
    </AbsoluteFill>
  );
};
