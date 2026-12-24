// Ночная смена в ПВЗ «Werty» — 25 шотов по таймингам голоса, дудлы в 3D (three.js),
// мягкий реалистичный свет и тени, размытие фона, движущаяся камера, субтитры как у Ricks Clips.
import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";
import { FPS, Scene3D, Doodle, Actor, REST_F, REST_B, HIP, HEAD_Z, bonkAt, pointKeys } from "./kit";
import { Asphalt, StreetLamp, Pine, Facade, Gazelle, Stopwatch, Counter, Warehouse, SnowFlakes } from "./props";
import plan from "./plan.json";

const { fontFamily } = loadFont("normal", { weights: ["900"], subsets: ["latin", "cyrillic"] });

// ================================================================ ПЕРСОНАЖИ
// Эмоции меняются каждые 1–2 с по словам; бонк головы срабатывает на смене эмоции.
const ARTEM: Actor = {
  pos: [-0.65, 0, -0.35], seed: 1, scale: 0.92,
  look: { body: "#3a78c2", hair: "bowl", lanyard: true },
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
    [0, ...REST_F], [40.4, ...REST_F], [40.7, -0.42, HEAD_Z - 0.15], [43.5, -0.42, HEAD_Z - 0.15], [43.8, ...REST_F],
    [107.8, ...REST_F], [108.1, -0.36, HIP + 0.35], [111.3, -0.36, HIP + 0.35], [111.6, ...REST_F],
    [142.6, ...REST_F], [142.9, -0.44, 1.35], [148.6, -0.44, 1.35], [149.0, ...REST_F],
  ],
  lean: [[69.2, 0], [69.6, 0.13], [79.4, 0.13], [79.7, 0]],
  talk: [[0.2, 6.6], [15.2, 17.0], [40.7, 43.5], [54.0, 55.8], [61.0, 63.2], [108.0, 111.3], [142.9, 148.8], [159.4, 166.0], [170.5, 175.0]],
  walk: [[17.07, -0.6, 5.8], [20.5, -1.2, 3.3], [25.8, -0.9, 2.4]],
};

const COURIER: Actor = {
  pos: [0.9, 0, 3.4], seed: 2, scale: 0.98,
  look: { body: "#2c3745", hair: "slick", variant: "courier", hat: "#1f2b3a" },
  expr: [[0, "stern"], [37.5, "blank"], [45.6, "stern"]],
  handB: [[0, ...REST_B], [37.2, ...REST_B], [37.5, 0.42, HEAD_Z - 0.22], [45.4, 0.42, HEAD_Z - 0.22], [45.7, ...REST_B]],
  hidden: [[48.0, 200]],
};

const PYOTR: Actor = {
  pos: [-0.15, 0, 1.25], seed: 3, scale: 0.92,
  look: { body: "#6b7a5e", hair: "bowl", variant: "pyotr", hat: "#3c4752" },
  expr: [[63.47, "neutral"], [69.53, "whisper"], [79.57, "smug"]],
  handF: [[63.4, ...REST_F], [66.0, -0.36, HIP + 0.42], [69.4, -0.36, HIP + 0.42], [69.7, ...REST_F],
    [79.4, ...REST_F], [79.6, -0.38, HIP + 0.24], [80.5, -0.38, HIP + 0.24], [80.8, ...REST_F]],
  talk: [[69.53, 79.56]],
  walk: [[63.47, 2.3, 1.5], [67.0, 0.15, 1.25], [79.57, 0.15, 1.25], [81.7, 2.6, 1.7]],
  hidden: [[81.8, 200]],
};

const FACELESS: Actor = {
  pos: [0.55, 0, 1.3], seed: 4, scale: 0.98,
  look: { body: "#232832", hair: "slick", variant: "faceless", hat: "#1a1d24" },
  expr: [[0, "blank"]],
  handF: [[0, ...REST_F], [87.3, -0.24, HIP + 0.5], [118.2, -0.24, HIP + 0.5]],
  walk: [[87.3, 2.4, 1.5], [91.5, 0.55, 1.3], [118.23, 0.55, 1.3], [121.4, 2.8, 2.4]],
  hidden: [[121.5, 200]],
};

const GAUNT: Actor = {
  pos: [0.6, 0, 1.3], seed: 5, scale: 0.96,
  look: { body: "#4a453b", hair: "long", variant: "gaunt" },
  expr: [[0, "blank"], [130.9, "stern"], [149.2, "blank"]],
  handF: [[0, -0.32, HIP + 0.05], [130.9, -0.32, HIP + 0.05], [131.1, -0.44, HIP + 0.62], [149.2, -0.44, HIP + 0.62]],
  walk: [[121.47, 2.3, 1.6], [125.0, 0.6, 1.3]],
  hidden: [[149.3, 200]],
};

