// Ночная смена в ПВЗ «Werty» — 27 шотов строго по таймингам голоса.
// Дудлы в 3D: реалистичный ночной свет и мягкие тени, детализированный реквизит,
// движущаяся камера, походка, побуквенная артикуляция, сюжетные часы и секундомер.
import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { FPS, Scene3D, Doodle, Actor, REST_F, REST_B, HIP, HEAD_Z, useSec } from "./kit";
import { Asphalt, StreetLamp, Pine, Facade, Gazelle, RoadCorner, Counter, Warehouse, SnowFlakes, CctvMonitor } from "./props";
import plan from "./plan.json";

const { fontFamily } = loadFont("normal", { weights: ["900"], subsets: ["latin", "cyrillic"] });

// ================================================================ ПЕРСОНАЖИ
// Артём: синий рабочий жилет с бейджем и ланьярдом, каштановые взъерошенные волосы.
// Везде стоит ЗА стойкой (или подходит к дверям снаружи) — не проходит сквозь стены.
const ARTEM: Actor = {
  // стоит на деревянной подставке за стойкой (y=0.25), поэтому его лицо и плечи видны поверх столешницы
  pos: [-0.75, 0.25, -0.32], seed: 1, scale: 0.96, speaker: "artem",
  look: { body: "#2f6fb5", hair: "messy", hairColor: "#3b271c", skin: "#f2d8c2",
    outfit: "vest", lanyard: true, badge: "WERTY", trousers: "#273444", shoes: "#1b2027", build: 1.0 },
  expr: [
    [0, "neutral"], [11.5, "curious"], [15.2, "grin"], [17.07, "neutral"],
    [32.1, "neutral"], [40.4, "curious"], [44.2, "realize"], [50.2, "neutral"],
    [55.93, "neutral"], [63.47, "neutral"], [69.53, "curious"], [79.57, "shock"],
    [81.7, "smug"], [85.23, "realize"], [92.3, "nervous"], [104.73, "pale"],
    [108.0, "nervous"], [111.9, "pale"], [112.99, "shock"], [118.23, "stern"],
    [121.47, "nervous"], [130.9, "realize"], [136.5, "nervous"], [138.93, "shock"],
    [149.23, "pale"], [159.37, "shock"], [166.13, "nervous"], [170.47, "neutral"],
  ],
  handF: [
    [0, REST_F[0], REST_F[1]], [32.0, REST_F[0], REST_F[1]], [32.3, -0.34, HIP + 0.42], [33.6, -0.34, HIP + 0.42], [33.9, REST_F[0], REST_F[1]],
    [40.5, REST_F[0], REST_F[1]], [40.8, -0.42, HEAD_Z - 0.12], [44.2, -0.42, HEAD_Z - 0.12], [44.5, REST_F[0], REST_F[1]],
    [51.7, REST_F[0], REST_F[1]], [52.0, -0.34, HIP + 0.68], [53.1, -0.34, HIP + 0.68], [53.4, REST_F[0], REST_F[1]],
    [67.8, REST_F[0], REST_F[1]], [68.1, -0.44, HIP + 0.62], [69.4, -0.44, HIP + 0.62], [69.7, REST_F[0], REST_F[1]],
    [106.4, REST_F[0], REST_F[1]], [106.7, -0.34, HIP + 0.62], [107.6, -0.34, HIP + 0.62], [107.9, REST_F[0], REST_F[1]],
    [131.0, REST_F[0], REST_F[1]], [131.4, -0.42, HIP + 0.65], [134.0, -0.42, HIP + 0.65], [134.3, REST_F[0], REST_F[1]],
  ],
  lean: [[69.2, 0, 0], [69.7, -0.14, 0], [79.4, -0.14, 0], [79.8, 0, 0]],
};

// Доставщик: оранжевая кепка, тёмно-синяя куртка со светоотражающей полосой, секундомер в руке.
const COURIER: Actor = {
  // стоит заметно впереди и левее распахнутых задних дверей газели: дверь не перекрывает секундомер
  pos: [0.35, 0, 3.55], seed: 2, scale: 1.02,
  look: { body: "#24344a", hair: "buzz", hairColor: "#1b1a1c", hat: "#c96b27", hatStyle: "cap",
    outfit: "courier", prop: "stopwatch", trousers: "#1e2733", shoes: "#15191f", build: 1.18, skin: "#e5c6ab" },
  expr: [[0, "stern"], [37.5, "blank"], [45.6, "stern"]],
  handF: [[0, REST_F[0], REST_F[1]], [37.2, REST_F[0], REST_F[1]], [37.6, -0.38, HEAD_Z - 0.2], [45.4, -0.38, HEAD_Z - 0.2], [45.7, REST_F[0], REST_F[1]]],
  hidden: [[45.8, 200]],
};

