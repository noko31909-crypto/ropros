import type { FtcLesson } from "./types";

/**
 * FTC Academy, Level 2: Introduction to FIRST.
 * Rules and award facts come from official FIRST documents (linked, marked official) and are season-specific where marked.
 * Everything phrased as a suggestion is ropros advice, not a FIRST rule.
 */

const MANUAL = "https://ftc-resources.firstinspires.org/ftc/game/manual";

export const LEVEL_2: FtcLesson[] = [
  // ---------------------------------------------------------------------------------------------------------------
  {
    id: "l2-what-is-first",
    level: 2,
    title: {
      en: "What FIRST and FTC are",
      ru: "Что такое FIRST и FTC",
      kk: "FIRST және FTC деген не",
    },
    summary: {
      en: "The FIRST programs, what an FTC team actually does, and the control system every FTC robot uses.",
      ru: "Программы FIRST, чем на самом деле занимается команда FTC и какая система управления стоит на каждом роботе FTC.",
      kk: "FIRST бағдарламалары, FTC командасы шын мәнінде немен айналысады және әр FTC роботындағы басқару жүйесі.",
    },
    minutes: 20,
    objectives: [
      {
        en: "Name the three FIRST robotics programs and how they differ.",
        ru: "Назвать три робототехнические программы FIRST и объяснить, чем они отличаются.",
        kk: "FIRST-тің үш робототехника бағдарламасын атап, айырмашылығын түсіндіру.",
      },
      {
        en: "Describe what an FTC team does during a season, beyond building the robot.",
        ru: "Описать, чем команда FTC занимается за сезон, кроме сборки робота.",
        kk: "FTC командасы маусым бойы робот құрастырудан басқа немен айналысатынын сипаттау.",
      },
      {
        en: "Explain the roles of the Control Hub and the Driver Station.",
        ru: "Объяснить, зачем нужны Control Hub и Driver Station.",
        kk: "Control Hub пен Driver Station не үшін керек екенін түсіндіру.",
      },
      {
        en: "Tell official FIRST information apart from ropros advice in this academy.",
        ru: "Отличать официальную информацию FIRST от советов ropros в этой академии.",
        kk: "Осы академияда FIRST-тің ресми ақпаратын ropros кеңестерінен ажырату.",
      },
    ],
    body: [
      {
        en: "FIRST (For Inspiration and Recognition of Science and Technology) is a non-profit organisation founded in 1989 by inventor Dean Kamen. It runs several robotics programs for different ages: FIRST LEGO League for younger students, built around LEGO robots and research projects; FIRST Tech Challenge (FTC) for secondary-school students; and FIRST Robotics Competition (FRC), with much larger, heavier robots. Age and grade eligibility is published by FIRST on firstinspires.org and can change, so check it there rather than relying on a number from a blog.",
        ru: "FIRST (For Inspiration and Recognition of Science and Technology) — некоммерческая организация, которую основал изобретатель Дин Кеймен в 1989 году. У неё есть несколько робототехнических программ для разного возраста: FIRST LEGO League для младших школьников, с роботами LEGO и исследовательскими проектами; FIRST Tech Challenge (FTC) для старшеклассников и учеников средней школы; FIRST Robotics Competition (FRC) с гораздо более крупными и тяжёлыми роботами. Возрастные требования публикует сама FIRST на firstinspires.org, и они могут меняться, поэтому проверяйте их там, а не по цифрам из чужих статей.",
        kk: "FIRST (For Inspiration and Recognition of Science and Technology) — өнертапқыш Дин Кеймен 1989 жылы құрған коммерциялық емес ұйым. Оның әр жасқа арналған бірнеше робототехника бағдарламасы бар: кіші оқушыларға арналған FIRST LEGO League (LEGO роботтары мен зерттеу жобалары); жоғары сынып оқушыларына арналған FIRST Tech Challenge (FTC); әлдеқайда үлкен әрі ауыр роботтары бар FIRST Robotics Competition (FRC). Жас бойынша талаптарды FIRST өзі firstinspires.org сайтында жариялайды және олар өзгеруі мүмкін, сондықтан басқа мақалалардағы сандарға емес, сол сайтқа сүйеніңіз.",
      },
      {
        en: "In FTC, a team of students designs, builds and programs a robot to play a game that FIRST announces each year. Every team in the world plays the same game that season, under the same Competition Manual, which limits things like robot size, motors and allowed parts. FIRST builds its programs around students doing the engineering, with adult coaches and mentors guiding, teaching and keeping the work safe.",
        ru: "В FTC команда школьников проектирует, собирает и программирует робота для игры, которую FIRST объявляет каждый год. Все команды мира в этом сезоне играют в одну и ту же игру по одному Competition Manual, который ограничивает размеры робота, количество моторов, допустимые детали и многое другое. Программы FIRST построены так, что инженерную работу делают сами ученики, а взрослые тренеры и наставники направляют, учат и следят за безопасностью.",
        kk: "FTC-де оқушылар командасы FIRST жыл сайын жариялайтын ойынға арнап робот жобалайды, құрастырады және бағдарламалайды. Сол маусымда әлемдегі барлық команда бір ойынды бір Competition Manual бойынша ойнайды; ол роботтың өлшемін, моторлар санын, рұқсат етілген бөлшектерді және т.б. шектейді. FIRST бағдарламаларында инженерлік жұмысты оқушылардың өздері атқарады, ал ересек жаттықтырушылар мен тәлімгерлер бағыт береді, үйретеді және қауіпсіздікті қадағалайды.",
      },
      {
        en: "Every FTC robot uses the same kind of control system. The Control Hub sits on the robot: it is an Android-based controller that runs the team's code and connects to the motors, servos and sensors. The Driver Station (an Android phone with the Driver Station app, or a REV Driver Hub) stays with the drivers: it reads the gamepads, lets you pick and start an OpMode and shows telemetry. Teams write code in Java (Android Studio or OnBot Java) or in Blocks.",
        ru: "На всех роботах FTC используется одинаковая система управления. Control Hub стоит на роботе: это контроллер на базе Android, который выполняет код команды и к которому подключаются моторы, сервоприводы и датчики. Driver Station (Android-телефон с приложением Driver Station или REV Driver Hub) остаётся у пилотов: он считывает геймпады, позволяет выбрать и запустить OpMode и показывает телеметрию. Код пишут на Java (Android Studio или OnBot Java) или в Blocks.",
        kk: "Барлық FTC роботында басқару жүйесі бірдей. Control Hub роботтың үстінде тұрады: бұл команданың кодын орындайтын Android негізіндегі контроллер, оған моторлар, сервожетектер және датчиктер қосылады. Driver Station (Driver Station қосымшасы бар Android телефон немесе REV Driver Hub) жүргізушілердің қолында болады: ол геймпадтарды оқиды, OpMode таңдап іске қосуға мүмкіндік береді және телеметрияны көрсетеді. Кодты Java тілінде (Android Studio немесе OnBot Java) немесе Blocks арқылы жазады.",
      },
      {
        en: "Arduino, ESP32 and Raspberry Pi boards are not legal as the robot controller on an FTC competition robot; the manual defines the allowed control system. ropros projects with those boards are educational prototypes. They are still useful: motors, encoders, PWM, sensors and feedback loops work the same way, so skills from a ropros rover carry over to a Control Hub.",
        ru: "Платы Arduino, ESP32 и Raspberry Pi нельзя использовать как контроллер робота на соревновательном роботе FTC: допустимую систему управления определяет регламент. Проекты ropros на этих платах — учебные прототипы. Но они полезны: моторы, энкодеры, ШИМ, датчики и обратная связь работают так же, поэтому навыки, полученные на ровере ropros, пригодятся и с Control Hub.",
        kk: "Arduino, ESP32 және Raspberry Pi платаларын FTC жарыс роботында робот контроллері ретінде қолдануға болмайды: рұқсат етілген басқару жүйесін ереже анықтайды. Осы платалардағы ropros жобалары — оқу прототиптері. Бірақ олар пайдалы: моторлар, энкодерлер, ШИМ, датчиктер мен кері байланыс дәл солай жұмыс істейді, сондықтан ropros роверінде алған дағдылар Control Hub-пен жұмыс істегенде де керек болады.",
      },
      {
        en: "FTC is more than the robot. Teams keep an engineering portfolio, talk to judges, do outreach in their community and are expected to follow the FIRST Core Values; later lessons cover each of these. In this academy, statements about rules and awards come from official FIRST documents, which we link and mark as official. Anything phrased as a suggestion is ropros advice, and when the two disagree, the official document wins.",
        ru: "FTC — это не только робот. Команды ведут инженерное портфолио, проходят собеседование с судьями, занимаются популяризацией в своём сообществе и следуют ценностям FIRST; всё это разбирается в следующих уроках. В этой академии утверждения о правилах и наградах взяты из официальных документов FIRST, на которые мы ссылаемся и помечаем как официальные. Всё, что сформулировано как совет, — это рекомендации ropros, и если они расходятся с официальным документом, прав документ.",
        kk: "FTC тек робот емес. Командалар инженерлік портфолио жүргізеді, қазылармен сұхбаттасады, өз қауымдастығында танымалдандыру жұмысын жүргізеді және FIRST құндылықтарын ұстанады; мұның бәрі келесі сабақтарда қаралады. Бұл академияда ережелер мен марапаттар туралы тұжырымдар FIRST-тің ресми құжаттарынан алынған, біз оларға сілтеме беріп, ресми деп белгілейміз. Кеңес ретінде айтылғанның бәрі — ropros ұсынысы, ал ол ресми құжатпен сәйкес келмесе, құжат дұрыс болып саналады.",
      },
    ],
    mistakes: [
      {
        en: "Thinking FTC is only about the robot and ignoring the portfolio, judging and outreach.",
        ru: "Считать, что FTC — это только робот, и забывать о портфолио, судействе и популяризации.",
        kk: "FTC тек робот туралы деп ойлап, портфолионы, бағалауды және танымалдандыру жұмысын ұмыту.",
      },
      {
        en: "Assuming an Arduino, ESP32 or Raspberry Pi can be the main controller on a competition robot.",
        ru: "Думать, что Arduino, ESP32 или Raspberry Pi можно поставить главным контроллером на соревновательного робота.",
        kk: "Arduino, ESP32 немесе Raspberry Pi жарыс роботында негізгі контроллер бола алады деп ойлау.",
      },
      {
        en: "Mixing up rules from FLL, FRC and FTC, or reading another program's manual.",
        ru: "Путать правила FLL, FRC и FTC или читать регламент другой программы.",
        kk: "FLL, FRC және FTC ережелерін шатастыру немесе басқа бағдарламаның регламентін оқу.",
      },
    ],
    exercise: {
      en: "On firstinspires.org, find the pages for FIRST LEGO League, FIRST Tech Challenge and FIRST Robotics Competition. For each, write one line: who it is for, what kind of robot it uses and what a season looks like. Add the link you took each line from, then note which program fits you now.",
      ru: "На firstinspires.org найдите страницы FIRST LEGO League, FIRST Tech Challenge и FIRST Robotics Competition. Для каждой программы напишите одну строку: для кого она, какой робот используется и как выглядит сезон. Рядом укажите ссылку, откуда взята информация, и отметьте, какая программа подходит вам сейчас.",
      kk: "firstinspires.org сайтынан FIRST LEGO League, FIRST Tech Challenge және FIRST Robotics Competition беттерін табыңыз. Әр бағдарлама үшін бір жол жазыңыз: кімге арналған, қандай робот қолданылады, маусым қалай өтеді. Әр жолдың қасына ақпарат алынған сілтемені қосып, қазір сізге қай бағдарлама сәйкес келетінін белгілеңіз.",
    },
    expected: {
      en: "A three-line comparison with a source link on every line and a short note on which program you would join and why.",
      ru: "Сравнение из трёх строк со ссылкой на источник в каждой и короткая заметка о том, в какую программу вы пошли бы и почему.",
      kk: "Әр жолында дереккөз сілтемесі бар үш жолдық салыстыру және қай бағдарламаға неліктен қосылар едіңіз деген қысқа жазба.",
    },
    questions: [
      {
        id: "l2-what-is-first-q1",
        prompt: {
          en: "Which device runs the team's code on an FTC robot?",
          ru: "Какое устройство выполняет код команды на роботе FTC?",
          kk: "FTC роботында команданың кодын қай құрылғы орындайды?",
        },
        options: [
          {
            text: { en: "The Control Hub", ru: "Control Hub", kk: "Control Hub" },
            ok: true,
            why: {
              en: "Right: the Control Hub is on the robot, runs the OpModes and drives the motors, servos and sensors.",
              ru: "Верно: Control Hub стоит на роботе, выполняет OpMode и управляет моторами, сервоприводами и датчиками.",
              kk: "Дұрыс: Control Hub роботта тұрады, OpMode-тарды орындайды және моторлар, сервожетектер мен датчиктерді басқарады.",
            },
          },
          {
            text: { en: "The Driver Station", ru: "Driver Station", kk: "Driver Station" },
            why: {
              en: "The Driver Station reads the gamepads and lets you start an OpMode, but the robot code itself runs on the robot.",
              ru: "Driver Station считывает геймпады и запускает OpMode, но сам код робота выполняется на роботе.",
              kk: "Driver Station геймпадтарды оқып, OpMode-ты іске қосады, бірақ роботтың коды роботтың өзінде орындалады.",
            },
          },
          {
            text: { en: "An Arduino Uno wired to the motors", ru: "Arduino Uno, подключённая к моторам", kk: "Моторларға қосылған Arduino Uno" },
            why: {
              en: "An Arduino is not a legal robot controller in FTC competition; it is fine for learning, not for the competition robot.",
              ru: "Arduino не является разрешённым контроллером робота на соревнованиях FTC: для учёбы подходит, для соревновательного робота — нет.",
              kk: "Arduino FTC жарысында рұқсат етілген робот контроллері емес: оқуға жарайды, жарыс роботына жарамайды.",
            },
          },
        ],
      },
      {
        id: "l2-what-is-first-q2",
        prompt: {
          en: "You built a great ESP32 rover on ropros. Can the ESP32 be the main controller of your FTC competition robot?",
          ru: "Вы собрали отличный ровер на ESP32 по проекту ropros. Может ли ESP32 быть главным контроллером вашего соревновательного робота FTC?",
          kk: "Сіз ropros жобасы бойынша ESP32-де жақсы ровер құрастырдыңыз. ESP32 FTC жарыс роботыңыздың негізгі контроллері бола ала ма?",
        },
        options: [
          {
            text: {
              en: "No: the manual defines the allowed control system, but the skills you learned still transfer.",
              ru: "Нет: допустимую систему управления определяет регламент, но полученные навыки всё равно пригодятся.",
              kk: "Жоқ: рұқсат етілген басқару жүйесін регламент анықтайды, бірақ алған дағдыларыңыз бәрібір керек болады.",
            },
            ok: true,
            why: {
              en: "Right: legality is set by the Competition Manual, and motors, PWM, encoders and sensors work the same way on a Control Hub.",
              ru: "Верно: допустимость определяет Competition Manual, а моторы, ШИМ, энкодеры и датчики на Control Hub работают так же.",
              kk: "Дұрыс: рұқсатты Competition Manual анықтайды, ал моторлар, ШИМ, энкодерлер мен датчиктер Control Hub-та да солай жұмыс істейді.",
            },
          },
          {
            text: {
              en: "Yes, as long as you program it in Java.",
              ru: "Да, если программировать его на Java.",
              kk: "Иә, егер оны Java-да бағдарламаласаңыз.",
            },
            why: {
              en: "The programming language is not the issue: the rule is about which controller hardware is allowed.",
              ru: "Дело не в языке программирования: правило касается того, какой контроллер разрешён.",
              kk: "Мәселе бағдарламалау тілінде емес: ереже қай контроллерге рұқсат етілгені туралы.",
            },
          },
          {
            text: {
              en: "Yes, but only on small robots.",
              ru: "Да, но только на маленьких роботах.",
              kk: "Иә, бірақ тек кішкентай роботтарда.",
            },
            why: {
              en: "Robot size has nothing to do with it; every competition robot must use the control system the manual allows.",
              ru: "Размер робота тут ни при чём: каждый соревновательный робот должен использовать систему управления, разрешённую регламентом.",
              kk: "Роботтың өлшемінің бұған қатысы жоқ: әр жарыс роботы регламент рұқсат еткен басқару жүйесін қолдануы керек.",
            },
          },
        ],
      },
      {
        id: "l2-what-is-first-q3",
        prompt: {
          en: "Who should lead the design and build work on an FTC team?",
          ru: "Кто должен вести проектирование и сборку в команде FTC?",
          kk: "FTC командасында жобалау мен құрастыруды кім жүргізуі керек?",
        },
        options: [
          {
            text: {
              en: "The students, with adult coaches and mentors guiding them",
              ru: "Ученики, а взрослые тренеры и наставники им помогают",
              kk: "Оқушылар, ал ересек жаттықтырушылар мен тәлімгерлер көмектеседі",
            },
            ok: true,
            why: {
              en: "Right: FIRST programs are built around students doing the engineering while adults guide and keep it safe.",
              ru: "Верно: программы FIRST построены на том, что инженерную работу делают ученики, а взрослые направляют и следят за безопасностью.",
              kk: "Дұрыс: FIRST бағдарламаларында инженерлік жұмысты оқушылар атқарады, ал ересектер бағыт беріп, қауіпсіздікті қадағалайды.",
            },
          },
          {
            text: {
              en: "The mentors build it; the students drive it",
              ru: "Наставники собирают, ученики управляют",
              kk: "Тәлімгерлер құрастырады, оқушылар басқарады",
            },
            why: {
              en: "That takes the learning away from students, which is the opposite of what FIRST is for, and judges talk to students about their own work.",
              ru: "Так ученики лишаются обучения — это противоположно целям FIRST, к тому же судьи расспрашивают учеников об их собственной работе.",
              kk: "Бұлай оқушылар үйренбей қалады — бұл FIRST мақсатына қайшы, оның үстіне қазылар оқушылардан өз жұмысы туралы сұрайды.",
            },
          },
          {
            text: {
              en: "Whoever is fastest, usually the coach",
              ru: "Тот, кто быстрее, обычно тренер",
              kk: "Кім тезірек болса, әдетте жаттықтырушы",
            },
            why: {
              en: "Speed is not the goal of the program; student learning is, even if it takes longer.",
              ru: "Цель программы не скорость, а обучение учеников, даже если это дольше.",
              kk: "Бағдарламаның мақсаты жылдамдық емес, оқушылардың үйренуі, тіпті ол ұзағырақ болса да.",
            },
          },
        ],
      },
    ],
    docs: [
      { label: "FIRST (firstinspires.org)", href: "https://www.firstinspires.org/", official: true },
      { label: "FTC Docs", href: "https://ftc-docs.firstinspires.org/", official: true },
      { label: "FtcRobotController (FTC SDK on GitHub)", href: "https://github.com/FIRST-Tech-Challenge/FtcRobotController", official: true },
    ],
    related: { lab: ["motors", "pwm"], guides: ["mecanum-rover", "four-wheel-drive-rover"] },
  },

  // ---------------------------------------------------------------------------------------------------------------
  {
    id: "l2-season",
    level: 2,
    season: "2026-2027",
    title: {
      en: "How an FTC season and competition work",
      ru: "Как устроены сезон и соревнования FTC",
      kk: "FTC маусымы мен жарыстары қалай өтеді",
    },
    summary: {
      en: "From the game reveal to championships: event types, alliances, match periods and judging.",
      ru: "От презентации игры до чемпионатов: виды соревнований, альянсы, периоды матча и судейство.",
      kk: "Ойынның таныстырылымынан чемпионаттарға дейін: жарыс түрлері, альянстар, матч кезеңдері және бағалау.",
    },
    minutes: 25,
    objectives: [
      {
        en: "Describe the yearly season cycle from the game reveal to championships.",
        ru: "Описать годовой цикл сезона от презентации игры до чемпионатов.",
        kk: "Ойын таныстырылымынан чемпионаттарға дейінгі жылдық маусым циклін сипаттау.",
      },
      {
        en: "Explain alliances and the Autonomous and Driver-Controlled (TeleOp) periods of a match.",
        ru: "Объяснить, что такое альянсы и периоды матча Autonomous и Driver-Controlled (TeleOp).",
        kk: "Альянстар мен матчтың Autonomous және Driver-Controlled (TeleOp) кезеңдерін түсіндіру.",
      },
      {
        en: "Find season-specific numbers in the current Competition Manual instead of guessing them.",
        ru: "Находить цифры текущего сезона в действующем Competition Manual, а не угадывать их.",
        kk: "Маусымға тән сандарды болжамай, қолданыстағы Competition Manual-дан табу.",
      },
    ],
    body: [
      {
        en: "Each FTC season starts with the game reveal in early autumn. FIRST publishes the game and the Competition Manual, then releases updates during the season, so always check that you are reading the latest version. The game changes every year, which means last season's robot and strategy rarely fit the new rules.",
        ru: "Каждый сезон FTC начинается с презентации игры ранней осенью. FIRST публикует игру и Competition Manual, а в течение сезона выпускает обновления, поэтому всегда проверяйте, что читаете последнюю версию. Игра меняется каждый год, так что робот и стратегия прошлого сезона редко подходят под новые правила.",
        kk: "Әр FTC маусымы ерте күзде ойынның таныстырылымынан басталады. FIRST ойын мен Competition Manual-ды жариялайды, ал маусым бойы жаңартулар шығарады, сондықтан әрқашан соңғы нұсқаны оқып отырғаныңызды тексеріңіз. Ойын жыл сайын өзгереді, сондықтан өткен маусымның роботы мен стратегиясы жаңа ережелерге сирек сай келеді.",
      },
      {
        en: "Teams play at several kinds of events. In regions that use leagues, league meets let teams play matches and build up ranking data, but league meets give no awards. Qualifiers and league tournaments combine matches with judging and awards, and they lead to championships. How teams advance, and which event types your region runs, is set by the manual and your regional organisers, so check both.",
        ru: "Команды выступают на соревнованиях нескольких видов. В регионах с лигами на league meets команды играют матчи и набирают рейтинговые данные, но наград на league meets не вручают. Квалификации (qualifiers) и турниры лиг сочетают матчи с судейством и наградами и ведут к чемпионатам. Как команды проходят дальше и какие виды соревнований есть в вашем регионе, определяют регламент и региональные организаторы — проверьте и то и другое.",
        kk: "Командалар бірнеше түрлі жарыстарға қатысады. Лига жүйесі бар өңірлерде league meets кезінде командалар матч ойнап, рейтинг деректерін жинайды, бірақ league meets-те марапат берілмейді. Іріктеу жарыстары (qualifiers) мен лига турнирлері матчтарды бағалау және марапаттармен біріктіреді және чемпионаттарға жол ашады. Командалардың келесі кезеңге қалай өтетінін және өңіріңізде қандай жарыстар бар екенін регламент пен өңірлік ұйымдастырушылар анықтайды, екеуін де тексеріңіз.",
      },
      {
        en: "A match is played by two alliances, red and blue, of two teams each. In qualification matches your alliance partners change from match to match, so you learn to cooperate with teams you just met. Every match starts with the Autonomous period, when robots run pre-programmed code with no driver input, followed by the Driver-Controlled (TeleOp) period, when drivers use gamepads. The exact durations and scoring are in the manual.",
        ru: "Матч играют два альянса, красный и синий, по две команды в каждом. В квалификационных матчах партнёры по альянсу меняются от матча к матчу, поэтому приходится учиться работать с командами, с которыми вы только что познакомились. Каждый матч начинается с периода Autonomous, когда роботы выполняют заранее написанную программу без участия пилотов, затем идёт период Driver-Controlled (TeleOp), когда пилоты управляют геймпадами. Точная длительность периодов и подсчёт очков описаны в регламенте.",
        kk: "Матчты әрқайсысында екі командадан тұратын қызыл және көк екі альянс ойнайды. Іріктеу матчтарында альянстағы серіктестер матч сайын ауысады, сондықтан жаңа ғана танысқан командалармен бірге жұмыс істеуді үйренесіз. Әр матч Autonomous кезеңінен басталады: роботтар жүргізушінің араласуынсыз алдын ала жазылған бағдарламаны орындайды; одан кейін жүргізушілер геймпадпен басқаратын Driver-Controlled (TeleOp) кезеңі келеді. Кезеңдердің нақты ұзақтығы мен ұпай есебі регламентте жазылған.",
      },
      {
        en: "Judging runs alongside the matches at events that give awards. Teams usually have an interview with judges and submit an engineering portfolio, and the event schedule tells you when. Before playing, robots must pass inspection against the robot rules, so the manual matters from the first day of building, not just at the event.",
        ru: "На соревнованиях с наградами судейство идёт параллельно с матчами. Обычно у команды есть собеседование с судьями и она сдаёт инженерное портфолио; время указано в расписании соревнования. Перед матчами робот должен пройти инспекцию на соответствие правилам, поэтому регламент важен с первого дня сборки, а не только на соревновании.",
        kk: "Марапат берілетін жарыстарда бағалау матчтармен қатар жүреді. Әдетте команда қазылармен сұхбаттасады және инженерлік портфолио тапсырады; уақыты жарыс кестесінде көрсетіледі. Матчқа дейін робот ережелерге сәйкестігі бойынша инспекциядан өтуі керек, сондықтан регламент жарыста ғана емес, құрастырудың алғашқы күнінен бастап маңызды.",
      },
      {
        en: "This lesson deliberately does not quote match times, robot size limits or point values: they are season-specific, and a wrong number copied from a video costs points. We suggest keeping a one-page cheat sheet with the values you need, each with its rule number and the manual version, and updating it when FIRST publishes an update.",
        ru: "В этом уроке мы намеренно не приводим длительность матчей, ограничения на размер робота и стоимость очков: они меняются каждый сезон, а неверная цифра из видео стоит очков. Мы советуем вести шпаргалку на одну страницу с нужными значениями, указывая номер правила и версию регламента, и обновлять её, когда FIRST выпускает обновление.",
        kk: "Бұл сабақта матч ұзақтығын, робот өлшемінің шектеулерін және ұпай мөлшерін әдейі келтірмейміз: олар маусым сайын өзгереді, ал бейнежазбадан алынған қате сан ұпайдан айырады. Қажетті мәндерді ереже нөмірі мен регламент нұсқасын көрсетіп, бір беттік анықтамаға жазып, FIRST жаңарту шығарған сайын оны жаңартып отыруды ұсынамыз.",
      },
    ],
    diagram: [
      "Game reveal (early autumn)",
      "        |",
      "  design / build / code / test",
      "        |",
      "League meets ........ matches, ranking data, no awards",
      "        |",
      "Qualifier / league tournament .. matches + judging + awards",
      "        |",
      "Championships ....... advancement rules: see manual",
      "",
      "Match:  RED alliance (2 teams)  vs  BLUE alliance (2 teams)",
      "        [ Autonomous ] --> [ Driver-Controlled (TeleOp) ]",
    ].join("\n"),
    mistakes: [
      {
        en: "Designing from memory of last season's rules instead of the new manual.",
        ru: "Проектировать по памяти о прошлом сезоне, а не по новому регламенту.",
        kk: "Жаңа регламент бойынша емес, өткен маусымның ережелерін есте сақтап жобалау.",
      },
      {
        en: "Reading an old version of the manual and missing a season update.",
        ru: "Читать старую версию регламента и пропустить обновление сезона.",
        kk: "Регламенттің ескі нұсқасын оқып, маусымдық жаңартуды өткізіп алу.",
      },
      {
        en: "Leaving robot inspection rules until event day.",
        ru: "Откладывать правила инспекции робота до дня соревнований.",
        kk: "Робот инспекциясының ережелерін жарыс күніне дейін қалдыру.",
      },
    ],
    exercise: {
      en: "Open the current Competition Manual and note its version. Find and copy: the length of each match period, the robot size limit at the start of a match, and the event types described for the season. Write each value with its rule or section number.",
      ru: "Откройте действующий Competition Manual и запишите его версию. Найдите и выпишите: длительность каждого периода матча, ограничение на размер робота в начале матча и виды соревнований этого сезона. Каждое значение запишите с номером правила или раздела.",
      kk: "Қолданыстағы Competition Manual-ды ашып, оның нұсқасын жазыңыз. Матчтың әр кезеңінің ұзақтығын, матч басындағы робот өлшемінің шегін және осы маусымның жарыс түрлерін тауып, көшіріп алыңыз. Әр мәнді ереже немесе бөлім нөмірімен жазыңыз.",
    },
    expected: {
      en: "A one-page cheat sheet: manual version at the top, every value copied from the manual with its rule or section reference, nothing taken from videos or memory.",
      ru: "Шпаргалка на одну страницу: вверху версия регламента, каждое значение взято из регламента со ссылкой на правило или раздел, ничего из видео или по памяти.",
      kk: "Бір беттік анықтама: жоғарыда регламент нұсқасы, әр мән регламенттен ереже немесе бөлім сілтемесімен алынған, бейнежазбадан не жаттан ештеңе жоқ.",
    },
    questions: [
      {
        id: "l2-season-q1",
        prompt: {
          en: "What happens during the Autonomous period of a match?",
          ru: "Что происходит в период Autonomous?",
          kk: "Autonomous кезеңінде не болады?",
        },
        options: [
          {
            text: {
              en: "Robots run pre-programmed code with no driver input",
              ru: "Роботы выполняют заранее написанную программу без участия пилотов",
              kk: "Роботтар жүргізушінің араласуынсыз алдын ала жазылған бағдарламаны орындайды",
            },
            ok: true,
            why: {
              en: "Right: Autonomous is code only; drivers take over in the Driver-Controlled (TeleOp) period.",
              ru: "Верно: в Autonomous работает только программа, пилоты управляют в периоде Driver-Controlled (TeleOp).",
              kk: "Дұрыс: Autonomous кезеңінде тек бағдарлама жұмыс істейді, жүргізушілер Driver-Controlled (TeleOp) кезеңінде басқарады.",
            },
          },
          {
            text: {
              en: "Drivers control the robot at reduced speed",
              ru: "Пилоты управляют роботом на пониженной скорости",
              kk: "Жүргізушілер роботты төмендетілген жылдамдықпен басқарады",
            },
            why: {
              en: "No gamepad input is used in Autonomous; speed limits are not what defines it.",
              ru: "В Autonomous геймпады не используются; этот период определяет не ограничение скорости.",
              kk: "Autonomous кезеңінде геймпад қолданылмайды; бұл кезеңді жылдамдық шегі анықтамайды.",
            },
          },
          {
            text: {
              en: "Judges interview the team on the field",
              ru: "Судьи проводят собеседование с командой на поле",
              kk: "Қазылар алаңда командамен сұхбат өткізеді",
            },
            why: {
              en: "Judging interviews are scheduled separately from matches, not during a match period.",
              ru: "Собеседования с судьями проходят по отдельному расписанию, а не во время матча.",
              kk: "Қазылармен сұхбат матч кезінде емес, жеке кесте бойынша өтеді.",
            },
          },
        ],
      },
      {
        id: "l2-season-q2",
        prompt: {
          en: "How do alliances work in FTC qualification matches?",
          ru: "Как устроены альянсы в квалификационных матчах FTC?",
          kk: "FTC іріктеу матчтарында альянстар қалай құрылады?",
        },
        options: [
          {
            text: {
              en: "Two teams per alliance, and partners change from match to match",
              ru: "По две команды в альянсе, партнёры меняются от матча к матчу",
              kk: "Альянста екі команда, серіктестер матч сайын ауысады",
            },
            ok: true,
            why: {
              en: "Right: you play with different partners, which is why cooperation with teams you just met matters.",
              ru: "Верно: вы играете с разными партнёрами, поэтому так важно уметь работать с незнакомыми командами.",
              kk: "Дұрыс: сіз әртүрлі серіктестермен ойнайсыз, сондықтан жаңа танысқан командалармен жұмыс істей білу маңызды.",
            },
          },
          {
            text: {
              en: "Each team plays alone against one other team",
              ru: "Каждая команда играет одна против другой команды",
              kk: "Әр команда басқа бір командаға қарсы жалғыз ойнайды",
            },
            why: {
              en: "FTC matches are alliance against alliance, not one team against one team.",
              ru: "В FTC играет альянс против альянса, а не команда против команды.",
              kk: "FTC-де команда командаға қарсы емес, альянс альянсқа қарсы ойнайды.",
            },
          },
          {
            text: {
              en: "Your alliance partner is fixed for the whole season",
              ru: "Партнёр по альянсу закреплён на весь сезон",
              kk: "Альянстағы серіктес бүкіл маусымға бекітіледі",
            },
            why: {
              en: "Partners in qualification matches change; there is no season-long fixed partner.",
              ru: "В квалификационных матчах партнёры меняются, постоянного партнёра на сезон нет.",
              kk: "Іріктеу матчтарында серіктестер ауысады, маусымға бекітілген тұрақты серіктес жоқ.",
            },
          },
        ],
      },
      {
        id: "l2-season-q3",
        prompt: {
          en: "Where should you get the exact match period lengths for this season?",
          ru: "Где брать точную длительность периодов матча в этом сезоне?",
          kk: "Осы маусымдағы матч кезеңдерінің нақты ұзақтығын қайдан алу керек?",
        },
        options: [
          {
            text: {
              en: "The latest version of the season's Competition Manual",
              ru: "Из последней версии Competition Manual этого сезона",
              kk: "Осы маусымның Competition Manual-ының соңғы нұсқасынан",
            },
            ok: true,
            why: {
              en: "Right: the manual is the official source, and its updates can change details during the season.",
              ru: "Верно: регламент — официальный источник, и обновления могут менять детали в течение сезона.",
              kk: "Дұрыс: регламент — ресми дереккөз, ал оның жаңартулары маусым бойы мәліметтерді өзгертуі мүмкін.",
            },
          },
          {
            text: {
              en: "A match video from last season",
              ru: "Из видео матча прошлого сезона",
              kk: "Өткен маусымның матч бейнежазбасынан",
            },
            why: {
              en: "Last season used a different game and manual; its numbers may not apply now.",
              ru: "В прошлом сезоне были другие игра и регламент, их цифры могут не подходить.",
              kk: "Өткен маусымда ойын да, регламент те басқа болды, олардың сандары қазір сәйкес келмеуі мүмкін.",
            },
          },
          {
            text: {
              en: "This ropros lesson",
              ru: "Из этого урока ropros",
              kk: "Осы ropros сабағынан",
            },
            why: {
              en: "This lesson intentionally does not quote season numbers; it points you to the manual.",
              ru: "Этот урок намеренно не приводит цифры сезона, а отсылает к регламенту.",
              kk: "Бұл сабақ маусым сандарын әдейі келтірмейді, ол регламентке жібереді.",
            },
          },
        ],
      },
    ],
    docs: [
      { label: "FTC Competition Manual", href: MANUAL, official: true },
      { label: "FIRST Tech Challenge (firstinspires.org)", href: "https://www.firstinspires.org/", official: true },
      { label: "FTC Docs", href: "https://ftc-docs.firstinspires.org/", official: true },
    ],
  },

  // ---------------------------------------------------------------------------------------------------------------
  {
    id: "l2-join-or-start",
    level: 2,
    season: "2026-2027",
    title: {
      en: "Join a team or start one",
      ru: "Вступить в команду или создать свою",
      kk: "Командаға қосылу немесе өз командаңды құру",
    },
    summary: {
      en: "How to find and approach an existing FTC team, and what a new team needs before its first meeting.",
      ru: "Как найти существующую команду FTC и обратиться к ней, и что нужно новой команде до первой встречи.",
      kk: "Бар FTC командасын қалай табу және оған қалай жүгіну, жаңа командаға алғашқы кездесуге дейін не керек.",
    },
    minutes: 25,
    objectives: [
      {
        en: "Find FTC teams and events near you with official FIRST tools.",
        ru: "Находить команды и соревнования FTC рядом с вами через официальные инструменты FIRST.",
        kk: "FIRST-тің ресми құралдарымен жақын маңдағы FTC командалары мен жарыстарын табу.",
      },
      {
        en: "Write a short, useful message to a team you want to join.",
        ru: "Написать короткое и полезное сообщение команде, в которую вы хотите вступить.",
        kk: "Қосылғыңыз келетін командаға қысқа әрі пайдалы хат жазу.",
      },
      {
        en: "List what a new team needs: adult coaches, registration, a kit, funding and a place to build.",
        ru: "Перечислить, что нужно новой команде: взрослые тренеры, регистрация, набор деталей, финансирование и место для работы.",
        kk: "Жаңа командаға не керек екенін атау: ересек жаттықтырушылар, тіркелу, бөлшектер жиынтығы, қаржы және жұмыс орны.",
      },
    ],
    body: [
      {
        en: "To join an existing team, start with the official Team & Event Search on firstinspires.org, which lists FTC teams and events by location. Also ask at schools, robotics clubs and STEM centres near you; some teams are based at a school, others are community teams. Visiting an event is a good way to meet several teams at once; check with the organisers whether visitors are welcome.",
        ru: "Чтобы вступить в существующую команду, начните с официального поиска Team & Event Search на firstinspires.org: там можно найти команды и соревнования FTC по местоположению. Спросите также в школах, кружках робототехники и STEM-центрах рядом; одни команды работают при школе, другие — общественные. Посетить соревнование — хороший способ познакомиться сразу с несколькими командами; заранее уточните у организаторов, пускают ли зрителей.",
        kk: "Бар командаға қосылу үшін firstinspires.org сайтындағы ресми Team & Event Search іздеуінен бастаңыз: онда FTC командалары мен жарыстарын орналасқан жері бойынша табуға болады. Сондай-ақ жақын маңдағы мектептерден, робототехника үйірмелерінен және STEM орталықтарынан сұраңыз; кейбір командалар мектеп жанында, кейбірі қоғамдық негізде жұмыс істейді. Жарысқа бару — бірден бірнеше командамен танысудың жақсы жолы; көрермендерді кіргізетінін ұйымдастырушылардан алдын ала біліңіз.",
      },
      {
        en: "When you contact a team, be specific. Say who you are, what you can offer (programming, CAD, building, writing, design, video, finding sponsors) and when you are free, and show something you have built, such as a ropros build log. Many teams recruit before the season starts, so we suggest reaching out in late spring or summer rather than in the middle of the competition season.",
        ru: "Обращаясь к команде, будьте конкретны. Расскажите, кто вы, что можете предложить (программирование, CAD, сборка, тексты, дизайн, видео, поиск спонсоров) и когда свободны, и покажите что-то, что вы уже собрали, например журнал сборки на ropros. Многие команды набирают участников до начала сезона, поэтому мы советуем писать поздней весной или летом, а не в разгар соревнований.",
        kk: "Командаға жазғанда нақты болыңыз. Кім екеніңізді, не ұсына алатыныңызды (бағдарламалау, CAD, құрастыру, мәтін жазу, дизайн, бейне, демеушілер іздеу) және қашан бос екеніңізді айтып, өзіңіз жасаған нәрсені көрсетіңіз, мысалы ropros-тағы құрастыру журналын. Көп командалар маусым басталғанға дейін мүше қабылдайды, сондықтан жарыс қызған кезде емес, көктемнің соңында немесе жазда жазуды ұсынамыз.",
      },
      {
        en: "Starting a new team begins with adults: FIRST requires registered adult coaches who complete its youth protection screening, and the exact requirements are on firstinspires.org. The team is then registered with FIRST for the season. Registration fees and kit prices are published on firstinspires.org and by vendors, and they change by season, so do not plan a budget from an old price list.",
        ru: "Создание новой команды начинается со взрослых: FIRST требует зарегистрированных взрослых тренеров, прошедших проверку по программе защиты детей, а точные требования опубликованы на firstinspires.org. Затем команду регистрируют в FIRST на сезон. Регистрационные взносы и цены наборов публикуют firstinspires.org и поставщики, и они меняются от сезона к сезону, поэтому не планируйте бюджет по старому прайсу.",
        kk: "Жаңа команда құру ересектерден басталады: FIRST балаларды қорғау бағдарламасы бойынша тексеруден өткен тіркелген ересек жаттықтырушыларды талап етеді, ал нақты талаптар firstinspires.org сайтында жарияланған. Содан кейін команда маусымға FIRST-ке тіркеледі. Тіркеу жарнасы мен жиынтық бағаларын firstinspires.org пен жеткізушілер жариялайды және олар маусым сайын өзгереді, сондықтан бюджетті ескі баға тізімімен жоспарламаңыз.",
      },
      {
        en: "A new team also needs robot parts and a control system (Control Hub, a Driver Station device, gamepads, batteries), plus structural parts from FTC-oriented vendors such as REV Robotics or goBILDA. Check the robot rules in the manual before ordering. Funding usually comes from a mix of schools, local businesses, families and grants; FIRST and its partners list some grant opportunities on firstinspires.org.",
        ru: "Новой команде нужны также детали робота и система управления (Control Hub, устройство Driver Station, геймпады, аккумуляторы) и конструктивные детали от поставщиков, работающих с FTC, например REV Robotics или goBILDA. Перед заказом проверьте правила робота в регламенте. Деньги обычно складываются из нескольких источников: школа, местный бизнес, семьи, гранты; FIRST и партнёры публикуют некоторые грантовые возможности на firstinspires.org.",
        kk: "Жаңа командаға сондай-ақ робот бөлшектері мен басқару жүйесі (Control Hub, Driver Station құрылғысы, геймпадтар, аккумуляторлар) және FTC-мен жұмыс істейтін жеткізушілердің, мысалы REV Robotics немесе goBILDA-ның құрылымдық бөлшектері керек. Тапсырыс бермес бұрын регламенттегі робот ережелерін тексеріңіз. Қаржы әдетте бірнеше көзден жиналады: мектеп, жергілікті бизнес, отбасылар, гранттар; FIRST пен серіктестер кейбір грант мүмкіндіктерін firstinspires.org сайтында жариялайды.",
      },
      {
        en: "Finally, you need a place to build: a safe workbench, power, storage that locks, and ideally floor space for practice field tiles. As ropros advice, start with a small committed group and a fixed weekly schedule, and use simple ropros projects to train new members while you wait for parts. Remember that those Arduino or ESP32 builds are for learning, not for the competition robot.",
        ru: "И наконец, нужно место для работы: безопасный верстак, электропитание, запирающееся хранилище и, по возможности, место на полу для тренировочных плиток поля. Совет ropros: начните с небольшой надёжной группы и постоянного расписания встреч раз в неделю, а пока ждёте детали, обучайте новичков на простых проектах ropros. Помните, что сборки на Arduino или ESP32 — для учёбы, а не для соревновательного робота.",
        kk: "Соңында жұмыс орны керек: қауіпсіз верстак, электр қуаты, құлыпталатын қойма және мүмкіндігінше жаттығу алаңының плиталарына арналған еден. ropros кеңесі: шағын әрі сенімді топтан және аптасына бір рет тұрақты кестеден бастаңыз, ал бөлшектерді күтіп жүргенде жаңа мүшелерді ropros-тың қарапайым жобаларында үйретіңіз. Arduino немесе ESP32 құрастырулары жарыс роботы үшін емес, оқу үшін екенін ұмытпаңыз.",
      },
    ],
    mistakes: [
      {
        en: "Waiting for a team to find you instead of contacting teams with a clear offer.",
        ru: "Ждать, пока команда сама вас найдёт, вместо того чтобы написать с конкретным предложением.",
        kk: "Нақты ұсыныспен жазудың орнына команданың өзі табуын күту.",
      },
      {
        en: "Planning a budget from last year's fees or prices instead of the current ones on firstinspires.org and vendor sites.",
        ru: "Планировать бюджет по прошлогодним взносам и ценам, а не по текущим на firstinspires.org и сайтах поставщиков.",
        kk: "Бюджетті firstinspires.org пен жеткізушілер сайттарындағы қазіргі бағамен емес, былтырғы жарна мен бағамен жоспарлау.",
      },
      {
        en: "Ordering robot parts before reading the season's robot rules.",
        ru: "Заказывать детали до того, как прочитаны правила робота на сезон.",
        kk: "Маусымның робот ережелерін оқымай тұрып бөлшектерге тапсырыс беру.",
      },
    ],
    exercise: {
      en: "Choose one path. Join: use the Team & Event Search to find up to three FTC teams near you and draft a five-sentence message to one of them. Start: write a one-page plan listing the adult coaches, meeting place, weekly schedule, funding sources and first members, and mark every cost as 'check on firstinspires.org or the vendor site'.",
      ru: "Выберите один путь. Вступить: через Team & Event Search найдите до трёх команд FTC рядом и напишите черновик письма одной из них из пяти предложений. Создать: составьте план на одну страницу — взрослые тренеры, место встреч, расписание на неделю, источники финансирования, первые участники — и у каждой статьи расходов пометьте «проверить на firstinspires.org или сайте поставщика».",
      kk: "Бір жолды таңдаңыз. Қосылу: Team & Event Search арқылы жақын маңдағы үш FTC командасына дейін тауып, біреуіне бес сөйлемнен тұратын хаттың жобасын жазыңыз. Құру: бір беттік жоспар жасаңыз — ересек жаттықтырушылар, кездесу орны, апталық кесте, қаржы көздері, алғашқы мүшелер — және әр шығын бабына «firstinspires.org немесе жеткізуші сайтынан тексеру» деп белгі қойыңыз.",
    },
    expected: {
      en: "Either a short list of real teams with a ready-to-send message naming a concrete skill you offer, or a one-page start plan with no invented prices.",
      ru: "Либо короткий список реальных команд и готовое письмо с конкретным навыком, который вы предлагаете, либо план создания команды на одну страницу без выдуманных цен.",
      kk: "Не нақты командалардың қысқа тізімі мен ұсынатын нақты дағдыңыз көрсетілген жіберуге дайын хат, не ойдан шығарылған бағасы жоқ бір беттік команда құру жоспары.",
    },
    questions: [
      {
        id: "l2-join-or-start-q1",
        prompt: {
          en: "What is the best first place to look for FTC teams and events near you?",
          ru: "С чего лучше всего начать поиск команд и соревнований FTC рядом с вами?",
          kk: "Жақын маңдағы FTC командалары мен жарыстарын іздеуді неден бастаған дұрыс?",
        },
        options: [
          {
            text: {
              en: "The official Team & Event Search on firstinspires.org",
              ru: "С официального поиска Team & Event Search на firstinspires.org",
              kk: "firstinspires.org сайтындағы ресми Team & Event Search-тен",
            },
            ok: true,
            why: {
              en: "Right: it is FIRST's own listing, so it is current and covers registered teams and events.",
              ru: "Верно: это собственный список FIRST, он актуален и охватывает зарегистрированные команды и соревнования.",
              kk: "Дұрыс: бұл FIRST-тің өз тізімі, ол өзекті және тіркелген командалар мен жарыстарды қамтиды.",
            },
          },
          {
            text: {
              en: "Only social media hashtags",
              ru: "Только хэштеги в соцсетях",
              kk: "Тек әлеуметтік желілердегі хэштегтер",
            },
            why: {
              en: "Social media can help, but many teams post rarely or not at all; the official search is more complete.",
              ru: "Соцсети могут помочь, но многие команды публикуют редко или вовсе нет; официальный поиск полнее.",
              kk: "Әлеуметтік желілер көмектесуі мүмкін, бірақ көп командалар сирек жазады немесе мүлде жазбайды; ресми іздеу толығырақ.",
            },
          },
          {
            text: {
              en: "Nowhere: FIRST assigns students to teams automatically",
              ru: "Нигде: FIRST сам распределяет учеников по командам",
              kk: "Ешқайда: FIRST оқушыларды командаларға өзі бөледі",
            },
            why: {
              en: "FIRST does not assign students to teams; you contact a team or start one.",
              ru: "FIRST не распределяет учеников по командам: вы сами обращаетесь в команду или создаёте её.",
              kk: "FIRST оқушыларды командаларға бөлмейді: командаға өзіңіз жүгінесіз немесе оны құрасыз.",
            },
          },
        ],
      },
      {
        id: "l2-join-or-start-q2",
        prompt: {
          en: "Where do you find this season's FTC team registration fee?",
          ru: "Где узнать регистрационный взнос команды FTC в этом сезоне?",
          kk: "Осы маусымдағы FTC командасының тіркеу жарнасын қайдан білуге болады?",
        },
        options: [
          {
            text: {
              en: "On firstinspires.org, for the current season",
              ru: "На firstinspires.org, для текущего сезона",
              kk: "firstinspires.org сайтынан, ағымдағы маусым үшін",
            },
            ok: true,
            why: {
              en: "Right: FIRST publishes the fees and they can change from season to season.",
              ru: "Верно: взносы публикует FIRST, и они могут меняться от сезона к сезону.",
              kk: "Дұрыс: жарналарды FIRST жариялайды және олар маусым сайын өзгеруі мүмкін.",
            },
          },
          {
            text: {
              en: "It is the same every year, so last year's figure is fine",
              ru: "Он каждый год одинаковый, так что подойдёт прошлогодняя цифра",
              kk: "Ол жыл сайын бірдей, сондықтан былтырғы сан жарайды",
            },
            why: {
              en: "Fees can change by season; using an old figure can break your budget.",
              ru: "Взносы могут меняться по сезонам; старая цифра может сломать бюджет.",
              kk: "Жарналар маусым сайын өзгеруі мүмкін; ескі сан бюджетті бұзуы мүмкін.",
            },
          },
          {
            text: {
              en: "There is no fee for any team",
              ru: "Никаких взносов ни для одной команды нет",
              kk: "Ешбір команда үшін жарна жоқ",
            },
            why: {
              en: "Do not assume anything is free; check the official registration information for your season.",
              ru: "Не стоит считать, что всё бесплатно; проверьте официальную информацию о регистрации на ваш сезон.",
              kk: "Бәрі тегін деп ойламаңыз; маусымыңызға арналған ресми тіркеу ақпаратын тексеріңіз.",
            },
          },
        ],
      },
      {
        id: "l2-join-or-start-q3",
        prompt: {
          en: "Which message is most likely to get you onto a team?",
          ru: "Какое сообщение скорее всего поможет попасть в команду?",
          kk: "Қай хат командаға қосылуға көбірек көмектеседі?",
        },
        options: [
          {
            text: {
              en: "One that shows something you built and offers a specific skill",
              ru: "То, где вы показываете свою сборку и предлагаете конкретный навык",
              kk: "Өз құрастыруыңызды көрсетіп, нақты дағды ұсынатын хат",
            },
            ok: true,
            why: {
              en: "Right: teams need to see what you can contribute and that you will follow through.",
              ru: "Верно: команде важно видеть, чем вы можете помочь и что вы доводите дело до конца.",
              kk: "Дұрыс: командаға сіздің қандай үлес қоса алатыныңызды және істі аяғына дейін жеткізетініңізді көру маңызды.",
            },
          },
          {
            text: {
              en: "One that asks to be the main driver",
              ru: "То, где вы просите сразу сделать вас главным пилотом",
              kk: "Бірден басты жүргізуші болуды сұрайтын хат",
            },
            why: {
              en: "Drive team spots are earned through practice and team decisions; leading with a demand rarely works.",
              ru: "Место в драйв-команде заслуживают тренировками и решением команды; начинать с требований — плохая идея.",
              kk: "Жүргізуші командасындағы орынды жаттығу мен команда шешімі арқылы алады; талаптан бастау сирек нәтиже береді.",
            },
          },
          {
            text: {
              en: "No message: wait to be invited",
              ru: "Никакое: нужно ждать приглашения",
              kk: "Ешқандай: шақыруды күту керек",
            },
            why: {
              en: "Most teams do not know you exist until you contact them.",
              ru: "Большинство команд не знают о вас, пока вы им не напишете.",
              kk: "Көп командалар сіз жазбайынша сіз туралы білмейді.",
            },
          },
        ],
      },
    ],
    docs: [
      { label: "FIRST Team & Event Search", href: "https://www.firstinspires.org/team-event-search", official: true },
      { label: "Get started with FTC (firstinspires.org)", href: "https://www.firstinspires.org/programs/ftc/get-started", official: true },
      { label: "FIRST Kazakhstan (USTEM Foundation)", href: "https://firstrobotics.kz" },
      { label: "FTC Docs", href: "https://ftc-docs.firstinspires.org/", official: true },
      { label: "REV Robotics documentation", href: "https://docs.revrobotics.com/" },
      { label: "goBILDA", href: "https://www.gobilda.com/" },
    ],
  },

  // ---------------------------------------------------------------------------------------------------------------
  {
    id: "l2-roles",
    level: 2,
    title: {
      en: "Team roles and cross-training",
      ru: "Роли в команде и взаимозаменяемость",
      kk: "Командадағы рөлдер және өзара алмасу",
    },
    summary: {
      en: "The usual jobs on an FTC team, and why rotating people between them keeps the team alive.",
      ru: "Обычные роли в команде FTC и почему ротация между ними помогает команде выжить.",
      kk: "FTC командасындағы әдеттегі рөлдер және олардың арасында ауысу команданы неге сақтайды.",
    },
    minutes: 20,
    objectives: [
      {
        en: "Describe the common roles on an FTC team and how they depend on each other.",
        ru: "Описать обычные роли в команде FTC и то, как они зависят друг от друга.",
        kk: "FTC командасындағы әдеттегі рөлдерді және олардың бір-біріне тәуелділігін сипаттау.",
      },
      {
        en: "Know that the Competition Manual, not the team, defines who may be on the drive team.",
        ru: "Знать, что состав драйв-команды определяет Competition Manual, а не сама команда.",
        kk: "Жүргізуші командасының құрамын команда емес, Competition Manual анықтайтынын білу.",
      },
      {
        en: "Find single points of failure in your team's skills and plan cross-training.",
        ru: "Находить в навыках команды места, где всё держится на одном человеке, и планировать обучение.",
        kk: "Команда дағдыларындағы бір адамға ғана тәуелді тұстарды тауып, өзара оқытуды жоспарлау.",
      },
    ],
    body: [
      {
        en: "FIRST does not prescribe a fixed list of team roles; teams organise themselves. A common split is builders (mechanical), programmers, CAD designers, the drive team, outreach and business, and portfolio and documentation. Small teams combine roles, and almost everyone does some building and some writing.",
        ru: "FIRST не задаёт фиксированный список ролей: команды организуются сами. Обычно выделяют сборщиков (механика), программистов, CAD-конструкторов, драйв-команду, популяризацию и бизнес, а также портфолио и документацию. В маленьких командах роли совмещают, и почти все немного собирают и немного пишут.",
        kk: "FIRST рөлдердің тұрақты тізімін белгілемейді: командалар өздерін өздері ұйымдастырады. Әдетте құрастырушылар (механика), бағдарламашылар, CAD конструкторлары, жүргізуші командасы, танымалдандыру және бизнес, сондай-ақ портфолио мен құжаттама бөлінеді. Шағын командаларда рөлдер біріктіріледі және барлығы аздап құрастырып, аздап жазады.",
      },
      {
        en: "Builders turn ideas into drivetrains and mechanisms, and CAD designers model parts before anything is cut, so the team can check fit and clearances on screen. Programmers write TeleOp and Autonomous code and set up the hardware configuration. Builders and programmers must agree on device names and motor directions, or code that is correct on paper will drive the robot backwards.",
        ru: "Сборщики превращают идеи в шасси и механизмы, а CAD-конструкторы моделируют детали до того, как что-то распилено, чтобы команда проверила посадку и зазоры на экране. Программисты пишут код TeleOp и Autonomous и настраивают конфигурацию оборудования. Сборщики и программисты должны договориться об именах устройств и направлениях моторов, иначе правильный на бумаге код поведёт робота назад.",
        kk: "Құрастырушылар идеяларды шассиге және механизмдерге айналдырады, ал CAD конструкторлары ештеңе кесілмей тұрып бөлшектерді модельдейді, сонда команда үйлесімділік пен саңылауларды экранда тексере алады. Бағдарламашылар TeleOp және Autonomous кодын жазып, жабдық конфигурациясын баптайды. Құрастырушылар мен бағдарламашылар құрылғы атаулары мен мотор бағыттары туралы келісуі керек, әйтпесе қағаз жүзінде дұрыс код роботты кері жүргізеді.",
      },
      {
        en: "The drive team operates the robot in matches: drivers on the gamepads and a coach who watches the field and calls strategy. Who may be on the drive team, and what each person may do, is defined in the Competition Manual, so read it rather than guessing. Consistent drivers come from practice time, not just talent.",
        ru: "Драйв-команда управляет роботом в матчах: пилоты на геймпадах и тренер, который следит за полем и подсказывает стратегию. Кто может входить в драйв-команду и что каждому разрешено, определяет Competition Manual, так что читайте его, а не угадывайте. Стабильные пилоты получаются из тренировок, а не только из таланта.",
        kk: "Жүргізуші командасы матчтарда роботты басқарады: геймпадтағы жүргізушілер және алаңды бақылап, стратегия айтатын жаттықтырушы. Жүргізуші командасына кім кіре алатынын және әркімге не рұқсат етілгенін Competition Manual анықтайды, сондықтан болжамай, оны оқыңыз. Тұрақты жүргізушілер тек дарыннан емес, жаттығудан шығады.",
      },
      {
        en: "Outreach and business members plan events, recruit, talk to sponsors and track the budget. The portfolio team gathers the engineering decisions, tests and plans into the document judges read. We suggest that every member writes up their own work and one editor assembles it, so the portfolio describes what the team really did.",
        ru: "Участники, отвечающие за популяризацию и бизнес, планируют мероприятия, набирают людей, общаются со спонсорами и ведут бюджет. Команда портфолио собирает инженерные решения, испытания и планы в документ, который читают судьи. Мы советуем, чтобы каждый участник описывал свою работу, а один редактор собирал всё вместе: так портфолио отражает то, что команда действительно сделала.",
        kk: "Танымалдандыру мен бизнеске жауапты мүшелер іс-шаралар жоспарлайды, жаңа адамдар тартады, демеушілермен сөйлеседі және бюджетті жүргізеді. Портфолио тобы инженерлік шешімдерді, сынақтар мен жоспарларды қазылар оқитын құжатқа жинайды. Әр мүше өз жұмысын өзі сипаттап, бір редактор бәрін жинағанын ұсынамыз: сонда портфолио команданың шын мәнінде не істегенін көрсетеді.",
      },
      {
        en: "Rotating and cross-training matter because people get sick, change schools and graduate. If only one person understands the code or the drivetrain, the team stops when they are absent. Pair programming, rotating drivers in practice, written build notes and seniors teaching newer members keep the knowledge in the team, and preparing future leaders is one of the things the Sustain Award looks at.",
        ru: "Ротация и взаимное обучение важны, потому что люди болеют, переходят в другие школы и выпускаются. Если код или шасси понимает только один человек, без него команда встаёт. Парное программирование, смена пилотов на тренировках, записи о сборке и обучение новичков старшими сохраняют знания внутри команды, а подготовка будущих лидеров — одно из того, на что смотрит награда Sustain.",
        kk: "Ауысу мен өзара оқыту маңызды, өйткені адамдар ауырады, басқа мектепке ауысады және бітіріп кетеді. Егер кодты не шассиді бір ғана адам түсінсе, ол болмағанда команда тоқтап қалады. Жұптасып бағдарламалау, жаттығуда жүргізушілерді ауыстыру, құрастыру жазбалары және жоғары сыныптағылардың жаңа мүшелерді оқытуы білімді командада сақтайды, ал болашақ көшбасшыларды дайындау Sustain марапатында қаралатын нәрселердің бірі.",
      },
    ],
    mistakes: [
      {
        en: "Letting one person own all the code, with nothing written down.",
        ru: "Позволить одному человеку владеть всем кодом, ничего не записывая.",
        kk: "Бүкіл кодты бір адамға тапсырып, ештеңе жазбау.",
      },
      {
        en: "Fixing roles for the whole season with no training for anyone else.",
        ru: "Закрепить роли на весь сезон и никого больше не обучать.",
        kk: "Рөлдерді бүкіл маусымға бекітіп, басқа ешкімді үйретпеу.",
      },
      {
        en: "Leaving the portfolio to one person in the last week before an event.",
        ru: "Оставить портфолио одному человеку на последнюю неделю перед соревнованием.",
        kk: "Портфолионы жарыс алдындағы соңғы аптада бір адамға қалдыру.",
      },
    ],
    exercise: {
      en: "Make a team skills matrix: one row per member (first names only), one column per role (building, programming, CAD, driving, outreach, portfolio). Mark each cell 0 = cannot yet, 1 = can help, 2 = can lead. Circle every column with only one 2 and write a pairing plan for it.",
      ru: "Составьте матрицу навыков команды: строка на каждого участника (только имена), столбец на каждую роль (сборка, программирование, CAD, управление, популяризация, портфолио). В каждой ячейке поставьте 0 — пока не умеет, 1 — может помочь, 2 — может вести. Обведите каждый столбец, где только одна двойка, и напишите для него план работы в парах.",
      kk: "Команданың дағдылар матрицасын жасаңыз: әр мүшеге бір жол (тек есімдері), әр рөлге бір баған (құрастыру, бағдарламалау, CAD, басқару, танымалдандыру, портфолио). Әр ұяшыққа 0 — әлі білмейді, 1 — көмектесе алады, 2 — жетекшілік ете алады деп қойыңыз. Тек бір ғана 2 бар әр бағанды белгілеп, оған жұптасып жұмыс істеу жоспарын жазыңыз.",
    },
    expected: {
      en: "A matrix that shows where the team depends on one person, and a concrete plan (who teaches whom, when) for each of those roles.",
      ru: "Матрица, которая показывает, где команда зависит от одного человека, и конкретный план (кто кого учит и когда) для каждой такой роли.",
      kk: "Команданың қай жерде бір адамға тәуелді екенін көрсететін матрица және әр осындай рөл үшін нақты жоспар (кім кімді қашан үйретеді).",
    },
    questions: [
      {
        id: "l2-roles-q1",
        prompt: {
          en: "Why should a team cross-train members across roles?",
          ru: "Зачем команде обучать участников нескольким ролям?",
          kk: "Неліктен команда мүшелерді бірнеше рөлге үйретуі керек?",
        },
        options: [
          {
            text: {
              en: "So the team keeps working when someone is absent or graduates",
              ru: "Чтобы команда продолжала работать, когда кто-то отсутствует или выпускается",
              kk: "Біреу болмағанда немесе бітіріп кеткенде команда жұмысын жалғастыруы үшін",
            },
            ok: true,
            why: {
              en: "Right: knowledge held by one person is a single point of failure.",
              ru: "Верно: знания, которые есть только у одного человека, — слабое место команды.",
              kk: "Дұрыс: тек бір адамда ғана бар білім — команданың әлсіз тұсы.",
            },
          },
          {
            text: {
              en: "Because the rules require every member to drive in a match",
              ru: "Потому что правила требуют, чтобы каждый участник управлял роботом в матче",
              kk: "Өйткені ережелер әр мүшенің матчта роботты басқаруын талап етеді",
            },
            why: {
              en: "No such rule exists; the manual defines the drive team, it does not require everyone to drive.",
              ru: "Такого правила нет: регламент определяет драйв-команду, но не требует, чтобы управляли все.",
              kk: "Ондай ереже жоқ: регламент жүргізуші командасын анықтайды, бірақ бәрінің басқаруын талап етпейді.",
            },
          },
          {
            text: {
              en: "Because it makes meetings shorter",
              ru: "Потому что так встречи становятся короче",
              kk: "Өйткені кездесулер қысқарады",
            },
            why: {
              en: "Training usually takes extra time at first; the payoff is resilience, not shorter meetings.",
              ru: "Обучение сначала обычно занимает больше времени; выигрыш — в устойчивости команды, а не в коротких встречах.",
              kk: "Оқыту басында әдетте көбірек уақыт алады; пайдасы — қысқа кездесуде емес, команданың тұрақтылығында.",
            },
          },
        ],
      },
      {
        id: "l2-roles-q2",
        prompt: {
          en: "Who should write the engineering portfolio?",
          ru: "Кто должен писать инженерное портфолио?",
          kk: "Инженерлік портфолионы кім жазуы керек?",
        },
        options: [
          {
            text: {
              en: "Members write up their own work, and an editor assembles it",
              ru: "Участники описывают свою работу, а редактор собирает всё вместе",
              kk: "Мүшелер өз жұмысын сипаттайды, ал редактор бәрін жинайды",
            },
            ok: true,
            why: {
              en: "Right: the people who did the work describe it best, and the result reflects the whole team.",
              ru: "Верно: лучше всех работу описывают те, кто её делал, и результат отражает всю команду.",
              kk: "Дұрыс: жұмысты оны істегендер жақсы сипаттайды, ал нәтиже бүкіл команданы көрсетеді.",
            },
          },
          {
            text: {
              en: "Only the programmers",
              ru: "Только программисты",
              kk: "Тек бағдарламашылар",
            },
            why: {
              en: "The portfolio covers design, testing, outreach and planning too, not just code.",
              ru: "Портфолио охватывает также конструкцию, испытания, популяризацию и планирование, а не только код.",
              kk: "Портфолио тек кодты емес, конструкцияны, сынақтарды, танымалдандыру мен жоспарлауды да қамтиды.",
            },
          },
          {
            text: {
              en: "A mentor, because adults write better",
              ru: "Наставник, потому что взрослые пишут лучше",
              kk: "Тәлімгер, өйткені ересектер жақсырақ жазады",
            },
            why: {
              en: "The portfolio should be the students' account of their own work; an adult-written one misrepresents the team.",
              ru: "Портфолио — это рассказ учеников о своей работе; написанное взрослым искажает картину команды.",
              kk: "Портфолио — оқушылардың өз жұмысы туралы баяндамасы; ересек жазған портфолио команданы дұрыс көрсетпейді.",
            },
          },
        ],
      },
      {
        id: "l2-roles-q3",
        prompt: {
          en: "What defines who may be on the drive team and what they may do?",
          ru: "Что определяет, кто может входить в драйв-команду и что им разрешено?",
          kk: "Жүргізуші командасына кім кіре алатынын және оларға не рұқсат етілгенін не анықтайды?",
        },
        options: [
          {
            text: {
              en: "The season's Competition Manual",
              ru: "Competition Manual текущего сезона",
              kk: "Ағымдағы маусымның Competition Manual-ы",
            },
            ok: true,
            why: {
              en: "Right: drive team rules are part of the official game rules.",
              ru: "Верно: правила драйв-команды — часть официальных правил игры.",
              kk: "Дұрыс: жүргізуші командасының ережелері — ойынның ресми ережелерінің бөлігі.",
            },
          },
          {
            text: {
              en: "The team decides any size and roles it likes",
              ru: "Команда сама решает, сколько людей и какие роли",
              kk: "Команда адам саны мен рөлдерді өзі шешеді",
            },
            why: {
              en: "The team chooses who fills the spots, but the manual sets the spots and their limits.",
              ru: "Команда выбирает, кто займёт места, но сами места и ограничения задаёт регламент.",
              kk: "Орындарға кімді қоятынын команда таңдайды, бірақ орындар мен шектеулерді регламент белгілейді.",
            },
          },
          {
            text: {
              en: "The event volunteers choose on the day",
              ru: "Волонтёры соревнования выбирают в тот же день",
              kk: "Жарыс еріктілері сол күні таңдайды",
            },
            why: {
              en: "Volunteers enforce the rules; they do not pick your drive team.",
              ru: "Волонтёры следят за соблюдением правил, но не выбирают вашу драйв-команду.",
              kk: "Еріктілер ережелердің сақталуын қадағалайды, бірақ жүргізуші командаңызды таңдамайды.",
            },
          },
        ],
      },
    ],
    docs: [
      { label: "FTC Competition Manual", href: MANUAL, official: true },
      { label: "FTC Docs", href: "https://ftc-docs.firstinspires.org/", official: true },
      { label: "FIRST (firstinspires.org)", href: "https://www.firstinspires.org/", official: true },
    ],
  },

  // ---------------------------------------------------------------------------------------------------------------
  {
    id: "l2-core-values",
    level: 2,
    title: {
      en: "Core Values, Gracious Professionalism, Coopertition",
      ru: "Ценности FIRST, Gracious Professionalism, Coopertition",
      kk: "FIRST құндылықтары, Gracious Professionalism, Coopertition",
    },
    summary: {
      en: "The six FIRST Core Values and the two ideas behind how FTC teams behave at events, with concrete examples.",
      ru: "Шесть ценностей FIRST и две идеи о том, как команды FTC ведут себя на соревнованиях, с конкретными примерами.",
      kk: "FIRST-тің алты құндылығы және FTC командаларының жарыстағы мінез-құлқының негізіндегі екі идея, нақты мысалдармен.",
    },
    minutes: 15,
    objectives: [
      {
        en: "Name the six FIRST Core Values and give an example of each.",
        ru: "Назвать шесть ценностей FIRST и привести пример каждой.",
        kk: "FIRST-тің алты құндылығын атап, әрқайсысына мысал келтіру.",
      },
      {
        en: "Explain Gracious Professionalism and Coopertition in your own words.",
        ru: "Своими словами объяснить Gracious Professionalism и Coopertition.",
        kk: "Gracious Professionalism және Coopertition ұғымдарын өз сөзіңізбен түсіндіру.",
      },
      {
        en: "Recognise these values in real situations at an event.",
        ru: "Узнавать эти ценности в реальных ситуациях на соревновании.",
        kk: "Бұл құндылықтарды жарыстағы нақты жағдайларда тану.",
      },
    ],
    body: [
      {
        en: "FIRST describes six Core Values. Discovery: exploring new skills and ideas. Innovation: using creativity and persistence to solve problems. Impact: applying what you learn to improve the world around you. Inclusion: respecting each other and embracing differences. Teamwork: being stronger when working together. Fun: enjoying and celebrating what you do.",
        ru: "FIRST формулирует шесть ценностей (Core Values). Discovery (открытие): изучать новые навыки и идеи. Innovation (инновации): решать задачи с выдумкой и упорством. Impact (влияние): применять знания, чтобы менять мир вокруг к лучшему. Inclusion (инклюзивность): уважать друг друга и ценить различия. Teamwork (командная работа): вместе мы сильнее. Fun (радость): получать удовольствие от того, что делаешь, и отмечать успехи.",
        kk: "FIRST алты құндылықты (Core Values) белгілейді. Discovery (ашу): жаңа дағдылар мен идеяларды зерттеу. Innovation (жаңашылдық): мәселелерді шығармашылықпен және табандылықпен шешу. Impact (ықпал): үйренгеніңді айналаңдағы әлемді жақсартуға қолдану. Inclusion (инклюзивтілік): бір-біріңді құрметтеп, айырмашылықтарды бағалау. Teamwork (командалық жұмыс): бірге болғанда күштіміз. Fun (қуаныш): істегеніңнен ләззат алып, жетістіктерді атап өту.",
      },
      {
        en: "Gracious Professionalism is a term introduced by Dr. Woodie Flowers. It means competing hard while treating everyone with respect and kindness: you want to win, you want to do high-quality work, and you value other people as much as the result. It is not about being polite in a quiet way; it is about how you act when things go wrong.",
        ru: "Термин Gracious Professionalism ввёл доктор Вуди Флауэрс. Он означает: соревноваться всерьёз и при этом относиться ко всем с уважением и доброжелательностью. Вы хотите победить и сделать качественную работу, но люди для вас важны не меньше результата. Речь не о тихой вежливости, а о том, как вы ведёте себя, когда что-то идёт не так.",
        kk: "Gracious Professionalism терминін доктор Вуди Флауэрс енгізген. Оның мәні: шын бәсекелесе отырып, барлығына құрметпен және мейіріммен қарау. Сіз жеңгіңіз келеді, сапалы жұмыс жасағыңыз келеді, бірақ адамдар сіз үшін нәтижеден кем маңызды емес. Бұл үнсіз сыпайылық туралы емес, бір нәрсе дұрыс болмағанда өзіңізді қалай ұстайтыныңыз туралы.",
      },
      {
        en: "Coopertition combines cooperation and competition: showing kindness and respect even to teams you are competing against, and helping them when you can. In FTC this is practical, because a team you play against in one match may be your alliance partner in the next.",
        ru: "Coopertition объединяет сотрудничество (cooperation) и соперничество (competition): проявлять доброжелательность и уважение даже к соперникам и помогать им, когда можете. В FTC это вполне практично: команда, против которой вы играете в одном матче, может стать вашим партнёром по альянсу в следующем.",
        kk: "Coopertition ынтымақтастық (cooperation) пен бәсекені (competition) біріктіреді: қарсыластарға да мейірім мен құрмет көрсетіп, қолдан келгенше көмектесу. FTC-де бұл өте практикалық: бір матчта қарсы ойнаған команда келесі матчта альянстағы серіктесіңіз болуы мүмкін.",
      },
      {
        en: "At an event, these values look like specific actions: lending a spare servo or charged battery to a team whose robot broke, helping a team whose Driver Station will not connect, planning strategy with an alliance partner without blaming them after a bad match, and cheering for other teams. Inside your own team, it means making sure quieter members speak in the judging interview and that new members get real tasks.",
        ru: "На соревновании эти ценности выглядят как конкретные действия: одолжить запасной сервопривод или заряженный аккумулятор команде, у которой сломался робот; помочь команде, у которой не подключается Driver Station; обсуждать стратегию с партнёром по альянсу и не обвинять его после неудачного матча; болеть за другие команды. Внутри своей команды это значит, что на собеседовании с судьями говорят и более тихие участники, а новички получают настоящие задачи.",
        kk: "Жарыста бұл құндылықтар нақты әрекеттер болып көрінеді: роботы сынған командаға қосалқы сервожетек немесе зарядталған аккумулятор беру; Driver Station-ы қосылмай жатқан командаға көмектесу; альянстағы серіктеспен стратегия талқылап, сәтсіз матчтан кейін оны кінәламау; басқа командаларға жанкүйер болу. Өз командаңыздың ішінде бұл қазылармен сұхбатта үнсізірек мүшелердің де сөйлеуін және жаңа мүшелердің нақты тапсырма алуын білдіреді.",
      },
      {
        en: "These values are not just slogans: the Competition Manual ties them to judging, and the Inspire Award, for example, looks for a team that is positive and inclusive with every member contributing. As ropros advice, show the values through what you actually do and can describe, rather than repeating the words.",
        ru: "Эти ценности — не просто лозунги: Competition Manual связывает их с судейством, и, например, для награды Inspire ищут команду, которая позитивна, открыта и в которой вклад вносит каждый участник. Совет ropros: показывайте ценности через то, что вы реально делаете и можете рассказать, а не повторяйте слова.",
        kk: "Бұл құндылықтар жай ұран емес: Competition Manual оларды бағалаумен байланыстырады, мысалы, Inspire марапаты үшін жағымды, инклюзивті және әр мүшесі үлес қосатын команда ізделеді. ropros кеңесі: құндылықтарды сөзбен қайталамай, шын істейтін және айтып бере алатын істеріңіз арқылы көрсетіңіз.",
      },
    ],
    mistakes: [
      {
        en: "Thinking Gracious Professionalism means not trying to win.",
        ru: "Думать, что Gracious Professionalism означает не стараться победить.",
        kk: "Gracious Professionalism жеңуге тырыспау дегенді білдіреді деп ойлау.",
      },
      {
        en: "Helping only your current alliance partner and ignoring other teams.",
        ru: "Помогать только текущему партнёру по альянсу и не замечать остальные команды.",
        kk: "Тек қазіргі альянстағы серіктеске көмектесіп, басқа командаларды елемеу.",
      },
      {
        en: "Reciting the Core Values to judges without a single real example.",
        ru: "Перечислять ценности судьям без единого реального примера.",
        kk: "Қазыларға құндылықтарды бір де бір нақты мысалсыз тізіп айту.",
      },
    ],
    exercise: {
      en: "Write down three real situations from your practice sessions, a club or an event. For each, name the Core Value (or Gracious Professionalism or Coopertition) it shows, what you or your team did, and what you would do differently next time. Then plan one Coopertition action for your next event, such as a labelled box of spare parts you are willing to lend.",
      ru: "Опишите три реальные ситуации с тренировок, кружка или соревнования. Для каждой назовите ценность (или Gracious Professionalism, или Coopertition), что сделали вы или ваша команда и что вы сделали бы иначе в следующий раз. Затем запланируйте одно действие в духе Coopertition на следующее соревнование, например подписанную коробку запасных деталей, которые вы готовы одолжить.",
      kk: "Жаттығудан, үйірмеден немесе жарыстан үш нақты жағдайды жазыңыз. Әрқайсысы үшін қай құндылықты (немесе Gracious Professionalism, не Coopertition) көрсететінін, сіз немесе командаңыз не істегеніңізді және келесі жолы не басқаша істейтініңізді жазыңыз. Содан кейін келесі жарысқа Coopertition рухындағы бір әрекетті жоспарлаңыз, мысалы, қарызға беруге дайын қосалқы бөлшектер салынған белгіленген қорап.",
    },
    expected: {
      en: "Three short, specific stories (no full names) each linked to a value, plus one planned action you can actually carry out.",
      ru: "Три короткие конкретные истории (без полных имён), каждая связана с ценностью, и одно запланированное действие, которое вы реально можете выполнить.",
      kk: "Әрқайсысы бір құндылықпен байланысқан үш қысқа нақты оқиға (толық есімдерсіз) және шын орындай алатын бір жоспарланған әрекет.",
    },
    questions: [
      {
        id: "l2-core-values-q1",
        prompt: {
          en: "Which of these is one of the FIRST Core Values?",
          ru: "Что из этого входит в ценности FIRST?",
          kk: "Мыналардың қайсысы FIRST құндылықтарына жатады?",
        },
        options: [
          {
            text: { en: "Inclusion", ru: "Inclusion (инклюзивность)", kk: "Inclusion (инклюзивтілік)" },
            ok: true,
            why: {
              en: "Right: the six are Discovery, Innovation, Impact, Inclusion, Teamwork and Fun.",
              ru: "Верно: шесть ценностей — Discovery, Innovation, Impact, Inclusion, Teamwork и Fun.",
              kk: "Дұрыс: алты құндылық — Discovery, Innovation, Impact, Inclusion, Teamwork және Fun.",
            },
          },
          {
            text: { en: "Winning", ru: "Победа", kk: "Жеңіс" },
            why: {
              en: "Teams compete hard, but winning is not one of the Core Values.",
              ru: "Команды соревнуются всерьёз, но победа не входит в ценности FIRST.",
              kk: "Командалар шын бәсекелеседі, бірақ жеңіс FIRST құндылықтарына жатпайды.",
            },
          },
          {
            text: { en: "Secrecy", ru: "Секретность", kk: "Құпиялылық" },
            why: {
              en: "FIRST encourages sharing knowledge; secrecy runs against Coopertition.",
              ru: "FIRST поощряет обмен знаниями; секретность противоречит Coopertition.",
              kk: "FIRST біліммен бөлісуді қолдайды; құпиялылық Coopertition-ға қайшы.",
            },
          },
        ],
      },
      {
        id: "l2-core-values-q2",
        prompt: {
          en: "Which action is the clearest example of Coopertition?",
          ru: "Какое действие — самый явный пример Coopertition?",
          kk: "Қай әрекет Coopertition-ның ең айқын мысалы?",
        },
        options: [
          {
            text: {
              en: "Helping an opposing team fix their wiring before your match against them",
              ru: "Помочь команде-сопернику починить проводку перед вашим матчем против неё",
              kk: "Қарсылас командаға онымен ойнайтын матчыңыз алдында сымдарын жөндеуге көмектесу",
            },
            ok: true,
            why: {
              en: "Right: kindness and help even toward a team you are about to compete against is the core of Coopertition.",
              ru: "Верно: доброжелательность и помощь даже той команде, с которой вы вот-вот сыграете, — суть Coopertition.",
              kk: "Дұрыс: жаңа ғана қарсы ойнайтын командаға да мейірім мен көмек көрсету — Coopertition-ның мәні.",
            },
          },
          {
            text: {
              en: "Helping only your alliance partner, because it helps you score",
              ru: "Помогать только партнёру по альянсу, потому что это приносит вам очки",
              kk: "Тек альянстағы серіктеске көмектесу, өйткені бұл сізге ұпай әкеледі",
            },
            why: {
              en: "That is useful teamwork, but helping only when it benefits you misses the point of Coopertition.",
              ru: "Это полезная командная работа, но помощь только ради своей выгоды — не Coopertition.",
              kk: "Бұл пайдалы командалық жұмыс, бірақ тек өз пайдаң үшін көмектесу — Coopertition емес.",
            },
          },
          {
            text: {
              en: "Refusing to lend parts to stay ahead in the rankings",
              ru: "Отказаться одолжить детали, чтобы остаться выше в рейтинге",
              kk: "Рейтингте жоғары қалу үшін бөлшектерді беруден бас тарту",
            },
            why: {
              en: "This is the opposite: it puts ranking above respect for other teams.",
              ru: "Это противоположность: рейтинг ставится выше уважения к другим командам.",
              kk: "Бұл керісінше: рейтинг басқа командаларға деген құрметтен жоғары қойылады.",
            },
          },
        ],
      },
      {
        id: "l2-core-values-q3",
        prompt: {
          en: "What does Gracious Professionalism mean?",
          ru: "Что означает Gracious Professionalism?",
          kk: "Gracious Professionalism нені білдіреді?",
        },
        options: [
          {
            text: {
              en: "Competing hard while treating everyone with respect and kindness",
              ru: "Соревноваться всерьёз, относясь ко всем с уважением и доброжелательностью",
              kk: "Барлығына құрметпен және мейіріммен қарай отырып, шын бәсекелесу",
            },
            ok: true,
            why: {
              en: "Right: high-quality work and fierce competition go together with respect for others.",
              ru: "Верно: качественная работа и упорная борьба сочетаются с уважением к другим.",
              kk: "Дұрыс: сапалы жұмыс пен табанды күрес басқаларға құрметпен қатар жүреді.",
            },
          },
          {
            text: {
              en: "Letting other teams win so nobody feels bad",
              ru: "Поддаваться другим командам, чтобы никто не расстраивался",
              kk: "Ешкім ренжімеуі үшін басқа командаларға жол беру",
            },
            why: {
              en: "Gracious Professionalism does not mean holding back; you still compete fully.",
              ru: "Gracious Professionalism не означает поддаваться: вы всё равно боретесь в полную силу.",
              kk: "Gracious Professionalism жол беруді білдірмейді: сіз бәрібір толық күшпен бәсекелесесіз.",
            },
          },
          {
            text: {
              en: "Dressing formally and speaking only to judges",
              ru: "Одеваться официально и разговаривать только с судьями",
              kk: "Ресми киіну және тек қазылармен сөйлесу",
            },
            why: {
              en: "It is about how you treat people, not about clothes or formality.",
              ru: "Речь о том, как вы относитесь к людям, а не об одежде или формальностях.",
              kk: "Бұл киім немесе ресмилік туралы емес, адамдарға қалай қарайтыныңыз туралы.",
            },
          },
        ],
      },
    ],
    docs: [
      { label: "FIRST Core Values (firstinspires.org)", href: "https://www.firstinspires.org/about", official: true },
      { label: "FTC Competition Manual", href: MANUAL, official: true },
    ],
  },

  // ---------------------------------------------------------------------------------------------------------------
  {
    id: "l2-awards",
    level: 2,
    season: "2026-2027",
    title: {
      en: "FTC awards and how judging works",
      ru: "Награды FTC и как устроено судейство",
      kk: "FTC марапаттары және бағалау қалай жүреді",
    },
    summary: {
      en: "The judged award categories, what judges may and may not consider, the portfolio rules and the required criteria for Inspire, Think, Connect, Reach and Sustain.",
      ru: "Категории наград, что судьи учитывают и что нет, правила портфолио и обязательные критерии для Inspire, Think, Connect, Reach и Sustain.",
      kk: "Марапат санаттары, қазылар нені ескереді және нені ескермейді, портфолио ережелері және Inspire, Think, Connect, Reach, Sustain марапаттарының міндетті критерийлері.",
    },
    minutes: 30,
    objectives: [
      {
        en: "Name the judged award categories and the awards in each, per the 2026-2027 Competition Manual.",
        ru: "Назвать категории наград и награды в каждой по Competition Manual 2026-2027.",
        kk: "2026-2027 Competition Manual бойынша марапат санаттарын және әр санаттағы марапаттарды атау.",
      },
      {
        en: "Explain what judges use (interviews and the portfolio) and what they may not consider.",
        ru: "Объяснить, на что опираются судьи (собеседования и портфолио) и что им учитывать нельзя.",
        kk: "Қазылар неге сүйенетінін (сұхбат пен портфолио) және нені ескеруге болмайтынын түсіндіру.",
      },
      {
        en: "Check a portfolio against rule A201.",
        ru: "Проверить портфолио на соответствие правилу A201.",
        kk: "Портфолионың A201 ережесіне сәйкестігін тексеру.",
      },
      {
        en: "State the required criteria for Inspire, Think, Connect, Reach and Sustain without adding to them.",
        ru: "Назвать обязательные критерии Inspire, Think, Connect, Reach и Sustain, ничего к ним не добавляя.",
        kk: "Inspire, Think, Connect, Reach және Sustain марапаттарының міндетті критерийлерін ештеңе қоспай атау.",
      },
    ],
    body: [
      {
        en: "According to Section 6 of the 2026-2027 Competition Manual (version TU14), judged awards fall into categories: Machine, Creativity & Innovation (the Innovate, Control and Design awards), Team Attributes (Connect, Reach and Sustain) and Documentation (Think). The Inspire Award is the top all-around award, and the Judges' Choice Award is optional. These details are season-specific, so check the latest version of the manual.",
        ru: "Согласно разделу 6 Competition Manual 2026-2027 (версия TU14), судейские награды делятся на категории: Machine, Creativity & Innovation (награды Innovate, Control и Design), Team Attributes (Connect, Reach и Sustain) и Documentation (Think). Inspire — главная награда за всестороннее выступление, а Judges' Choice вручается по усмотрению судей и не обязательна. Эти сведения относятся к конкретному сезону, поэтому проверяйте последнюю версию регламента.",
        kk: "2026-2027 Competition Manual-дың 6-бөліміне (TU14 нұсқасы) сәйкес, қазылар беретін марапаттар санаттарға бөлінеді: Machine, Creativity & Innovation (Innovate, Control және Design марапаттары), Team Attributes (Connect, Reach және Sustain) және Documentation (Think). Inspire — жан-жақты өнер үшін берілетін басты марапат, ал Judges' Choice міндетті емес. Бұл мәліметтер нақты маусымға қатысты, сондықтан регламенттің соңғы нұсқасын тексеріңіз.",
      },
      {
        en: "Judges decide using the team's interview(s) and its portfolio. They may not consider external sources such as websites and social media, past performance, or match ranking, and for this season judging covers work since January 1, 2026. That means a website, including ropros, is not something judges look at: what counts is what the team documents in its portfolio and explains in the interview. No tool or website qualifies a team for an award.",
        ru: "Судьи принимают решение по собеседованию (собеседованиям) с командой и её портфолио. Им нельзя учитывать внешние источники, такие как сайты и соцсети, прошлые результаты или место в рейтинге матчей; в этом сезоне судейство охватывает работу с 1 января 2026 года. Значит, сайт, включая ropros, судьи не рассматривают: значение имеет то, что команда описала в портфолио и объяснила на собеседовании. Никакой инструмент или сайт не делает команду претендентом на награду.",
        kk: "Қазылар команданың сұхбаты (сұхбаттары) мен портфолиосы бойынша шешім қабылдайды. Оларға сайттар мен әлеуметтік желілер сияқты сыртқы дереккөздерді, бұрынғы нәтижелерді немесе матч рейтингін ескеруге болмайды; осы маусымда бағалау 2026 жылғы 1 қаңтардан бергі жұмысты қамтиды. Демек, қазылар сайтты, оның ішінде ropros-ты қарамайды: команданың портфолиода жазғаны мен сұхбатта түсіндіргені ғана маңызды. Ешбір құрал немесе сайт команданы марапатқа үміткер етпейді.",
      },
      {
        en: "Rule A201 sets the portfolio format: one cover page with the team number plus no more than 15 pages of content, on US Letter or A4, under 15 MB if digital. It may only show progress since January 1, 2026, and should keep personal information to a minimum (first names and last initials only). Judges will not click links or watch videos, so everything important must be on the page. AI and research aids are allowed if you include a credit note.",
        ru: "Правило A201 задаёт формат портфолио: одна титульная страница с номером команды и не более 15 страниц содержания, формат US Letter или A4, в электронном виде — меньше 15 МБ. В нём можно показывать только прогресс с 1 января 2026 года, а личных данных должно быть минимум (только имена и первая буква фамилии). Судьи не переходят по ссылкам и не смотрят видео, поэтому всё важное должно быть на странице. Инструменты ИИ и исследовательские материалы разрешены, если указать это в примечании.",
        kk: "A201 ережесі портфолио форматын белгілейді: команда нөмірі бар бір мұқаба беті және 15 беттен аспайтын мазмұн, US Letter немесе A4 форматы, электронды түрде 15 МБ-тан аз. Онда тек 2026 жылғы 1 қаңтардан бергі прогресті көрсетуге болады, ал жеке деректер барынша аз болуы керек (тек есім және тегінің бірінші әрпі). Қазылар сілтемелерді ашпайды және бейне көрмейді, сондықтан маңыздының бәрі бетте болуы тиіс. ЖИ құралдары мен зерттеу материалдарын пайдалануға рұқсат, егер бұл туралы ескертпе жазылса.",
      },
      {
        en: "Inspire requires a portfolio, being a strong contender in each category (Machine, Creativity & Innovation; Team Attributes; Think), being positive and inclusive with every member contributing, and sharing the team's experience with judges. Think requires a portfolio showing at least one of: evidence of the engineering process, lessons learned in robot design, a comparison of design choices, or math used to make decisions.",
        ru: "Для Inspire требуется портфолио, сильные позиции в каждой категории (Machine, Creativity & Innovation; Team Attributes; Think), позитивная и открытая команда, в которой каждый вносит вклад, и готовность делиться опытом с судьями. Для Think требуется портфолио, в котором есть хотя бы одно из: свидетельства инженерного процесса, выводы из проектирования робота, сравнение вариантов конструкции или расчёты, на основе которых принимались решения.",
        kk: "Inspire үшін портфолио, әр санатта (Machine, Creativity & Innovation; Team Attributes; Think) мықты үміткер болу, әр мүшесі үлес қосатын жағымды әрі инклюзивті команда болу және тәжірибесімен қазылармен бөлісу қажет. Think үшін мыналардың кемінде біреуі бар портфолио қажет: инженерлік процестің дәлелі, робот жобалаудан алынған сабақтар, конструкция нұсқаларын салыстыру немесе шешім қабылдауға қолданылған есептеулер.",
      },
      {
        en: "Connect requires explaining the team's plan for developing members' skills (learning goals and the steps to reach them); relationships with STEM professionals and collaboration through mentoring or technical guidance are encouraged. Reach requires outreach objectives, a strategy and how the team grows the FIRST community, plus successful recruitment of new teams, coaches, mentors or volunteers who have not previously participated in FIRST; ambassador communication and outreach materials are encouraged. Sustain requires plans for long-term success (financial sustainability, season planning and/or long-term objectives) and how progress is measured and tracked; defined roles, preparing future leaders and risk management are encouraged. None of these three requires a portfolio.",
        ru: "Для Connect обязательно объяснить план развития навыков участников (учебные цели и шаги к ним); поощряются связи с профессионалами в STEM и сотрудничество через наставничество или техническую помощь. Для Reach обязательны цели популяризации, стратегия и то, как команда расширяет сообщество FIRST, а также успешное привлечение новых команд, тренеров, наставников или волонтёров, ранее не участвовавших в FIRST; поощряются коммуникация в роли амбассадоров и материалы для популяризации. Для Sustain обязательны планы долгосрочного успеха (финансовая устойчивость, планирование сезона и/или долгосрочные цели) и то, как прогресс измеряется и отслеживается; поощряются чёткие роли, подготовка будущих лидеров и управление рисками. Ни одна из этих трёх наград не требует портфолио.",
        kk: "Connect үшін мүшелердің дағдыларын дамыту жоспарын (оқу мақсаттары мен оларға жету қадамдары) түсіндіру міндетті; STEM мамандарымен байланыс және тәлімгерлік немесе техникалық көмек арқылы ынтымақтастық құпталады. Reach үшін танымалдандыру мақсаттары, стратегия және команданың FIRST қауымдастығын қалай кеңейтетіні, сондай-ақ бұрын FIRST-ке қатыспаған жаңа командаларды, жаттықтырушыларды, тәлімгерлерді немесе еріктілерді сәтті тарту міндетті; амбассадор ретінде байланыс және танымалдандыру материалдары құпталады. Sustain үшін ұзақ мерзімді табыс жоспарлары (қаржылық тұрақтылық, маусымды жоспарлау және/немесе ұзақ мерзімді мақсаттар) және прогресті қалай өлшеп, бақылайтыны міндетті; нақты рөлдер, болашақ көшбасшыларды дайындау және тәуекелдерді басқару құпталады. Осы үш марапаттың ешқайсысы портфолионы талап етпейді.",
      },
    ],
    diagram: [
      "Inspire  (top all-around award)",
      " |",
      " +-- Machine, Creativity & Innovation",
      " |     Innovate | Control | Design",
      " +-- Team Attributes",
      " |     Connect | Reach | Sustain",
      " +-- Documentation",
      " |     Think",
      " +-- Judges' Choice (optional)",
      "",
      "Judges use:  interview(s) + portfolio",
      "Not used:    websites, social media, past results, ranking",
    ].join("\n"),
    mistakes: [
      {
        en: "Putting links or QR codes to videos or a website in the portfolio and expecting judges to open them.",
        ru: "Вставлять в портфолио ссылки или QR-коды на видео или сайт и ждать, что судьи их откроют.",
        kk: "Портфолиоға бейнеге немесе сайтқа сілтеме не QR-код қойып, қазылар оны ашады деп күту.",
      },
      {
        en: "Including work from before January 1, 2026, or members' full names.",
        ru: "Включать работу до 1 января 2026 года или полные имена участников.",
        kk: "2026 жылғы 1 қаңтарға дейінгі жұмысты немесе мүшелердің толық аты-жөнін қосу.",
      },
      {
        en: "Believing that a website, a tool or a big number of visitors earns an award by itself.",
        ru: "Думать, что сайт, инструмент или большое число посетителей само по себе приносит награду.",
        kk: "Сайт, құрал немесе келушілердің көп саны өздігінен марапат әкеледі деп ойлау.",
      },
    ],
    exercise: {
      en: "Take your portfolio draft, or a plan for one, and check it against rule A201: cover page with team number, content pages (15 or fewer), paper size, file size, date range, names, links and videos, AI or research credit note. Then pick one award, list its required criteria from the manual, and write next to each criterion the page or interview point where your team shows it.",
      ru: "Возьмите черновик портфолио (или план) и проверьте его по правилу A201: титульная страница с номером команды, страницы содержания (не больше 15), формат бумаги, размер файла, период, имена, ссылки и видео, примечание об ИИ или исследовательских материалах. Затем выберите одну награду, выпишите из регламента её обязательные критерии и рядом с каждым укажите страницу или пункт собеседования, где команда это показывает.",
      kk: "Портфолио жобаңызды (немесе жоспарын) алып, A201 ережесі бойынша тексеріңіз: команда нөмірі бар мұқаба, мазмұн беттері (15-тен аспайды), қағаз форматы, файл көлемі, кезең, есімдер, сілтемелер мен бейнелер, ЖИ немесе зерттеу материалдары туралы ескертпе. Содан кейін бір марапатты таңдап, регламенттен оның міндетті критерийлерін жазыңыз да, әрқайсысының қасына команда оны көрсететін бетті немесе сұхбат тармағын белгілеңіз.",
    },
    expected: {
      en: "A pass/fail checklist for A201 and a criterion-by-criterion map for one award, with every gap where you have no real evidence marked honestly.",
      ru: "Чек-лист A201 с отметками «да/нет» и карта критериев одной награды, где честно отмечен каждый пробел, по которому нет реальных доказательств.",
      kk: "A201 бойынша «иә/жоқ» белгілері бар тексеру парағы және бір марапаттың критерийлер картасы, онда нақты дәлелі жоқ әр олқылық адал белгіленген.",
    },
    questions: [
      {
        id: "l2-awards-q1",
        prompt: {
          en: "Can judges consider your team's website or social media?",
          ru: "Могут ли судьи учитывать сайт или соцсети вашей команды?",
          kk: "Қазылар командаңыздың сайтын немесе әлеуметтік желілерін ескере ала ма?",
        },
        options: [
          {
            text: {
              en: "No: the manual says judges may not consider external sources such as websites and social media",
              ru: "Нет: регламент запрещает судьям учитывать внешние источники, такие как сайты и соцсети",
              kk: "Жоқ: регламент қазыларға сайттар мен әлеуметтік желілер сияқты сыртқы дереккөздерді ескеруге тыйым салады",
            },
            ok: true,
            why: {
              en: "Right: judges use the interview(s) and the portfolio, so put real evidence there.",
              ru: "Верно: судьи опираются на собеседование и портфолио, поэтому реальные доказательства должны быть там.",
              kk: "Дұрыс: қазылар сұхбат пен портфолиоға сүйенеді, сондықтан нақты дәлелдер сонда болуы керек.",
            },
          },
          {
            text: {
              en: "Yes, if the portfolio links to it",
              ru: "Да, если в портфолио есть ссылка",
              kk: "Иә, егер портфолиода сілтеме болса",
            },
            why: {
              en: "Judges will not click links, and external sources are not considered anyway.",
              ru: "Судьи не переходят по ссылкам, а внешние источники в любом случае не учитываются.",
              kk: "Қазылар сілтемелерді ашпайды, ал сыртқы дереккөздер бәрібір ескерілмейді.",
            },
          },
          {
            text: {
              en: "Yes, but only for the Reach Award",
              ru: "Да, но только для награды Reach",
              kk: "Иә, бірақ тек Reach марапаты үшін",
            },
            why: {
              en: "The rule on external sources applies to judging in general; Reach is judged on what the team presents and explains.",
              ru: "Правило о внешних источниках действует для всего судейства; Reach оценивают по тому, что команда представила и объяснила.",
              kk: "Сыртқы дереккөздер туралы ереже бүкіл бағалауға қатысты; Reach команданың көрсеткені мен түсіндіргені бойынша бағаланады.",
            },
          },
        ],
      },
      {
        id: "l2-awards-q2",
        prompt: {
          en: "Which portfolio fits rule A201 for 2026-2027?",
          ru: "Какое портфолио соответствует правилу A201 на 2026-2027?",
          kk: "2026-2027 жылға арналған A201 ережесіне қай портфолио сәйкес келеді?",
        },
        options: [
          {
            text: {
              en: "A cover page with the team number plus 15 content pages, A4, a 9 MB PDF",
              ru: "Титульная страница с номером команды и 15 страниц содержания, A4, PDF на 9 МБ",
              kk: "Команда нөмірі бар мұқаба және 15 мазмұн беті, A4, 9 МБ PDF",
            },
            ok: true,
            why: {
              en: "Right: one cover page plus no more than 15 content pages, US Letter or A4, under 15 MB.",
              ru: "Верно: одна титульная страница и не более 15 страниц содержания, US Letter или A4, меньше 15 МБ.",
              kk: "Дұрыс: бір мұқаба беті және 15-тен аспайтын мазмұн беті, US Letter немесе A4, 15 МБ-тан аз.",
            },
          },
          {
            text: {
              en: "A cover page plus 20 content pages, because the extra pages are appendices",
              ru: "Титульная страница и 20 страниц содержания, потому что лишние — это приложения",
              kk: "Мұқаба және 20 мазмұн беті, өйткені артығы — қосымшалар",
            },
            why: {
              en: "The limit is 15 content pages; calling pages appendices does not change that.",
              ru: "Лимит — 15 страниц содержания; название «приложения» этого не меняет.",
              kk: "Шегі — 15 мазмұн беті; оларды «қосымша» деп атау мұны өзгертпейді.",
            },
          },
          {
            text: {
              en: "Any length, as long as it is digital and has video links",
              ru: "Любой длины, если оно электронное и со ссылками на видео",
              kk: "Кез келген көлемде, егер электронды болса және бейне сілтемелері болса",
            },
            why: {
              en: "Digital portfolios have the same page limit and a size limit, and judges will not watch videos.",
              ru: "У электронного портфолио тот же лимит страниц и ограничение по размеру, а видео судьи не смотрят.",
              kk: "Электронды портфолиода да бет саны мен көлем шегі бірдей, ал қазылар бейне көрмейді.",
            },
          },
        ],
      },
      {
        id: "l2-awards-q3",
        prompt: {
          en: "Which of these is a required criterion for the Reach Award?",
          ru: "Что из этого — обязательный критерий награды Reach?",
          kk: "Мыналардың қайсысы Reach марапатының міндетті критерийі?",
        },
        options: [
          {
            text: {
              en: "Successful recruitment of new teams, coaches, mentors or volunteers who have not participated in FIRST before",
              ru: "Успешное привлечение новых команд, тренеров, наставников или волонтёров, ранее не участвовавших в FIRST",
              kk: "Бұрын FIRST-ке қатыспаған жаңа командаларды, жаттықтырушыларды, тәлімгерлерді немесе еріктілерді сәтті тарту",
            },
            ok: true,
            why: {
              en: "Right: this is required, together with outreach objectives, a strategy and how the team grows the FIRST community.",
              ru: "Верно: это обязательно, вместе с целями популяризации, стратегией и тем, как команда расширяет сообщество FIRST.",
              kk: "Дұрыс: бұл танымалдандыру мақсаттарымен, стратегиямен және команданың FIRST қауымдастығын қалай кеңейтетінімен бірге міндетті.",
            },
          },
          {
            text: {
              en: "A website with high visitor numbers",
              ru: "Сайт с большим числом посетителей",
              kk: "Келушілері көп сайт",
            },
            why: {
              en: "Websites are external sources judges may not consider, and visitor counts are not a Reach criterion.",
              ru: "Сайты — внешние источники, которые судьи не учитывают, а число посетителей не является критерием Reach.",
              kk: "Сайттар — қазылар ескермейтін сыртқы дереккөз, ал келушілер саны Reach критерийі емес.",
            },
          },
          {
            text: {
              en: "A portfolio of at least 15 pages",
              ru: "Портфолио не меньше 15 страниц",
              kk: "Кемінде 15 беттік портфолио",
            },
            why: {
              en: "Reach does not require a portfolio, and 15 pages is a maximum for content, not a minimum.",
              ru: "Для Reach портфолио не обязательно, а 15 страниц — это максимум содержания, а не минимум.",
              kk: "Reach үшін портфолио міндетті емес, ал 15 бет — мазмұнның ең аз емес, ең көп шегі.",
            },
          },
        ],
      },
    ],
    docs: [
      { label: "FTC Competition Manual 2026-2027, Section 6 (Awards)", href: MANUAL, official: true },
      { label: "FIRST Tech Challenge (firstinspires.org)", href: "https://www.firstinspires.org/", official: true },
      { label: "FTC Docs", href: "https://ftc-docs.firstinspires.org/", official: true },
    ],
  },
];
