import { defineMessages } from "@/lib/i18n/config";

type Block = { title: string; body: string[] };

export const aboutMessages = defineMessages({
  en: {
    title: "About ropros",
    lead: "Making robotics education accessible and creating pathways into FIRST.",
    mission: {
      title: "What we do",
      body: [
        "ropros is a free place to learn robotics: step-by-step Arduino, ESP32 and Raspberry Pi builds, the Switch Lab for electronics basics, and the FTC Academy for students who want to join or start an FTC team.",
        "We also give teams simple tools to plan how they keep going, log their outreach and find help, and we point everyone to the official FIRST pages for anything that counts.",
      ],
    } satisfies Block,
    who: {
      title: "Who runs it",
      body: [
        "ropros comes from the FTC team Quattuor #24881. Our mascot is Switch, a keycap with a lot of energy.",
      ],
    } satisfies Block,
    independence: {
      title: "Independent of FIRST",
      body: [
        "ropros is not affiliated with, sponsored by or endorsed by FIRST. FIRST®, FIRST® Tech Challenge and FTC® are trademarks of FIRST.",
        "Lessons, level checks and completion records on ropros are not official FIRST material or certifications, and using the site does not qualify a team for any award. Always check the current Competition Manual.",
        "Arduino, ESP32 and Raspberry Pi builds on ropros are for learning. They are not automatically legal on an FTC competition robot; the game manual decides what is allowed.",
      ],
    } satisfies Block,
    data: {
      title: "Your data",
      body: [
        "We store only what the features need: your maker name, progress, the records you choose to add, and your email for signing in. Moderators see an email only when you allow contact.",
        "Please never post minors' full names, schools, phone numbers or addresses.",
      ],
    } satisfies Block,
    privacyLink: "Read the privacy policy",
    numbers: {
      title: "How we count",
      body: [
        "Public numbers count only records a moderator has checked. Self-reported milestones are shown apart from verified ones, and a visit to the website is never counted as a new FIRST participant. When there is no data yet, we show zero.",
      ],
    } satisfies Block,
    impactLink: "See the impact numbers",
    dev: {
      title: "How the site is built",
      body: [
        "ropros is a Next.js and TypeScript app with a Supabase (Postgres) database. Access rules live in the database, and scores, XP and verified records are written only by database functions.",
        "Every change runs unit tests and database attack tests in continuous integration before it ships.",
      ],
    } satisfies Block,
    repoLink: "Source code on GitHub",
    timelineTitle: "Development timeline",
    timelineLead: "Every change merged into the site, newest first, from the public pull requests on GitHub. Titles are kept as written, in English.",
    timelineCount: (n: number) => `${n} changes`,
    ai: {
      title: "AI-assisted development",
      body: [
        "Parts of the code, the lesson drafts and the translations were written with AI coding assistants and then reviewed by our team.",
        "The code in the lessons has been reviewed but not tested on a robot, and each lesson says so.",
        "The Russian and Kazakh translations have not all been reviewed by native speakers yet. If you find a mistake, please tell us.",
      ],
    } satisfies Block,
    contactTitle: "Found a mistake?",
    contactEmail: "Write to",
    contactIssues: "Open an issue on GitHub:",
  },
  ru: {
    title: "О ropros",
    lead: "Делаем обучение робототехнике доступным и открываем путь в FIRST.",
    mission: {
      title: "Чем мы занимаемся",
      body: [
        "ropros — бесплатное место, где можно учиться робототехнике: пошаговые проекты на Arduino, ESP32 и Raspberry Pi, Switch Lab с основами электроники и FTC Academy для школьников, которые хотят вступить в команду FTC или создать свою.",
        "Ещё мы даём командам простые инструменты: спланировать, как команда будет жить дальше, вести учёт популяризации и найти помощь. Во всём, что имеет официальное значение, мы направляем на официальные страницы FIRST.",
      ],
    } satisfies Block,
    who: {
      title: "Кто это делает",
      body: [
        "ropros создан командой FTC Quattuor #24881. Наш маскот — Switch, очень энергичная клавиша.",
      ],
    } satisfies Block,
    independence: {
      title: "Мы не связаны с FIRST",
      body: [
        "ropros не является частью FIRST, не спонсируется и не одобряется FIRST. FIRST®, FIRST® Tech Challenge и FTC® — товарные знаки FIRST.",
        "Уроки, проверки уровней и записи о прохождении на ropros — не официальные материалы и не сертификаты FIRST, и использование сайта не даёт команде права ни на одну награду. Всегда сверяйтесь с действующим Competition Manual.",
        "Проекты на Arduino, ESP32 и Raspberry Pi на ropros — для обучения. Они не становятся автоматически разрешёнными на соревновательном роботе FTC; что разрешено, определяет руководство по игре.",
      ],
    } satisfies Block,
    data: {
      title: "Ваши данные",
      body: [
        "Мы храним только то, что нужно функциям: имя мейкера, прогресс, записи, которые вы сами добавили, и email для входа. Модераторы видят email, только если вы разрешили связаться с вами.",
        "Пожалуйста, никогда не публикуйте полные имена, школы, телефоны или адреса несовершеннолетних.",
      ],
    } satisfies Block,
    privacyLink: "Политика конфиденциальности",
    numbers: {
      title: "Как мы считаем",
      body: [
        "Публичные цифры учитывают только записи, проверенные модератором. Этапы, о которых сообщили сами пользователи, показываются отдельно от подтверждённых, а посещение сайта никогда не считается новым участником FIRST. Если данных пока нет, мы показываем ноль.",
      ],
    } satisfies Block,
    impactLink: "Посмотреть цифры влияния",
    dev: {
      title: "Как устроен сайт",
      body: [
        "ropros — приложение на Next.js и TypeScript с базой данных Supabase (Postgres). Правила доступа заданы в самой базе, а баллы, XP и подтверждённые записи пишут только функции базы данных.",
        "Каждое изменение перед выпуском проходит модульные тесты и атакующие тесты базы данных в CI.",
      ],
    } satisfies Block,
    repoLink: "Исходный код на GitHub",
    timelineTitle: "История разработки",
    timelineLead: "Все изменения сайта, от новых к старым, по открытым pull request на GitHub. Названия оставлены как есть, на английском.",
    timelineCount: (n: number) => `Изменений: ${n}`,
    ai: {
      title: "Разработка с помощью ИИ",
      body: [
        "Часть кода, черновики уроков и переводы написаны с помощью ИИ-ассистентов для программирования, а затем проверены нашей командой.",
        "Код в уроках проверен вручную, но не испытан на роботе, и в каждом уроке это указано.",
        "Русский и казахский переводы ещё не все проверены носителями языка. Если найдёте ошибку, пожалуйста, сообщите нам.",
      ],
    } satisfies Block,
    contactTitle: "Нашли ошибку?",
    contactEmail: "Напишите на",
    contactIssues: "Создайте issue на GitHub:",
  },
  kk: {
    title: "ropros туралы",
    lead: "Робототехниканы оқуды қолжетімді етеміз және FIRST-ке жол ашамыз.",
    mission: {
      title: "Біз не істейміз",
      body: [
        "ropros — робототехниканы тегін үйренетін орын: Arduino, ESP32 және Raspberry Pi бойынша қадамдық жобалар, электроника негіздеріне арналған Switch Lab және FTC командасына қосылғысы немесе өз командасын құрғысы келетін оқушыларға арналған FTC Academy.",
        "Сондай-ақ командаларға қарапайым құралдар береміз: команданың әрі қарай қалай жұмыс істейтінін жоспарлау, танымалдандыру іс-шараларын есепке алу және көмек табу. Ресми маңызы бар нәрсенің бәрінде ресми FIRST беттеріне бағыттаймыз.",
      ],
    } satisfies Block,
    who: {
      title: "Мұны кім жасайды",
      body: [
        "ropros-ты Quattuor #24881 FTC командасы жасаған. Біздің маскот — Switch, өте белсенді пернетақта пернесі.",
      ],
    } satisfies Block,
    independence: {
      title: "FIRST-ке қатысы жоқ",
      body: [
        "ropros FIRST-тің бөлігі емес, FIRST демеушілік етпейді және мақұлдамайды. FIRST®, FIRST® Tech Challenge және FTC® — FIRST-тің тауар белгілері.",
        "ropros-тағы сабақтар, деңгей тексерулері және аяқтау жазбалары ресми FIRST материалдары немесе сертификаттары емес, ал сайтты пайдалану командаға ешбір марапатқа құқық бермейді. Әрдайым қолданыстағы Competition Manual-ды тексеріңіз.",
        "ropros-тағы Arduino, ESP32 және Raspberry Pi жобалары оқуға арналған. Олар FTC жарыс роботында автоматты түрде рұқсат етілмейді; не рұқсат етілетінін ойын нұсқаулығы шешеді.",
      ],
    } satisfies Block,
    data: {
      title: "Сіздің деректеріңіз",
      body: [
        "Біз функцияларға қажеттісін ғана сақтаймыз: мейкер атыңыз, үлгеріміңіз, өзіңіз қосқан жазбалар және кіруге арналған email. Модераторлар email-ді сіз байланысуға рұқсат бергенде ғана көреді.",
        "Кәмелетке толмағандардың толық аты-жөнін, мектебін, телефонын немесе мекенжайын ешқашан жарияламаңыз.",
      ],
    } satisfies Block,
    privacyLink: "Құпиялық саясаты",
    numbers: {
      title: "Біз қалай санаймыз",
      body: [
        "Жария сандар тек модератор тексерген жазбаларды есептейді. Пайдаланушылар өздері хабарлаған кезеңдер расталғандардан бөлек көрсетіледі, ал сайтқа кіру ешқашан FIRST-тің жаңа қатысушысы ретінде саналмайды. Деректер әлі жоқ болса, нөл көрсетеміз.",
      ],
    } satisfies Block,
    impactLink: "Әсер сандарын көру",
    dev: {
      title: "Сайт қалай жасалған",
      body: [
        "ropros — Next.js пен TypeScript-тегі қосымша, дерекқоры Supabase (Postgres). Қол жеткізу ережелері дерекқордың өзінде, ал ұпайларды, XP және расталған жазбаларды тек дерекқор функциялары жазады.",
        "Әр өзгеріс шығар алдында CI-да модульдік тесттерден және дерекқорға шабуыл тесттерінен өтеді.",
      ],
    } satisfies Block,
    repoLink: "GitHub-тағы бастапқы код",
    timelineTitle: "Әзірлеу тарихы",
    timelineLead: "Сайттағы барлық өзгерістер, жаңадан ескіге қарай, GitHub-тағы ашық pull request-тер бойынша. Атаулары жазылғандай, ағылшынша қалдырылды.",
    timelineCount: (n: number) => `${n} өзгеріс`,
    ai: {
      title: "ЖИ көмегімен әзірлеу",
      body: [
        "Кодтың бір бөлігі, сабақтардың жобалары және аудармалар бағдарламалауға арналған ЖИ көмекшілерінің көмегімен жазылып, кейін біздің команда тексерді.",
        "Сабақтардағы код қолмен тексерілген, бірақ роботта сыналмаған, және әр сабақта бұл көрсетілген.",
        "Орыс және қазақ тіліндегі аудармалардың бәрін әлі ана тілінде сөйлейтіндер тексерген жоқ. Қате тапсаңыз, бізге хабарлаңыз.",
      ],
    } satisfies Block,
    contactTitle: "Қате таптыңыз ба?",
    contactEmail: "Жазыңыз:",
    contactIssues: "GitHub-та issue ашыңыз:",
  },
});
