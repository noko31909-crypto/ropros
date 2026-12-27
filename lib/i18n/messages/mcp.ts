import { defineMessages } from "../config";

/** /mcp: how to connect ropros to Claude (server: app/api/mcp, lib/mcp). */
export const mcpMessages = defineMessages({
  en: {
    title: "ropros in Claude",
    lead: "Connect ropros to Claude, tell it which parts you have, and get a build with wiring, code and a shopping list.",
    copy: "Copy address", copied: "Copied",
    connectTitle: "Connect it",
    steps: ["In Claude, open the connectors settings and choose “Add custom connector”.", "Paste the address below and continue.", "Choose “No sign-in”. ropros needs no account or key here."],
    plans: "Claude’s Free plan allows one custom connector. On Team and Enterprise plans an owner adds it.",
    askTitle: "Then ask",
    asks: ["I have an Arduino Uno, an HC-SR04 and an SG90 servo. What can I build?", "Show me the wiring and the code for the four-wheel-drive rover.", "What do I still need to buy for it?", "Can I connect an HC-SR04 straight to an ESP32? Check my wiring."],
    goodTitle: "Good to know",
    good: ["The connection only reads the public guides. It can’t see your account, workbench or saved builds.", "Claude can make mistakes. Compare the wiring with the guide page before you power anything.", "Most builds passed an automatic circuit check but haven’t been tested on real hardware. Each guide says so.", "Other apps that support MCP over HTTP can use the same address.", "Claude is a product of Anthropic. ropros is independent and not affiliated with it."],
  },
  ru: {
    title: "ropros в Claude",
    lead: "Подключите ropros к Claude, напишите, какие детали у вас есть, и получите сборку со схемой, кодом и списком покупок.",
    copy: "Скопировать адрес", copied: "Скопировано",
    connectTitle: "Подключение",
    steps: ["В Claude откройте настройки коннекторов и выберите «Add custom connector».", "Вставьте адрес ниже и продолжите.", "Выберите «No sign-in». Аккаунт или ключ ropros здесь не нужен."],
    plans: "На бесплатном плане Claude можно добавить один свой коннектор. На планах Team и Enterprise его добавляет владелец.",
    askTitle: "Что спросить",
    asks: ["У меня есть Arduino Uno, HC-SR04 и серво SG90. Что можно собрать?", "Покажи схему и код полноприводного ровера.", "Что мне ещё купить для него?", "Можно подключить HC-SR04 напрямую к ESP32? Проверь мою схему."],
    goodTitle: "Важно знать",
    good: ["Подключение только читает открытые гайды. Ваш аккаунт, верстак и сохранённые сборки ему не видны.", "Claude может ошибаться. Сверьте проводку со страницей гайда, прежде чем подавать питание.", "Большинство сборок прошли автоматическую проверку схемы, но не тестировались на реальном железе. Это указано в каждом гайде.", "Другие приложения с поддержкой MCP по HTTP могут использовать тот же адрес.", "Claude — продукт Anthropic. ropros — независимый проект и с ней не связан."],
  },
  kk: {
    title: "Claude ішіндегі ropros",
    lead: "ropros-ты Claude-қа қосып, қандай бөлшектеріңіз бар екенін жазыңыз да, схемасы, коды және сатып алу тізімі бар жоба алыңыз.",
    copy: "Мекенжайды көшіру", copied: "Көшірілді",
    connectTitle: "Қосу",
    steps: ["Claude-та коннекторлар баптауын ашып, «Add custom connector» таңдаңыз.", "Төмендегі мекенжайды қойып, жалғастырыңыз.", "«No sign-in» таңдаңыз. Мұнда ropros аккаунты да, кілт те керек емес."],
    plans: "Claude-тың тегін жоспарында бір ғана жеке коннектор қосуға болады. Team және Enterprise жоспарларында оны иесі қосады.",
    askTitle: "Не сұрауға болады",
    asks: ["Менде Arduino Uno, HC-SR04 және SG90 сервосы бар. Не құрастыра аламын?", "Төрт доңғалақты ровердің схемасы мен кодын көрсет.", "Оған тағы не сатып алуым керек?", "HC-SR04-ті ESP32-ге тікелей қосуға бола ма? Схемамды тексер."],
    goodTitle: "Білген жөн",
    good: ["Қосылым тек ашық гайдтарды оқиды. Аккаунтыңызды, верстагыңызды және сақталған жобаларыңызды көрмейді.", "Claude қателесуі мүмкін. Қуат бермес бұрын сымдарды гайд бетімен салыстырыңыз.", "Жобалардың көбі автоматты схема тексерісінен өткен, бірақ нақты құрылғыда сыналмаған. Бұл әр гайдта жазылған.", "HTTP арқылы MCP қолдайтын басқа қолданбалар да осы мекенжайды пайдалана алады.", "Claude — Anthropic өнімі. ropros — тәуелсіз жоба, онымен байланысы жоқ."],
  },
});