// Пётр: ушанка, седая борода, очки, оливковое пальто; шёпот — его отдельная озвучка.
const PYOTR: Actor = {
  pos: [0.15, 0, 1.3], seed: 3, scale: 0.98, speaker: "pyotr",
  look: { body: "#5b6b52", hair: "bowl", hairColor: "#77726b", hat: "#3b4552", hatStyle: "ushanka",
    beard: "#8e8981", glasses: true, outfit: "coat", scarf: "#8a4a3a",
    trousers: "#343a42", shoes: "#1e2228", build: 1.14, skin: "#e8cdb4", prop: "parcel" },
  expr: [[63.47, "neutral"], [69.53, "whisper"], [79.57, "smug"]],
  handF: [[63.4, REST_F[0], REST_F[1]], [66.0, -0.36, HIP + 0.42], [69.4, -0.36, HIP + 0.42], [69.7, REST_F[0], REST_F[1]],
    [79.4, REST_F[0], REST_F[1]], [79.6, -0.38, HIP + 0.24], [80.5, -0.38, HIP + 0.24], [80.8, REST_F[0], REST_F[1]]],
  lean: [[69.4, 0, 0], [70.0, -0.26, 0], [79.4, -0.26, 0], [79.9, 0, 0]],
  walk: [[63.47, -0.88, 2.95], [66.5, 0.15, 1.3], [79.57, 0.15, 1.3], [81.15, -0.88, 2.95]],
  hidden: [[81.2, 200]],
};

// Безликий: высокий, худой, плотная чёрная шапка (лоб полностью закрыт),
// телефон в руке, ровная восковая кожа без черт. Не говорит ни слова.
const FACELESS: Actor = {
  pos: [0.2, 0, 1.3], seed: 4, scale: 1.06,
  look: { body: "#1e232c", hair: "slick", hairColor: "#c8c1b4", hat: "#252a33", hatStyle: "beanie",
    variant: "faceless", outfit: "coat", prop: "phone", scarf: "#343a44",
    trousers: "#181c24", shoes: "#12151b", build: 0.88, skin: "#f1ece2" },
  expr: [[0, "blank"]],
  handF: [[0, REST_F[0], REST_F[1]], [87.3, -0.24, HIP + 0.5], [118.2, -0.24, HIP + 0.5]],
  // доходит до двери и исчезает (вышел), а не застывает в кадре
  walk: [[87.3, -0.88, 2.95], [91.5, 0.2, 1.3], [118.23, 0.2, 1.3], [120.65, -0.88, 2.95]],
  hidden: [[120.7, 200]],
};

// «Тощая кожа»: очень высокий, узкий, рваное пальто, седые длинные волосы,
// аккуратные длинные пальцы и распечатка.
const GAUNT: Actor = {
  pos: [0.2, 0, 1.3], seed: 5, scale: 1.10,
  look: { body: "#4a443a", hair: "long", hairColor: "#6d665c", variant: "gaunt", outfit: "ragged",
    prop: "clipboard", trousers: "#3a352f", shoes: "#221e1a", build: 0.72, skin: "#d8d2c2" },
  expr: [[0, "blank"], [130.9, "stern"], [149.2, "blank"]],
  handF: [[0, -0.32, HIP + 0.05], [130.9, -0.32, HIP + 0.05], [131.1, -0.44, HIP + 0.62], [149.2, -0.44, HIP + 0.62]],
  walk: [[121.47, -0.88, 2.95], [125.0, 0.2, 1.3]],
  hidden: [[149.3, 200]],
};