// ================================================================ ДЕКОРАЦИИ ШОТОВ
const Exterior: React.FC<{ sec: number }> = ({ sec }) => (<>
  <Asphalt /><StreetLamp />
  <Facade sec={sec} />
  {[-8.5, -6.2, -4.7, 5.2, 6.8, 8.4].map((x, i) => <Pine key={i} p={[x, 0, 5.5 + (i % 3) * 2.4]} h={3.8 + (i % 3) * 0.7} />)}
  {[-6.5, -4.2, 4.4, 6.3, 8.1].map((x, i) => <Pine key={"b" + i} p={[x, 0, -4 - (i % 2) * 2]} h={4.2 + (i % 2) * 0.8} />)}
  <SnowFlakes />
</>);

const Interior: React.FC<{ sec: number; mapVisible?: boolean; cctvEmpty?: boolean }> = ({ sec, mapVisible, cctvEmpty }) => (<>
  <Counter sec={sec} mapVisible={mapVisible} cctvEmpty={cctvEmpty} />
  <Stopwatch p={[0.35, 1.17, 0.58]} sec={sec - 39.44} scale={0.48} />
</>);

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
const cam = (t0: number, t1: number, from: [number, number, number], to: [number, number, number], look: [number, number, number], fov = 74) =>
  [[t0, from, look, fov], [t1, to, look, fov]] as any;

