import { defineMessages } from "../config";

/** The maker edition's own words, where the full edition speaks about FTC and FIRST (lib/edition.ts). */
export const editionMessages = defineMessages({
  en: {
    home: {
      titleB: "Build it with your own hands.",
      subtitle: "Free electronics lessons, a 3D workshop and step-by-step builds for Arduino, ESP32 and Raspberry Pi.",
      mascotAlt: "Switch, the ropros keycap mascot, cheering",
    },
    about: {
      lead: "Making robotics education accessible to everyone.",
      mission: { title: "What we do", body: [
        "ropros is a free place to learn robotics: step-by-step Arduino, ESP32 and Raspberry Pi builds, the Switch Lab for electronics basics and a 3D workshop where you build a rover in the browser.",
        "The Project Finder shows what you can build from the parts you already own, and the community shares real builds.",
      ] },
      who: { title: "Who runs it", body: ["ropros was started by a student robotics team. Our mascot is Switch, a keycap with a lot of energy."] },
    },
    offline: {
      empty: "Nothing saved yet. Use “Save for offline” on a Switch Lab skill.",
      tip: "Save Switch Lab skills while you have Wi-Fi and open them later without internet.",
      back: "Back to Switch Lab",
    },
  },
  ru: {
    home: {
      titleB: "Соберите своими руками.",
      subtitle: "Бесплатные уроки электроники, 3D-мастерская и пошаговые проекты на Arduino, ESP32 и Raspberry Pi.",
      mascotAlt: "Switch, маскот-клавиша ropros, радуется",
    },
    about: {
      lead: "Делаем обучение робототехнике доступным для всех.",
      mission: { title: "Чем мы занимаемся", body: [
        "ropros — бесплатное место, где можно учиться робототехнике: пошаговые проекты на Arduino, ESP32 и Raspberry Pi, Switch Lab с основами электроники и 3D-мастерская, где ровер собирают прямо в браузере.",
        "Project Finder показывает, что можно собрать из деталей, которые у вас уже есть, а в сообществе делятся реальными сборками.",
      ] },
      who: { title: "Кто делает сайт", body: ["ropros начала школьная команда по робототехнике. Наш маскот — Switch, очень энергичная клавиша."] },
    },
    offline: {
      empty: "Пока ничего не сохранено. Нажмите «Сохранить для офлайна» на навыке Switch Lab.",
      tip: "Сохраните навыки Switch Lab, пока есть Wi-Fi, и открывайте их потом без интернета.",
      back: "Назад в Switch Lab",
    },
  },
  kk: {
    home: {
      titleB: "Өз қолыңызбен құрастырыңыз.",
      subtitle: "Тегін электроника сабақтары, 3D шеберхана және Arduino, ESP32, Raspberry Pi бойынша қадамдық жобалар.",
      mascotAlt: "Switch, ropros-тың пернетақта маскоты, қуанып тұр",
    },
    about: {
      lead: "Робототехниканы оқуды баршаға қолжетімді етеміз.",
      mission: { title: "Біз не істейміз", body: [
        "ropros — робототехниканы тегін үйренетін орын: Arduino, ESP32 және Raspberry Pi бойынша қадамдық жобалар, электроника негіздеріне арналған Switch Lab және роверді браузерде құрастыратын 3D шеберхана.",
        "Project Finder қолыңыздағы бөлшектерден не құрастыруға болатынын көрсетеді, ал қауымдастықта нағыз құрастырулармен бөліседі.",
      ] },
      who: { title: "Сайтты кім жасайды", body: ["ropros-ты оқушылардың робототехника командасы бастады. Біздің маскот — Switch, өте белсенді пернетақта пернесі."] },
    },
    offline: {
      empty: "Әзірге ештеңе сақталмаған. Switch Lab дағдысында «Офлайнға сақтау» батырмасын басыңыз.",
      tip: "Wi-Fi барда Switch Lab дағдыларын сақтап, кейін интернетсіз ашыңыз.",
      back: "Switch Lab-қа оралу",
    },
  },
});