// ================================================================ ДЕКОРАЦИИ
// ПВЗ стоит СБОКУ от единственной дороги (дорога x=-4.6, фасад сдвинут на +2.0),
// с подъездным карманом; за зданием и вдоль дороги — лес.
const Exterior: React.FC<{ sec: number; extraPines?: boolean }> = ({ sec, extraPines = false }) => (<>
  <Asphalt />
  <StreetLamp p={[3.1, 0, 3.4]} />
  <StreetLamp p={[-2.5, 0, 10.2]} />
  <group position={[2.0, 0, 0]}><Facade sec={sec} /></group>
  {/* лес только по краям и за зданием: ничего не стоит перед камерой и не закрывает лицо Артёма */}
  {[-8.6, -7.4, 8.2, 9.6].map((x, i) => <Pine key={"a" + i} p={[x, 0, 4.0 + (i % 3) * 2.4]} h={4.4 + (i % 3) * 0.8} />)}
  {[-7.2, -1.6, 0.6, 3.2, 5.8, 8.0].map((x, i) => <Pine key={"b" + i} p={[x, 0, -4.6 - (i % 3) * 2.4]} h={4.6 + (i % 3) * 0.9} />)}
  {extraPines ? [-9.2, 9.4].flatMap((x, i) => [13.5, 17.0, 20.0].map((z, j) => (
    <Pine key={"c" + i + "_" + j} p={[x + Math.sin(j + i) * 0.5, 0, z]} h={4.5 + ((i + j) % 3) * 0.9} />
  ))) : null}
  <RoadCorner />
  <SnowFlakes />
</>);

const Interior: React.FC<{ sec: number; mapVisible?: boolean; cctvEmpty?: boolean }> = ({ sec, mapVisible, cctvEmpty }) =>
  <Counter sec={sec} mapVisible={mapVisible} cctvEmpty={cctvEmpty} />;

// «Газель дала газу»: уезжает из кармана на дорогу и уходит в лес (45.37–50.20 с)
const GazelleMoving: React.FC<{ t0: number }> = ({ t0 }) => {
  const sec = useSec();
  const leave = Math.max(0, Math.min(1, (sec - 45.37) / 4.83));
  return <Gazelle leave={leave} sec={sec} />;
};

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

// Портрет одного из приходивших на чистом чёрном фоне (показ по одному, смена каждые ~1.45 с)
const ClientCard: React.FC<{ t0: number; a: Actor }> = ({ t0, a }) => (
  <Scene3D t0={t0} cam={cam(
    k(t0, [0, 1.48, 2.35], [0, 1.32, 0], 48),
    k(t0 + 2, [0, 1.44, 2.15], [0, 1.32, 0], 46))}
    light="pvzInterior" bg="#000000" exposure={1.0}>
    <Doodle a={{ ...a, pos: [0, 0, 0], walk: undefined, hidden: undefined }} />
  </Scene3D>
);

// ================================================================ КАМЕРА И ШОТЫ
type CamK = [number, [number, number, number], [number, number, number], number?];
const cam = (...keys: CamK[]) => keys;
const k = (t: number, p: [number, number, number], l: [number, number, number], fov = 72): CamK => [t, p, l, fov];

