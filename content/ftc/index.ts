import type { FtcLesson, L } from "./types.ts";
import { LEVEL_1 } from "./level-1.ts";
import { LEVEL_2 } from "./level-2.ts";
import { LEVEL_3 } from "./level-3.ts";
import { LEVEL_4 } from "./level-4.ts";
import { LEVEL_5 } from "./level-5.ts";

export type { FtcLesson } from "./types.ts";

export type FtcLevel = { n: 1 | 2 | 3 | 4 | 5; title: L; summary: L; lessons: FtcLesson[] };

export const FTC_LEVELS: FtcLevel[] = [
  { n: 1, lessons: LEVEL_1,
    title: { en: "Robotics foundations", ru: "Основы робототехники", kk: "Робототехника негіздері" },
    summary: { en: "Electronics, motors, sensors, mechanisms, programming and safety.", ru: "Электроника, моторы, датчики, механизмы, программирование и техника безопасности.", kk: "Электроника, моторлар, датчиктер, механизмдер, бағдарламалау және қауіпсіздік." } },
  { n: 2, lessons: LEVEL_2,
    title: { en: "Introduction to FIRST", ru: "Знакомство с FIRST", kk: "FIRST-пен танысу" },
    summary: { en: "What FTC is, how a season works, joining or starting a team, Core Values and awards.", ru: "Что такое FTC, как идёт сезон, как вступить в команду или создать её, ценности и награды.", kk: "FTC деген не, маусым қалай өтеді, командаға қосылу не оны құру, құндылықтар мен марапаттар." } },
  { n: 3, lessons: LEVEL_3,
    title: { en: "FTC programming", ru: "Программирование FTC", kk: "FTC бағдарламалау" },
    summary: { en: "Java and the FTC SDK: TeleOp, encoders, IMU, Autonomous, PID and debugging.", ru: "Java и FTC SDK: TeleOp, энкодеры, IMU, Autonomous, ПИД и отладка.", kk: "Java және FTC SDK: TeleOp, энкодерлер, IMU, Autonomous, PID және жөндеу." } },
  { n: 4, lessons: LEVEL_4,
    title: { en: "FTC mechanical engineering", ru: "Механика FTC", kk: "FTC механикасы" },
    summary: { en: "Drivetrains, gear ratios, speed, intakes, lifts, CAD and maintenance.", ru: "Шасси, передаточные числа, скорость, захваты, подъёмники, CAD и обслуживание.", kk: "Шасси, беріліс саны, жылдамдық, қармауыштар, көтергіштер, CAD және күтім." } },
  { n: 5, lessons: LEVEL_5,
    title: { en: "Competition readiness", ru: "Готовность к соревнованиям", kk: "Жарысқа дайындық" },
    summary: { en: "Engineering process, portfolio, judging interview, inspection and strategy.", ru: "Инженерный процесс, портфолио, интервью с судьями, инспекция и стратегия.", kk: "Инженерлік процесс, портфолио, төрешілермен сұхбат, тексеру және стратегия." } },
];

export const FTC_LESSONS: FtcLesson[] = FTC_LEVELS.flatMap((l) => l.lessons);

export function ftcLesson(id: string): FtcLesson | undefined {
  return FTC_LESSONS.find((l) => l.id === id);
}

/** Passing score for a lesson quiz, percent. Matches the 70 % used by first_pathway_stats() (0007). */
export const FTC_PASS = 70;
