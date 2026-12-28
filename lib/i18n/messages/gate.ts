import { defineMessages } from "../config.ts";

export const gateMessages = defineMessages({
  en: {
    checking: "Checking your account…",
    simulator: { title: "Sign in to drive the robot", body: "The simulator is free. You need an account to run it: an email, a password and a maker name." },
    build: { title: "Sign in to build it in 3D", body: "The 3D builds are free. You need an account to open them: an email, a password and a maker name." },
    register: "Create a free account", signIn: "I have an account",
    classBefore: "In a class? ", classLink: "Join it with your teacher’s code", classAfter: ", no account needed.",
  },
  ru: {
    checking: "Проверяем аккаунт…",
    simulator: { title: "Войдите, чтобы управлять роботом", body: "Симулятор бесплатный. Для запуска нужен аккаунт: почта, пароль и ник." },
    build: { title: "Войдите, чтобы собрать в 3D", body: "3D-сборки бесплатные. Чтобы открыть их, нужен аккаунт: почта, пароль и ник." },
    register: "Создать бесплатный аккаунт", signIn: "У меня есть аккаунт",
    classBefore: "Вы в классе? ", classLink: "Войдите по коду учителя", classAfter: ", аккаунт не нужен.",
  },
  kk: {
    checking: "Аккаунт тексерілуде…",
    simulator: { title: "Роботты басқару үшін кіріңіз", body: "Симулятор тегін. Іске қосу үшін аккаунт керек: пошта, құпиясөз және мейкер аты." },
    build: { title: "3D-де құрастыру үшін кіріңіз", body: "3D құрастырулар тегін. Оларды ашу үшін аккаунт керек: пошта, құпиясөз және мейкер аты." },
    register: "Тегін аккаунт құру", signIn: "Аккаунтым бар",
    classBefore: "Сыныптасыз ба? ", classLink: "Мұғалімнің коды арқылы кіріңіз", classAfter: ", аккаунт қажет емес.",
  },
});