const SHOTS: { t0: number; t1: number; el: React.ReactNode }[] = [
  // 0: 0–6.70 — хук: «Десять тысяч рублей за одну ночь», Артём идёт по обочине к ПВЗ
  { t0: 0, t1: 6.70, el: (
    <Scene3D t0={0} cam={cam(
      k(0, [-7.2, 2.3, 14.5], [0.6, 2.35, 3.5], 76),
      k(3.3, [-6.4, 2.15, 13.0], [0.8, 2.45, 3.2], 76),
      k(6.7, [-5.4, 2.0, 11.6], [0.8, 2.45, 3.0], 76))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 12, 34]}>
      <Exterior sec={0} extraPines />
      <Doodle a={{ ...ARTEM, pos: [-4.6, 0, 11.2], walk: [[0, -4.6, 11.2], [6.7, -2.5, 5.4]] }} />
    </Scene3D>) },
  // 1: 6.70–17.07 — «ПВЗ на окраине, одна дорога, лес за спиной» (вывеска целиком в кадре)
  { t0: 6.70, t1: 17.07, el: (
    <Scene3D t0={6.70} cam={cam(
      k(6.70, [-6.4, 2.4, 11.2], [1.2, 2.25, 2.8], 76),
      k(11.8, [-4.8, 2.1, 9.6], [1.4, 2.35, 2.7], 76),
      k(17.07, [-3.4, 1.85, 8.2], [1.6, 2.4, 2.6], 76))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 12, 34]}>
      <Exterior sec={6.7} extraPines />
    </Scene3D>) },
  // 2: 17.07–25.80 — «В десять часов я пришёл. Вывеска горит... морось светится... Только лес»
  { t0: 17.07, t1: 25.80, el: (
    <Scene3D t0={17.07} cam={cam(
      k(17.07, [-3.6, 1.7, 8.4], [1.5, 2.4, 2.6], 76),
      k(21.3, [-2.9, 1.6, 7.4], [1.5, 2.4, 2.6], 76),
      k(25.80, [-2.6, 1.65, 7.0], [1.0, 2.3, 2.7], 76))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 11, 30]}>
      <Exterior sec={17.07} />
      <Doodle a={{ ...ARTEM, pos: [-2.2, 0, 4.6], walk: [[17.07, -2.2, 4.6], [20.5, -1.35, 3.95], [25.8, -1.05, 3.65]] }} />
    </Scene3D>) },
  // 3: 25.80–33.63 — Газель с задней двери, посылки по рельсу, расписка
  { t0: 25.80, t1: 33.63, el: (
    <Scene3D t0={25.80} cam={cam(
      k(25.80, [3.6, 1.55, 2.2], [0.2, 1.35, 4.5], 74),
      k(29.8, [2.8, 1.4, 2.5], [0.0, 1.3, 4.2], 70),
      k(33.63, [1.8, 1.35, 2.9], [-0.7, 1.25, 3.7], 66))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 8, 24]}>
      <Exterior sec={25.80} />
      <Gazelle leave={0} sec={25.80} />
      <Doodle a={{ ...ARTEM, pos: [-1.05, 0, 3.65], look: { ...ARTEM.look, prop: "clipboard" }, walk: undefined,
        handF: [[25.8, REST_F[0], REST_F[1]], [32.2, -0.36, HIP + 0.45], [33.5, -0.36, HIP + 0.45], [33.6, REST_F[0], REST_F[1]]] }} />
      <Doodle a={COURIER} />
    </Scene3D>) },
  // 4: 33.63–40.70 — доставщик достал секундомер и щёлкнул пальцем (крупный план)
  { t0: 33.63, t1: 40.70, el: (
    <Scene3D t0={33.63} cam={cam(
      k(33.63, [2.5, 1.5, 2.7], [0.85, 1.25, 3.45], 70),
      k(37.6, [2.0, 1.35, 2.85], [1.0, 1.18, 3.4], 62),
      k(40.7, [1.55, 1.3, 2.95], [1.0, 1.12, 3.4], 58))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 8, 22]}>
      <Exterior sec={33.63} />
      <Gazelle leave={0} sec={33.63} />
      <Doodle a={COURIER} />
    </Scene3D>) },
  // 5: 40.70–50.20 — Артём открыл рот «А чего это ты запустил?», Газель дала газу в лес
  { t0: 40.70, t1: 50.20, el: (
    <Scene3D t0={40.70} cam={cam(
      k(40.70, [2.8, 1.55, 2.4], [-0.2, 1.35, 4.3], 74),
      k(45.37, [2.2, 1.5, 2.5], [-0.5, 1.3, 5.2], 72),
      k(50.20, [-1.6, 1.75, 2.4], [-4.2, 1.3, 13.5], 70))}
      light="pvzNight" bg="#0d1524" fog={["#0d1524", 9, 28]}>
      <Exterior sec={40.70} extraPines />
      <GazelleMoving t0={40.70} />
      <Doodle a={{ ...ARTEM, pos: [-1.05, 0, 3.65], walk: undefined, expr: [[40.7, "curious"], [44.2, "realize"], [50.2, "neutral"]] }} />
      <Doodle a={COURIER} />
    </Scene3D>) },
  // 6: 50.20–55.93 — вернулся за стол, включил сканер, сел ждать (видна камера под потолком)
  { t0: 50.20, t1: 55.93, el: (
    <Scene3D t0={50.20} cam={cam(
      k(50.20, [2.0, 1.65, 2.7], [-0.6, 1.4, -0.5], 74),
      k(53.0, [1.5, 1.55, 2.2], [-0.65, 1.4, -0.6], 72),
      k(55.93, [1.1, 1.5, 1.9], [-0.7, 1.35, -0.7], 70))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={50.20} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 7: 55.93–59.90 — «тик-тик-тик того самого секундомера на стойке»
  { t0: 55.93, t1: 59.90, el: (
    <Scene3D t0={55.93} cam={cam(
      k(55.93, [1.15, 1.45, 1.75], [0.35, 1.25, 0.55], 62),
      k(59.90, [0.75, 1.35, 1.32], [0.35, 1.24, 0.55], 56))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={55.93} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 8: 59.90–63.47 — «Часы на стене — десять семь, а он уже считает»
  { t0: 59.90, t1: 63.47, el: (
    <Scene3D t0={59.90} cam={cam(
      k(59.90, [0.9, 1.55, 1.55], [-1.1, 2.1, -2.2], 68),
      k(63.47, [0.35, 1.7, 1.0], [-1.75, 2.48, -3.1], 56))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={59.90} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 9: 63.47–69.53 — первым зашёл Пётр, код назвал, выдал посылку
  { t0: 63.47, t1: 69.53, el: (
    <Scene3D t0={63.47} cam={cam(
      k(63.47, [2.15, 1.55, 2.6], [-0.15, 1.3, 0.9], 74),
      k(66.5, [1.7, 1.45, 2.25], [-0.20, 1.3, 0.9], 70),
      k(69.53, [1.35, 1.38, 1.95], [-0.30, 1.32, 0.7], 66))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={63.47} /><Doodle a={ARTEM} /><Doodle a={PYOTR} />
    </Scene3D>) },
  // 10: 69.53–79.57 — Пётр наклонился к уху и прошептал (говорит ТОЛЬКО Пётр)
  { t0: 69.53, t1: 79.57, el: (
    <Scene3D t0={69.53} cam={cam(
      k(69.53, [1.4, 1.5, 2.15], [-0.25, 1.35, 0.55], 68),
      k(74.5, [1.0, 1.42, 1.9], [-0.35, 1.4, 0.5], 62),
      k(79.57, [0.75, 1.38, 1.75], [-0.42, 1.42, 0.45], 60))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={69.53} /><Doodle a={ARTEM} /><Doodle a={PYOTR} />
    </Scene3D>) },
  // 11: 79.57–81.70 — «И ушёл. Без оглядки»
  { t0: 79.57, t1: 81.70, el: (
    <Scene3D t0={79.57} cam={cam(
      k(79.57, [1.7, 1.5, 2.3], [-0.1, 1.3, 1.0], 72),
      k(81.70, [1.3, 1.42, 2.05], [-0.6, 1.3, 2.3], 74))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={79.57} /><Doodle a={ARTEM} /><Doodle a={PYOTR} />
    </Scene3D>) },
  // 12: 81.70–87.30 — «Блять, ну и приколы… когда дверь снова открылась»
  { t0: 81.70, t1: 87.30, el: (
    <Scene3D t0={81.70} cam={cam(
      k(81.70, [-1.0, 1.45, 1.95], [-0.7, 1.4, -0.3], 72),
      k(84.5, [-0.5, 1.42, 1.7], [-0.75, 1.4, 0.4], 70),
      k(87.30, [-0.1, 1.4, 1.5], [-0.88, 1.45, 2.6], 68))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={81.70} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 13: 87.30–92.30 — вошёл он: куртка, плотная шапка, телефон
  { t0: 87.30, t1: 92.30, el: (
    <Scene3D t0={87.30} cam={cam(
      k(87.30, [2.0, 1.45, 2.55], [-0.1, 1.15, 0.9], 74),
      k(89.8, [1.65, 1.35, 2.2], [0.05, 1.15, 1.0], 70),
      k(92.30, [1.25, 1.28, 2.0], [0.15, 1.12, 1.1], 66))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={87.30} /><Doodle a={ARTEM} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 14: 92.30–100.43 — «А лица нет... как залитый воск» (крупный план лица; говорит Артём)
  { t0: 92.30, t1: 100.43, el: (
    <Scene3D t0={92.30} cam={cam(
      k(92.30, [0.95, 1.32, 2.75], [0.2, 1.08, 1.3], 68),
      k(96.4, [0.7, 1.28, 2.35], [0.2, 1.08, 1.3], 60),
      k(100.43, [0.5, 1.22, 2.05], [0.2, 1.08, 1.3], 54))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={92.30} /><Doodle a={ARTEM} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 15: 100.43–104.73 — «дыхания на стекле за его спиной нет, хотя за Петром оно было»
  { t0: 100.43, t1: 104.73, el: (
    <Scene3D t0={100.43} cam={cam(
      k(100.43, [1.05, 1.5, 0.55], [-0.2, 1.5, 2.8], 72),
      k(104.73, [0.75, 1.48, 0.35], [-0.4, 1.52, 2.9], 68))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={100.43} /><Doodle a={{ ...FACELESS, scale: 0.95, walk: undefined }} />
    </Scene3D>) },
  // 16: 104.73–111.90 — Артём побледнел, выдал заготовку (говорит Артём)
  { t0: 104.73, t1: 111.90, el: (
    <Scene3D t0={104.73} cam={cam(
      k(104.73, [1.8, 1.55, 2.35], [-0.3, 1.38, 0.5], 72),
      k(108.0, [1.4, 1.45, 2.05], [-0.45, 1.38, 0.25], 68),
      k(111.90, [1.05, 1.4, 1.85], [-0.55, 1.4, 0.0], 64))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={104.73} /><Doodle a={ARTEM} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 17: 111.90–118.23 — «А я посмотрел ему в лицо» — наезд на лицо безликого, секундомер тикает рядом
  { t0: 111.90, t1: 118.23, el: (
    <Scene3D t0={111.90} cam={cam(
      k(111.90, [-0.9, 1.3, 1.9], [0.2, 1.08, 1.3], 70),
      k(114.8, [-0.55, 1.25, 1.7], [0.2, 1.08, 1.3], 60),
      k(118.23, [-0.2, 1.2, 1.5], [0.2, 1.08, 1.3], 54))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={111.90} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 18: 118.23–121.47 — развернулся и ушёл в ту же дорогу
  { t0: 118.23, t1: 121.47, el: (
    <Scene3D t0={118.23} cam={cam(
      k(118.23, [1.7, 1.5, 2.45], [0.2, 1.3, 1.3], 74),
      k(121.47, [1.25, 1.42, 2.15], [-0.7, 1.3, 2.5], 72))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={118.23} /><Doodle a={ARTEM} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 19: 121.47–130.90 — пришёл тощий: кожа складками, длинные пальцы, распечатка
  { t0: 121.47, t1: 130.90, el: (
    <Scene3D t0={121.47} cam={cam(
      k(121.47, [2.05, 1.5, 2.55], [-0.05, 1.15, 0.8], 74),
      k(126.2, [1.65, 1.38, 2.2], [0.15, 1.18, 1.0], 70),
      k(130.90, [1.3, 1.3, 1.95], [0.2, 1.15, 1.15], 64))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={121.47} /><Doodle a={ARTEM} /><Doodle a={GAUNT} />
    </Scene3D>) },
  // 20: 130.90–138.93 — распечатка на стойке, Артём прошёл к складу, глянул в мониторы камер
  { t0: 130.90, t1: 138.93, el: (
    <Scene3D t0={130.90} cam={cam(
      k(130.90, [1.35, 1.5, 2.15], [-0.3, 1.25, 0.5], 72),
      k(135.0, [0.85, 1.5, 1.8], [0.6, 1.35, -1.6], 74),
      k(138.93, [0.3, 1.55, 1.45], [2.4, 1.65, -2.2], 72))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={130.90} cctvEmpty />
      <Doodle a={{ ...ARTEM, pos: [-0.75, 0, -0.32], walk: [[130.90, -0.75, -0.32], [135.5, 1.4, -0.55], [138.93, 2.1, -2.8]] }} />
      <Doodle a={{ ...GAUNT, hidden: undefined, walk: undefined }} />
      <CctvMonitor p={[3.6, 1.75, -1.35]} rotY={-Math.PI / 2} empty sec={130.90} />
    </Scene3D>) },
  // 21: 138.93–142.37 — вид с камеры наблюдения СВЕРХУ: ч/б, пусто, никого нет
  { t0: 138.93, t1: 142.37, el: (
    <Scene3D t0={138.93} cctv cam={cam(
      k(138.93, [3.3, 2.8, 2.4], [-0.4, 1.0, 0.2], 76),
      k(142.37, [3.1, 2.85, 2.2], [-0.6, 1.0, 0.1], 74))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={138.93} cctvEmpty />
    </Scene3D>) },
  // 22: 142.37–149.23 — от первого лица (глаза Артёма): выглядывает из-за колонны на складе
  // через проём в ОСНОВНОЕ помещение — безликий стоит ЗА стойкой, телефон в руке, не двигается.
  { t0: 142.37, t1: 149.23, el: (
    <Scene3D t0={142.37} cam={cam(
      k(142.37, [3.45, 1.52, 0.65], [1.65, 1.4, 4.2], 52),
      k(146.0, [3.3, 1.5, 0.8], [1.7, 1.4, 4.2], 50),
      k(149.23, [3.15, 1.48, 0.95], [1.75, 1.4, 4.2], 48))}
      light="pvzWarehouse" bg="#101927" fog={["#101927", 9, 26]}>
      <Warehouse sec={142.37} cctvEmpty />
      {/* основное помещение за проёмом склада (сдвинуто на z=+6.75) */}
      <group position={[0, 0.005, 6.75]}>
        <Counter sec={142.37} />
        <Doodle a={{ ...FACELESS, pos: [0.7, 0, -0.32], scale: 1.02, hidden: undefined, walk: undefined }} />
      </group>
    </Scene3D>) },
  // 23: 149.23–159.37 — карта на скотче: лес, дорога, дом «Там сидит СМОТРИТЕЛЬ»
  { t0: 149.23, t1: 159.37, el: (
    <Scene3D t0={149.23} cam={cam(
      k(149.23, [2.2, 1.6, -0.2], [4.25, 1.62, -2.35], 70),
      k(154.2, [2.35, 1.58, -0.65], [4.25, 1.64, -2.35], 64),
      k(159.37, [2.5, 1.56, -1.0], [4.25, 1.66, -2.35], 58))}
      light="pvzWarehouse" bg="#101927" fog={["#101927", 8, 22]}>
      <Warehouse sec={149.23} cctvEmpty />
      <Doodle a={{ ...ARTEM, pos: [1.8, 0, -1.4], scale: 0.92, walk: undefined }} />
    </Scene3D>) },
  // 24: 159.37–166.13 — часы 02:00, секундомер не сбросился (04:00:xx и тикает)
  { t0: 159.37, t1: 166.13, el: (
    <Scene3D t0={159.37} cam={cam(
      k(159.37, [0.2, 1.65, 1.4], [-1.75, 2.48, -3.1], 66),
      k(162.7, [0.3, 1.45, 1.4], [0.35, 1.24, 0.55], 62),
      k(166.13, [0.95, 1.4, 1.5], [0.35, 1.24, 0.55], 56))}
      light="pvzInterior" bg="#1a2434">
      <Interior sec={159.37} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 25: 166.13–170.47 — «кто из них был клиентом, а кто предупреждением»:
  // по одному портрету на чёрном фоне, смена каждые ~1.45 с.
  { t0: 166.13, t1: 170.47, el: <>
    {[
      { t0: 166.13, a: PYOTR },
      { t0: 167.577, a: FACELESS },
      { t0: 169.023, a: GAUNT },
    ].map((c, i, arr) => {
      const end = i + 1 < arr.length ? arr[i + 1].t0 : 170.47;
      return <Sequence key={i} from={Math.round((c.t0 - 166.13) * FPS)} durationInFrames={Math.round((end - c.t0) * FPS)}>
        <ClientCard t0={c.t0} a={c.a} />
      </Sequence>;
    })}
  </> },
  // 26: 170.47–175.70 — финал на чёрном фоне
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
      <div style={{ fontFamily, fontWeight: 900, fontSize: 62, lineHeight: 1.08, color: "white", textAlign: "center", maxWidth: 900,
        transform: `scale(${interpolate(s, [0, 1], [0.82, 1])})`, WebkitTextStroke: "10px black", paintOrder: "stroke fill",
        textShadow: "0 4px 0 rgba(0,0,0,0.55)" }}>{g.text}</div>
    </AbsoluteFill>
  );
};

export type VideoProps = { noAudio?: boolean; fromFrame?: number };
export const TOTAL = Math.round(SHOTS[SHOTS.length - 1].t1 * FPS);
export const Video: React.FC<VideoProps> = ({ noAudio = false, fromFrame = 0 }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b111c" }}>
      {SHOTS.map((s, i) => (
        <Sequence key={i} from={Math.round(s.t0 * FPS) - fromFrame} durationInFrames={Math.round((s.t1 - s.t0) * FPS)}>{s.el}</Sequence>
      ))}
      <Caption fromFrame={fromFrame} />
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