const SHOTS: { t0: number; t1: number; el: React.ReactNode }[] = [
  // 0: 0.23–6.70 — хук: ПВЗ в лесу, Артём подходит под дождём
  { t0: 0, t1: 6.70, el: (
    <Scene3D t0={0} cam={cam(0, 6.70, [-2.8, 1.75, 9.2], [-2.3, 1.65, 8.6], [0, 1.7, 2.4], 72)}
      focus={[0, 1.6, 2.4]} light="pvzNight" bg="#0d1524" fog={["#0d1524", 7, 24]} bokeh={4}>
      <Exterior sec={0} />
      <Doodle a={{ ...ARTEM, pos: [-0.8, 0, 6.4], walk: [[0, -0.8, 6.4], [6.7, -0.9, 4.9]] }} />
    </Scene3D>) },
  // 1: 6.70–17.07 — «на окраине, одна дорога, лес за спиной»
  { t0: 6.70, t1: 17.07, el: (
    <Scene3D t0={6.70} cam={cam(6.70, 17.07, [3.1, 1.85, 9.4], [2.4, 1.7, 8.4], [-0.3, 1.65, 2.2], 74)}
      focus={[-0.3, 1.55, 2.2]} light="pvzNight" bg="#0d1524" fog={["#0d1524", 7, 24]} bokeh={4}>
      <Exterior sec={6.7} />
    </Scene3D>) },
  // 2: 17.07–25.80 — Артём приходит, вывеска светится в мороси
  { t0: 17.07, t1: 25.80, el: (
    <Scene3D t0={17.07} cam={cam(17.07, 25.80, [-2.2, 1.35, 6.6], [-1.8, 1.32, 6.1], [-0.6, 1.3, 3.1], 74)}
      focus={[-0.75, 1.3, 3.5]} light="pvzNight" bg="#0d1524" fog={["#0d1524", 6, 22]}>
      <Exterior sec={17.07} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 3: 25.80–33.63 — Газель с задней двери, посылки по рельсу, расписка
  { t0: 25.80, t1: 33.63, el: (
    <Scene3D t0={25.80} cam={cam(25.80, 33.63, [3.6, 1.35, 2.9], [3.3, 1.33, 2.8], [0.2, 1.25, 4.0], 74)}
      focus={[0.4, 1.25, 3.7]} light="pvzNight" bg="#0d1524" fog={["#0d1524", 6, 20]}>
      <Exterior sec={25.80} /><Gazelle leave={0} sec={25.80} />
      <Doodle a={{ ...ARTEM, pos: [-0.9, 0, 3.2], walk: undefined }} />
      <Doodle a={COURIER} />
    </Scene3D>) },
  // 4: 33.63–40.70 — доставщик достаёт секундомер и щёлкает пальцем
  { t0: 33.63, t1: 40.70, el: (
    <Scene3D t0={33.63} cam={cam(33.63, 40.70, [2.4, 1.34, 2.9], [2.1, 1.32, 2.8], [0.6, 1.3, 3.7], 72)}
      focus={[0.9, 1.3, 3.5]} light="pvzNight" bg="#0d1524" fog={["#0d1524", 6, 20]}>
      <Exterior sec={33.63} /><Gazelle leave={0} sec={33.63} />
      <group position={[1.15, 1.28, 3.3]} scale={bonkAt(33.63 + 4.0, 37.63, 0.28)}>
        <Stopwatch p={[0, 0, 0]} sec={2.2} scale={0.72} hand />
      </group>
      <Doodle a={COURIER} />
    </Scene3D>) },
  // 5: 40.70–50.20 — «А чего это ты запустил?» — Газель уезжает в лес
  { t0: 40.70, t1: 50.20, el: (
    <Scene3D t0={40.70} cam={cam(40.70, 50.20, [3.2, 1.4, 2.8], [2.8, 1.38, 2.6], [0.3, 1.3, 5.2], 76)}
      focus={[0.4, 1.3, 4.5]} light="pvzNight" bg="#0d1524" fog={["#0d1524", 6, 20]}>
      <Exterior sec={40.70} />
      <Gazelle leave={Math.min(1.4, Math.max(0, (40.70 + 4.9 - 45.6) / 4.5))} sec={40.70 + 4.9} />
      <Doodle a={{ ...ARTEM, pos: [-0.9, 0, 3.2], walk: undefined }} />
      <Doodle a={COURIER} />
    </Scene3D>) },
  // 6: 50.20–55.93 — вернулся за стол, включил сканер
  { t0: 50.20, t1: 55.93, el: (
    <Scene3D t0={50.20} cam={cam(50.20, 55.93, [1.5, 1.3, 2.2], [1.15, 1.28, 1.95], [-0.5, 1.2, -0.2], 74)}
      focus={[-0.65, 1.2, -0.35]} light="pvzInterior" bg="#1a2434">
      <Interior sec={50.20} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 7: 55.93–63.47 — тик-тик секундомера на стойке, часы 10:07
  { t0: 55.93, t1: 63.47, el: (
    <Scene3D t0={55.93} cam={cam(55.93, 63.47, [0.9, 1.28, 1.85], [0.6, 1.27, 1.65], [-0.7, 1.15, -0.3], 72)}
      focus={[0.25, 1.18, 0.55]} light="pvzInterior" bg="#1a2434">
      <Interior sec={55.93} />
      <group scale={bonkAt(60.5, 60.5, 0.22)}><Stopwatch p={[0.35, 1.17, 0.58]} sec={16} scale={0.55} /></group>
      <Doodle a={ARTEM} />
    </Scene3D>) },
  // 8: 63.47–69.53 — первым зашёл Пётр
  { t0: 63.47, t1: 69.53, el: (
    <Scene3D t0={63.47} cam={cam(63.47, 69.53, [1.85, 1.3, 2.15], [1.5, 1.28, 1.95], [-0.15, 1.2, 0.45], 74)}
      focus={[0.1, 1.2, 0.9]} light="pvzInterior" bg="#1a2434">
      <Interior sec={63.47} /><Doodle a={ARTEM} /><Doodle a={PYOTR} />
    </Scene3D>) },
  // 9: 69.53–79.57 — Пётр наклонился к уху и прошептал
  { t0: 69.53, t1: 79.57, el: (
    <Scene3D t0={69.53} cam={cam(69.53, 79.57, [1.4, 1.32, 2.1], [1.05, 1.3, 1.9], [-0.2, 1.25, 0.5], 70)}
      focus={[-0.1, 1.25, 0.85]} light="pvzInterior" bg="#1a2434">
      <Interior sec={69.53} /><Doodle a={ARTEM} /><Doodle a={PYOTR} />
    </Scene3D>) },
  // 10: 79.57–81.70 — ушёл без оглядки
  { t0: 79.57, t1: 81.70, el: (
    <Scene3D t0={79.57} cam={cam(79.57, 81.70, [1.5, 1.3, 2.1], [1.2, 1.28, 1.9], [0.1, 1.2, 0.6], 74)}
      focus={[-0.55, 1.2, -0.3]} light="pvzInterior" bg="#1a2434">
      <Interior sec={79.57} /><Doodle a={ARTEM} /><Doodle a={PYOTR} />
    </Scene3D>) },
  // 11: 81.70–87.30 — «Блять, ну и приколы…» — дверь снова открылась
  { t0: 81.70, t1: 87.30, el: (
    <Scene3D t0={81.70} cam={cam(81.70, 87.30, [-0.8, 1.3, 2.0], [-0.4, 1.28, 1.8], [-0.5, 1.25, 0.2], 74)}
      focus={[-0.6, 1.25, -0.3]} light="pvzInterior" bg="#1a2434">
      <Interior sec={81.70} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 12: 87.30–92.30 — вошёл он: куртка, шапка, телефон
  { t0: 87.30, t1: 92.30, el: (
    <Scene3D t0={87.30} cam={cam(87.30, 92.30, [1.9, 1.32, 2.2], [1.55, 1.3, 2.0], [0.0, 1.25, 0.55], 74)}
      focus={[0.4, 1.25, 1.2]} light="pvzInterior" bg="#1a2434">
      <Interior sec={87.30} /><Doodle a={ARTEM} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 13: 92.30–100.43 — «А лица нет… ровная гладкая кожа, как залитый воск»
  { t0: 92.30, t1: 100.43, el: (
    <Scene3D t0={92.30} cam={cam(92.30, 100.43, [0.35, 1.35, 3.0], [0.2, 1.33, 2.75], [0.55, 1.35, 1.3], 70)}
      focus={[0.55, 1.35, 1.3]} light="pvzInterior" bg="#1a2434" bokeh={7}>
      <Interior sec={92.30} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 14: 100.43–104.73 — дыхания на стекле нет
  { t0: 100.43, t1: 104.73, el: (
    <Scene3D t0={100.43} cam={cam(100.43, 104.73, [1.4, 1.35, 0.4], [1.05, 1.33, 0.25], [0.2, 1.4, 2.7], 74)}
      focus={[0.55, 1.35, 1.5]} light="pvzInterior" bg="#1a2434">
      <Interior sec={100.43} /><Doodle a={{ ...FACELESS, scale: 0.85, walk: undefined }} />
    </Scene3D>) },
  // 15: 104.73–111.90 — Артём побледнел, выдал заготовку
  { t0: 104.73, t1: 111.90, el: (
    <Scene3D t0={104.73} cam={cam(104.73, 111.90, [1.7, 1.3, 2.1], [1.35, 1.28, 1.9], [-0.15, 1.22, 0.5], 74)}
      focus={[-0.5, 1.25, -0.3]} light="pvzInterior" bg="#1a2434">
      <Interior sec={104.73} /><Doodle a={ARTEM} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 16: 111.90–118.23 — «А я посмотрел ему в лицо» — секундомер громче шагов
  { t0: 111.90, t1: 118.23, el: (
    <Scene3D t0={111.90} cam={cam(111.90, 118.23, [-1.3, 1.34, 1.7], [-1.0, 1.32, 1.5], [0.4, 1.3, 1.15], 72)}
      focus={[0.55, 1.35, 1.3]} light="pvzInterior" bg="#1a2434" bokeh={7}>
      <Interior sec={111.90} /><Doodle a={FACELESS} />
      <Stopwatch p={[0.35, 1.17, 0.58]} sec={72} scale={0.52} />
    </Scene3D>) },
  // 17: 118.23–121.47 — развернулся и ушёл в ту же дорогу
  { t0: 118.23, t1: 121.47, el: (
    <Scene3D t0={118.23} cam={cam(118.23, 121.47, [1.6, 1.4, 2.4], [1.3, 1.38, 2.2], [0.4, 1.25, 1.3], 76)}
      focus={[0.55, 1.3, 1.3]} light="pvzInterior" bg="#1a2434">
      <Interior sec={118.23} /><Doodle a={ARTEM} /><Doodle a={FACELESS} />
    </Scene3D>) },
  // 18: 121.47–130.90 — пришёл ещё один: тощая кожа, длинные пальцы
  { t0: 121.47, t1: 130.90, el: (
    <Scene3D t0={121.47} cam={cam(121.47, 130.90, [1.9, 1.32, 2.2], [1.55, 1.3, 2.0], [0.0, 1.22, 0.55], 74)}
      focus={[0.4, 1.25, 1.2]} light="pvzInterior" bg="#1a2434">
      <Interior sec={121.47} /><Doodle a={ARTEM} /><Doodle a={GAUNT} />
    </Scene3D>) },
  // 19: 130.90–138.93 — распечатка на стойке, прошёл к складу, решил глянуть в камеры
  { t0: 130.90, t1: 138.93, el: (
    <Scene3D t0={130.90} cam={cam(130.90, 138.93, [1.1, 1.3, 2.15], [0.75, 1.28, 1.95], [-0.2, 1.2, -0.1], 74)}
      focus={[-0.4, 1.2, -0.25]} light="pvzInterior" bg="#1a2434">
      <Interior sec={130.90} /><Doodle a={ARTEM} /><Doodle a={GAUNT} />
    </Scene3D>) },
  // 20: 138.93–149.23 — монитор: пусто; выглянул из-за угла — он всё ещё стоит
  { t0: 138.93, t1: 149.23, el: (
    <Scene3D t0={138.93} cam={cam(138.93, 149.23, [1.5, 1.32, 1.4], [1.15, 1.3, 1.1], [1.3, 1.25, -1.3], 74)}
      focus={[0.6, 1.25, -0.8]} light="pvzWarehouse" bg="#101927" fog={["#101927", 6, 18]}>
      <Warehouse sec={138.93} cctvEmpty />
      <Doodle a={{ ...ARTEM, pos: [-0.25, 0, -0.15], scale: 0.92, walk: undefined }} />
      <Doodle a={{ ...GAUNT, pos: [1.55, 0, -2.2], scale: 0.72, walk: undefined }} />
    </Scene3D>) },
  // 21: 149.23–159.37 — карта на скотче: «Там сидит СМОТРИТЕЛЬ»
  { t0: 149.23, t1: 159.37, el: (
    <Scene3D t0={149.23} cam={cam(149.23, 159.37, [2.0, 1.32, -0.2], [1.7, 1.3, -0.4], [3.7, 1.5, -2.15], 72)}
      focus={[3.6, 1.5, -2.1]} light="pvzWarehouse" bg="#101927" fog={["#101927", 6, 18]}>
      <Warehouse sec={149.23} cctvEmpty />
      <Doodle a={{ ...ARTEM, pos: [2.4, 0, -0.9], scale: 0.88, walk: undefined }} />
    </Scene3D>) },
  // 22: 159.37–166.13 — часы 02:00, секундомер не сбросился
  { t0: 159.37, t1: 166.13, el: (
    <Scene3D t0={159.37} cam={cam(159.37, 166.13, [1.5, 1.3, 2.15], [1.2, 1.28, 1.9], [-0.8, 1.25, -1.0], 74)}
      focus={[-0.6, 1.25, -0.3]} light="pvzInterior" bg="#1a2434">
      <Interior sec={159.37} />
      <group scale={bonkAt(161.57, 161.57, 0.2)}><Stopwatch p={[0.35, 1.17, 0.58]} sec={122} scale={0.55} /></group>
      <Doodle a={ARTEM} />
    </Scene3D>) },
  // 23: 166.13–170.47 — кто был клиентом, а кто предупреждением
  { t0: 166.13, t1: 170.47, el: (
    <Scene3D t0={166.13} cam={cam(166.13, 170.47, [1.9, 1.35, 2.3], [1.55, 1.32, 2.05], [-0.4, 1.28, -0.2], 76)}
      focus={[-0.55, 1.25, -0.3]} light="pvzInterior" bg="#1a2434">
      <Interior sec={166.13} /><Doodle a={ARTEM} />
    </Scene3D>) },
  // 24: 170.47–175.70 — финал на чёрном фоне
  { t0: 170.47, t1: 175.70, el: <FinaleCard /> },
];

// ================================================================ СУБТИТРЫ (Ricks Clips)
const Caption: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f >= Math.round(170.47 * FPS)) return null;   // финальные слова уже крупно на чёрном фоне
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

export const TOTAL = Math.round(SHOTS[SHOTS.length - 1].t1 * FPS);
export const Video: React.FC<{ noAudio?: boolean; onlyShot?: number }> = ({ noAudio = false, onlyShot }) => {
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b111c" }}>
      {SHOTS.map((s, i) => (onlyShot !== undefined && onlyShot !== i ? null :
        <Sequence key={i} from={Math.round(s.t0 * FPS)} durationInFrames={Math.round((s.t1 - s.t0) * FPS)}>{s.el}</Sequence>
      ))}
      <Caption />
      {/* голос: Роджер + шёпот Пётра (Джек) + Роджер; тихая музыка, без звуковых эффектов */}
      {!noAudio ? <>
        <Audio src={staticFile("roger_a.mp3")} />
        <Sequence from={Math.round(72.40 * FPS)} name="Пётр шёпотом">
          <Audio src={staticFile("voice_jack.mp3")} volume={1.05} />
        </Sequence>
        <Sequence from={Math.round((72.40 + 7.1575) * FPS)} name="Роджер продолжение">
          <Audio src={staticFile("roger_b.mp3")} />
        </Sequence>
        <Audio src={staticFile("music.mp3")} loop
          volume={(f) => interpolate(f, [0, 25, durationInFrames - 45, durationInFrames], [0, 0.11, 0.11, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      </> : null}
    </AbsoluteFill>
  );
};
