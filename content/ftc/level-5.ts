import type { FtcLesson, L } from "./types";

/** Level 5: Competition Readiness. Season-specific facts point to the official 2026-2027 Competition Manual. */

const t = (en: string, ru: string, kk: string): L => ({ en, ru, kk });

const MANUAL = { label: "FTC Competition Manual 2026-2027 (official)", href: "https://ftc-resources.firstinspires.org/ftc/game/manual", official: true as const };
const FTC_DOCS = { label: "FTC Docs (official)", href: "https://ftc-docs.firstinspires.org/", official: true as const };
const FIRST = { label: "FIRST (official)", href: "https://www.firstinspires.org/", official: true as const };

const SEASON = "2026-2027";

export const LEVEL_5: FtcLesson[] = [
  // ───────────────────────────────────────────── 1. Engineering process
  {
    id: "l5-engineering-process",
    level: 5,
    title: t("The engineering design process and the team log", "Инженерный процесс проектирования и журнал команды", "Инженерлік жобалау процесі және команда журналы"),
    summary: t(
      "Define, research, ideate, prototype, test and iterate, and write every step down with numbers while it happens.",
      "Определи задачу, изучи, придумай, сделай прототип, испытай, улучши — и записывай каждый шаг с цифрами сразу, а не потом.",
      "Мәселені анықта, зертте, идея ойла, прототип жаса, сына, жетілдір — әр қадамды сол сәтте сандармен жазып отыр."
    ),
    minutes: 45,
    objectives: [
      t("Name the six steps of the engineering design process and what each produces.", "Назвать шесть шагов инженерного процесса и результат каждого.", "Инженерлік процестің алты қадамын және әрқайсысының нәтижесін атау."),
      t("Keep a dated engineering log during the season, not after it.", "Вести датированный инженерный журнал во время сезона, а не после него.", "Инженерлік журналды маусым кезінде күн-күнімен жүргізу, кейін емес."),
      t("Compare design options with a weighted decision matrix.", "Сравнивать варианты конструкции с помощью взвешенной матрицы решений.", "Құрылым нұсқаларын салмақталған шешім матрицасымен салыстыру."),
      t("Record tests as measurements: what, how many times, what result.", "Записывать испытания как измерения: что, сколько раз, какой результат.", "Сынақтарды өлшем ретінде жазу: не, неше рет, қандай нәтиже."),
    ],
    body: [
      t(
        "The engineering design process is a loop, not a straight line. Define the problem (what must the mechanism do, and what limits it: size, weight, motors, time). Research how others solved similar problems. Ideate several options before choosing one. Build a quick prototype, test it, and use what you learn to improve it. Most good FTC mechanisms go around this loop many times.",
        "Инженерный процесс проектирования — это цикл, а не прямая линия. Определи задачу: что должен делать механизм и что его ограничивает (размер, вес, моторы, время). Изучи, как похожие задачи решали другие. Придумай несколько вариантов, прежде чем выбрать один. Быстро собери прототип, испытай его и используй выводы, чтобы улучшить. Большинство хороших механизмов в FTC проходят этот цикл много раз.",
        "Инженерлік жобалау процесі — түзу сызық емес, цикл. Мәселені анықта: механизм не істеуі керек және оны не шектейді (өлшем, салмақ, моторлар, уақыт). Ұқсас мәселелерді басқалар қалай шешкенін зертте. Біреуін таңдамас бұрын бірнеше нұсқа ойлап тап. Тез прототип жасап, оны сына, алған қорытындыны жетілдіруге пайдалан. FTC-дегі жақсы механизмдердің көбі бұл циклден бірнеше рет өтеді."
      ),
      t(
        "Write it down while it happens. A common approach is a shared log (paper notebook or a shared document) where every work session gets a date, who was there, the goal, what was done, results and next steps. Sketches, photos and failed ideas belong in it too. Writing the portfolio at the end of the season from memory loses the numbers and the reasons, which are exactly what makes it convincing.",
        "Записывай сразу. Распространённый подход — общий журнал (бумажная тетрадь или общий документ), где у каждого занятия есть дата, кто присутствовал, цель, что сделано, результаты и следующие шаги. Туда же идут эскизы, фото и неудачные идеи. Если писать портфолио в конце сезона по памяти, теряются цифры и причины решений — а именно они делают его убедительным.",
        "Болған сәтте жаз. Жиі қолданылатын тәсіл — ортақ журнал (қағаз дәптер немесе ортақ құжат): әр сабақтың күні, кім қатысқаны, мақсаты, не істелгені, нәтижесі және келесі қадамдары жазылады. Эскиздер, фотолар және сәтсіз идеялар да сонда жазылады. Маусым соңында портфолионы есте қалғанмен жазсаң, сандар мен шешімдердің себептері жоғалады — ал дәл солар оны сенімді етеді."
      ),
      t(
        "A decision matrix makes a choice visible. List the options as columns and the criteria as rows, give each criterion a weight (how much it matters), score each option, multiply and add. In the example below the claw wins 19 to 17 to 15. The matrix does not decide for you: if the scores are close, build quick prototypes of the top two and test them.",
        "Матрица решений делает выбор наглядным. Варианты — столбцы, критерии — строки; каждому критерию дай вес (насколько он важен), оцени каждый вариант, перемножь и сложи. В примере ниже захват побеждает со счётом 19 против 17 и 15. Матрица не решает за тебя: если оценки близки, собери быстрые прототипы двух лучших и испытай их.",
        "Шешім матрицасы таңдауды көрнекі етеді. Нұсқалар — бағандар, критерийлер — жолдар; әр критерийге салмақ бер (қаншалықты маңызды), әр нұсқаны бағала, көбейтіп, қос. Төмендегі мысалда қармағыш 19-ға қарсы 17 және 15 есебімен жеңеді. Матрица сен үшін шешпейді: бағалар жақын болса, үздік екеуінің жылдам прототиптерін жасап, сына."
      ),
      t(
        "Document tests with numbers. “The intake works well” tells a reader nothing. “Intake v2 collected 17 of 20 game pieces in 30 s from the floor; v1 collected 11 of 20; failures were pieces lying on their side” tells them what you tested, how often, and what to fix next. Change one thing at a time between tests so you know which change made the difference.",
        "Записывай испытания цифрами. «Захват работает хорошо» читателю ничего не говорит. «Захват v2 собрал 17 из 20 игровых элементов с пола за 30 с; v1 — 11 из 20; промахи — элементы, лежащие на боку» показывает, что испытывали, сколько раз и что исправлять дальше. Между испытаниями меняй одну вещь за раз, чтобы понимать, какое изменение дало результат.",
        "Сынақтарды сандармен жаз. «Қармағыш жақсы жұмыс істейді» деген оқырманға ештеңе айтпайды. «v2 қармағышы еденнен 30 с ішінде 20 ойын элементінің 17-сін жинады; v1 — 20-ның 11-ін; қателер — бүйірімен жатқан элементтер» деген не сыналғанын, неше рет және келесі не түзету керегін көрсетеді. Сынақтар арасында бір уақытта бір нәрсені ғана өзгерт, сонда қай өзгеріс нәтиже бергенін білесің."
      ),
      t(
        "Failed ideas are evidence, not embarrassment. A prototype that did not work, with a note on why, shows that the team tested before committing. Programming counts too: record what you tuned (for example a turn that overshot by 8 degrees until you lowered the power), not only the mechanical parts.",
        "Неудачные идеи — это доказательства, а не позор. Прототип, который не сработал, с заметкой о причине, показывает, что команда проверяла, прежде чем решать. Программирование тоже считается: записывай, что настраивали (например, поворот перелетал на 8 градусов, пока не снизили мощность), а не только механику.",
        "Сәтсіз идеялар — ұят емес, дәлел. Жұмыс істемеген прототип пен оның себебі туралы жазба команданың шешім қабылдамас бұрын тексергенін көрсетеді. Бағдарламалау да есептеледі: тек механиканы емес, нені баптағаныңды да жаз (мысалы, қуатты азайтқанша бұрылыс 8 градусқа асып кететін)."
      ),
    ],
    diagram: [
      "define -> research -> ideate -> prototype -> test --+",
      "   ^                                                 |",
      "   +------------------- iterate <-------------------+",
      "",
      "criterion (weight)   claw   roller   scoop",
      "speed        (3)      2       3        1",
      "reliability  (3)      3       2        2",
      "build time   (2)      2       1        3",
      "-------------------------------------------",
      "weighted total        19      17       15",
    ].join("\n"),
    mistakes: [
      t("Writing the log at the end of the season from memory, so the numbers and reasons are lost.", "Писать журнал в конце сезона по памяти — цифры и причины теряются.", "Журналды маусым соңында есте қалғанмен жазу — сандар мен себептер жоғалады."),
      t("Changing three things between tests, so nobody knows which change helped.", "Менять три вещи между испытаниями — никто не знает, что именно помогло.", "Сынақтар арасында үш нәрсені өзгерту — қайсысы көмектескенін ешкім білмейді."),
      t("Leaving failed prototypes out of the log to make the season look smoother.", "Выбрасывать неудачные прототипы из журнала, чтобы сезон выглядел глаже.", "Маусым біркелкі көрінсін деп сәтсіз прототиптерді журналдан алып тастау."),
    ],
    exercise: t(
      "Pick one mechanism your team is deciding on (or a RoPros build such as the line follower). Write three options, four weighted criteria, and fill in a decision matrix. Then plan one test with a number you will measure (for example: 10 runs, count successes).",
      "Выбери механизм, по которому команда сейчас принимает решение (или проект RoPros, например робот, следующий по линии). Запиши три варианта, четыре взвешенных критерия и заполни матрицу решений. Затем спланируй одно испытание с числом, которое измеришь (например, 10 попыток, считаем успешные).",
      "Командаң қазір шешім қабылдап жатқан бір механизмді таңда (немесе сызық бойымен жүретін робот сияқты RoPros жобасын). Үш нұсқа, төрт салмақталған критерий жазып, шешім матрицасын толтыр. Содан кейін өлшейтін саны бар бір сынақты жоспарла (мысалы, 10 әрекет, сәттілерін санаймыз)."
    ),
    expected: t(
      "A dated log entry with a filled matrix, a chosen option with the reason, and a test plan that will produce a number.",
      "Датированная запись в журнале с заполненной матрицей, выбранным вариантом и причиной выбора, и план испытания, который даст число.",
      "Толтырылған матрицасы, таңдалған нұсқасы мен себебі бар, күні қойылған журнал жазбасы және сан беретін сынақ жоспары."
    ),
    questions: [
      {
        id: "l5-engineering-process-q1",
        prompt: t("What is a weighted decision matrix for?", "Для чего нужна взвешенная матрица решений?", "Салмақталған шешім матрицасы не үшін керек?"),
        options: [
          {
            text: t("Comparing options against criteria that matter different amounts.", "Сравнивать варианты по критериям разной важности.", "Нұсқаларды маңыздылығы әртүрлі критерийлер бойынша салыстыру."),
            ok: true,
            why: t("Yes. Weights say how much each criterion matters; the totals make the trade-off visible and explainable.", "Да. Веса показывают важность критериев, а суммы делают компромисс наглядным и объяснимым.", "Иә. Салмақ әр критерийдің маңызын көрсетеді, қосындылар таңдауды көрнекі әрі түсіндірілетін етеді."),
          },
          {
            text: t("Proving to judges that the team already made the right choice.", "Доказать судьям, что команда уже сделала правильный выбор.", "Қазыларға команданың дұрыс таңдау жасағанын дәлелдеу."),
            why: t("A matrix filled in afterwards to justify a choice is not a decision tool. Use it before you decide.", "Матрица, заполненная задним числом ради оправдания, не инструмент решения. Используй её до выбора.", "Таңдауды ақтау үшін кейін толтырылған матрица шешім құралы емес. Оны шешім алдында қолдан."),
          },
          {
            text: t("Replacing prototypes and tests.", "Заменить прототипы и испытания.", "Прототиптер мен сынақтарды алмастыру."),
            why: t("Scores are estimates. When options are close, a quick prototype and a measured test settle it.", "Оценки — это прикидки. Когда варианты близки, решают быстрый прототип и измеренное испытание.", "Бағалар — болжам ғана. Нұсқалар жақын болса, жылдам прототип пен өлшенген сынақ шешеді."),
          },
        ],
      },
      {
        id: "l5-engineering-process-q2",
        prompt: t("Which log entry documents a test best?", "Какая запись в журнале лучше всего описывает испытание?", "Қай журнал жазбасы сынақты ең жақсы сипаттайды?"),
        options: [
          {
            text: t("“Intake works well now.”", "«Захват теперь работает хорошо».", "«Қармағыш енді жақсы жұмыс істейді»."),
            why: t("No numbers, no method: a reader cannot tell what “well” means or compare it with the next version.", "Нет цифр и метода: непонятно, что значит «хорошо», и не с чем сравнить следующую версию.", "Сан да, әдіс те жоқ: «жақсы» не екені түсініксіз, келесі нұсқамен салыстыруға болмайды."),
          },
          {
            text: t("“Intake v2: 17 of 20 pieces in 30 s; misses were pieces on their side.”", "«Захват v2: 17 из 20 элементов за 30 с; промахи — элементы на боку».", "«v2 қармағышы: 30 с ішінде 20-ның 17-сі; қателер — бүйірімен жатқан элементтер»."),
            ok: true,
            why: t("It states the version, the method, the result and the failure pattern, so the next step is clear.", "Указаны версия, метод, результат и тип промахов — следующий шаг понятен.", "Нұсқа, әдіс, нәтиже және қателер түрі көрсетілген — келесі қадам түсінікті."),
          },
          {
            text: t("“Intake is fast and reliable, best on the team.”", "«Захват быстрый и надёжный, лучший в команде».", "«Қармағыш жылдам әрі сенімді, командадағы ең үздігі»."),
            why: t("These are opinions. Speed and reliability need measurements to mean anything.", "Это мнения. Скорость и надёжность что-то значат только с измерениями.", "Бұл — пікір. Жылдамдық пен сенімділік өлшеммен ғана мағыналы."),
          },
        ],
      },
      {
        id: "l5-engineering-process-q3",
        prompt: t("A prototype arm failed: it bent under load. What goes in the log?", "Прототип руки не сработал: согнулся под нагрузкой. Что записать в журнал?", "Қол прототипі жүктеме астында майысып қалды. Журналға не жазылады?"),
        options: [
          {
            text: t("Nothing, so the season looks better.", "Ничего, чтобы сезон выглядел лучше.", "Ештеңе, маусым жақсырақ көрінсін деп."),
            why: t("Hiding failures removes the evidence that you tested and learned. It also loses the lesson for next year's team.", "Скрывая неудачи, ты убираешь доказательство того, что вы испытывали и учились, и теряешь урок для команды следующего года.", "Сәтсіздікті жасыру сынағаныңның және үйренгеніңнің дәлелін жояды, келесі жылғы командаға сабақ та жоғалады."),
          },
          {
            text: t("The load, how it failed, the likely cause and what you will change.", "Нагрузку, как сломалось, вероятную причину и что вы измените.", "Жүктемені, қалай сынғанын, ықтимал себебін және не өзгертетініңді."),
            ok: true,
            why: t("That is the iterate step written down: the failure becomes the reason for the next design.", "Это записанный шаг улучшения: неудача становится причиной следующей версии.", "Бұл — жазылған жетілдіру қадамы: сәтсіздік келесі нұсқаның себебіне айналады."),
          },
          {
            text: t("Only a photo of the next, working version.", "Только фото следующей, рабочей версии.", "Тек келесі, жұмыс істейтін нұсқаның фотосы."),
            why: t("Without the failed version and its cause, nobody can see why the new design is better.", "Без неудачной версии и её причины никто не поймёт, почему новая конструкция лучше.", "Сәтсіз нұсқа мен оның себебінсіз жаңа құрылымның неге жақсы екенін ешкім көрмейді."),
          },
        ],
      },
    ],
    docs: [FTC_DOCS, MANUAL],
    related: { guides: ["line-follower", "robot-arm"] },
  },

  // ───────────────────────────────────────────── 2. Portfolio
  {
    id: "l5-portfolio",
    level: 5,
    season: SEASON,
    title: t("Building the engineering portfolio", "Составление инженерного портфолио", "Инженерлік портфолио құрастыру"),
    summary: t(
      "Turn the season log into a short, readable portfolio within the official limits of the current Competition Manual.",
      "Преврати журнал сезона в короткое и читаемое портфолио в пределах официальных ограничений текущего Competition Manual.",
      "Маусым журналын ағымдағы Competition Manual ресми шектеулері аясында қысқа әрі оқылатын портфолиоға айналдыр."
    ),
    minutes: 50,
    objectives: [
      t("State the official portfolio limits for the 2026-2027 season and where they come from.", "Назвать официальные ограничения портфолио сезона 2026-2027 и откуда они.", "2026-2027 маусымындағы портфолионың ресми шектеулерін және олардың қайдан алынғанын атау."),
      t("Select evidence from the log instead of copying the whole log.", "Отбирать доказательства из журнала, а не копировать его целиком.", "Журналды толық көшірмей, одан дәлелдерді іріктеп алу."),
      t("Lay out pages that judges can read quickly, with privacy respected.", "Верстать страницы, которые судьи быстро прочтут, соблюдая приватность.", "Қазылар тез оқитын, жеке деректерді қорғайтын беттер жасау."),
    ],
    body: [
      t(
        "Official (2026-2027 Competition Manual, Section 6, rule A201): the portfolio is one cover page with the team number, whose content is not judged, plus no more than 15 pages of content. Use US Letter or A4; a digital portfolio must be under 15 MB. Only show progress since January 1, 2026, when the judging season began. Rule A202 says portfolios must be submitted on time and in the way the event asks. These limits can change between manual updates, so check the current version before you print.",
        "Официально (Competition Manual 2026-2027, раздел 6, правило A201): портфолио — одна титульная страница с номером команды (её содержание не оценивается) и не более 15 страниц содержания. Формат US Letter или A4; цифровое портфолио — меньше 15 МБ. Показывайте только прогресс с 1 января 2026 года, когда начался сезон судейства. Правило A202: портфолио нужно сдать вовремя и так, как требует мероприятие. Эти ограничения могут меняться при обновлениях руководства — проверьте текущую версию перед печатью.",
        "Ресми (Competition Manual 2026-2027, 6-бөлім, A201 ережесі): портфолио — команда нөмірі бар бір мұқаба беті (оның мазмұны бағаланбайды) және 15 беттен аспайтын мазмұн. Формат US Letter немесе A4; цифрлық портфолио 15 МБ-тан аз болуы керек. Тек төрешілік маусым басталған 2026 жылғы 1 қаңтардан бергі прогресті көрсетіңдер. A202 ережесі: портфолио уақытында және іс-шара талап ететін тәсілмен тапсырылуы керек. Бұл шектеулер нұсқаулық жаңартылғанда өзгеруі мүмкін, басып шығармас бұрын ағымдағы нұсқасын тексеріңдер."
      ),
      t(
        "Also official: judges decide from the interview and the portfolio only. They cannot consider external sources such as websites and social media, past performance or match ranking. They do not click links or watch videos, and they cannot take extra papers from the interview. So anything you want judged, including outreach you ran through RoPros, has to be described on the portfolio pages themselves. A website is a tool for your work, not evidence the judges will open.",
        "Тоже официально: судьи решают только по интервью и портфолио. Они не могут учитывать внешние источники, такие как сайты и соцсети, прошлые результаты или рейтинг в матчах. Они не переходят по ссылкам, не смотрят видео и не могут взять дополнительные бумаги с интервью. Поэтому всё, что должно быть оценено, включая работу с сообществом через RoPros, нужно описать прямо на страницах портфолио. Сайт — инструмент вашей работы, а не доказательство, которое судьи откроют.",
        "Бұл да ресми: қазылар тек сұхбат пен портфолио бойынша шешеді. Олар сайттар мен әлеуметтік желілер сияқты сыртқы көздерді, өткен нәтижелерді немесе матч рейтингін ескере алмайды. Сілтемелерді ашпайды, бейне көрмейді және сұхбаттан қосымша қағаз ала алмайды. Сондықтан бағалануы тиіс нәрсенің бәрі, соның ішінде RoPros арқылы жүргізілген қоғамдық жұмыс та, портфолио беттерінің өзінде сипатталуы керек. Сайт — жұмысыңның құралы, қазылар ашатын дәлел емес."
      ),
      t(
        "Structure is RoPros advice, not a rule. A common layout: one page on the team (who, roles, goals); outreach with numbers you actually counted and what changed because of it; the design story of one or two mechanisms with iterations, a decision matrix and test data; a control summary; and a sustainability plan (funding, recruiting, training new members). The manual says the Think award needs at least one of: engineering process evidence, lessons learned in robot design, comparing choices, or math used for decisions. A Control award portfolio must summarise the control components, the challenge each solves and its function; full code is not required.",
        "Структура — это совет RoPros, а не правило. Распространённая схема: страница о команде (кто, роли, цели); работа с сообществом с цифрами, которые вы действительно посчитали, и что изменилось благодаря ей; история конструкции одного-двух механизмов с итерациями, матрицей решений и данными испытаний; сводка по управлению; план устойчивости (финансы, набор, обучение новичков). В руководстве сказано: для награды Think портфолио должно содержать хотя бы одно из — доказательства инженерного процесса, выводы из проектирования робота, сравнение вариантов или математику, использованную для решений. Портфолио на награду Control должно кратко описать компоненты управления, задачу, которую решает каждый, и его функцию; полный код не нужен.",
        "Құрылым — ереже емес, RoPros кеңесі. Жиі кездесетін жоспар: команда туралы бір бет (кім, рөлдер, мақсаттар); шынымен санаған сандарыңмен қоғамдық жұмыс және соның арқасында не өзгергені; бір-екі механизмнің итерациялары, шешім матрицасы мен сынақ деректері бар жобалау тарихы; басқару жүйесінің қысқаша сипаттамасы; тұрақтылық жоспары (қаржы, жаңа мүшелерді тарту және оқыту). Нұсқаулықта Think марапаты үшін портфолиода ең болмағанда біреуі болуы керек делінген: инженерлік процестің дәлелі, робот жобалаудан алынған сабақтар, нұсқаларды салыстыру немесе шешімге қолданылған математика. Control марапатына арналған портфолио басқару компоненттерін, әрқайсысы шешетін мәселені және оның қызметін қысқаша сипаттауы керек; толық код қажет емес."
      ),
      t(
        "Readability (official minimums plus advice): the manual asks teams to avoid fonts under 10 pt and low-contrast text. We suggest one idea per page section, a headline that states the result (“Intake v3 doubled pickup rate”), photos with captions, and numbers in tables or charts. Pull evidence from your dated log; if a claim has no log entry behind it, leave it out.",
        "Читаемость (официальный минимум плюс советы): руководство просит избегать шрифтов меньше 10 pt и малоконтрастного текста. Мы советуем одну мысль на раздел страницы, заголовок, сообщающий результат («Захват v3 удвоил скорость сбора»), фото с подписями и цифры в таблицах или графиках. Берите доказательства из датированного журнала; если за утверждением нет записи, уберите его.",
        "Оқылуы (ресми ең төменгі талап пен кеңес): нұсқаулық 10 pt-тан кіші қаріптер мен контрасты төмен мәтіннен аулақ болуды сұрайды. Біз бет бөліміне бір ой, нәтижені айтатын тақырып («v3 қармағышы жинау жылдамдығын екі есе арттырды»), жазуы бар фотолар және сандарды кесте не графикте беруді ұсынамыз. Дәлелдерді күні қойылған журналдан алыңдар; артында жазба жоқ тұжырымды алып тастаңдар."
      ),
      t(
        "Privacy and credit (official): strictly minimise personal information; use first names and last initials only. AI tools and research aids are allowed, with a note crediting them. Be equally honest about help from mentors, sponsors and open-source software: say what students did and what came from others.",
        "Приватность и указание авторства (официально): строго минимизируйте личные данные — только имена и первые буквы фамилий. Инструменты ИИ и вспомогательные средства для исследований разрешены с пометкой об их использовании. Так же честно указывайте помощь наставников, спонсоров и открытое ПО: что сделали ученики, а что пришло от других.",
        "Жеке деректер және авторлық (ресми): жеке ақпаратты барынша азайтыңдар — тек есімдер мен тегінің бас әрпі. Жасанды интеллект құралдары мен зерттеу көмекшілерін қолдануға болады, бірақ олар туралы ескерту жазу керек. Тәлімгерлердің, демеушілердің көмегін және ашық бағдарламаларды да адал көрсетіңдер: оқушылар не істеді, не басқалардан келді."
      ),
    ],
    diagram: [
      "cover      team number (not judged)",
      "p1         team: who, roles, goals",
      "p2-p4      outreach: what, how many, what changed",
      "p5-p10     design story: iterations, matrix, tests",
      "p11-p12    control summary: component -> challenge",
      "p13-p14    sustainability: funding, training, plan",
      "p15        season timeline / lessons learned",
      "",
      "max 15 content pages, Letter/A4, < 15 MB (A201)",
    ].join("\n"),
    mistakes: [
      t("Putting key evidence behind a QR code or video link; judges do not click links or watch videos.", "Прятать главное за QR-кодом или ссылкой на видео: судьи не переходят по ссылкам и не смотрят видео.", "Негізгі дәлелді QR-код не бейне сілтемесінің артына жасыру: қазылар сілтеме ашпайды, бейне көрмейді."),
      t("Showing full names, school photos with name tags or contact details of students.", "Показывать полные имена, фото с бейджами или контакты учеников.", "Оқушылардың толық аты-жөнін, аты жазылған фотоларын не байланыс деректерін көрсету."),
      t("Including work from before January 1, 2026, or claiming outreach numbers nobody counted.", "Включать работу до 1 января 2026 года или указывать цифры охвата, которые никто не считал.", "2026 жылғы 1 қаңтарға дейінгі жұмысты қосу немесе ешкім санамаған қамту сандарын жазу."),
    ],
    exercise: t(
      "Make a 15-line page plan for your portfolio: for each page, one headline and the log entries that prove it. Mark every claim that has no log entry behind it, and either find the evidence or remove the claim.",
      "Составь план портфолио на 15 строк: для каждой страницы — заголовок и записи журнала, которые его доказывают. Отметь каждое утверждение без записи в журнале и либо найди доказательство, либо убери утверждение.",
      "Портфолионың 15 жолдық жоспарын жаса: әр бетке бір тақырып және оны дәлелдейтін журнал жазбалары. Журналда жазбасы жоқ әр тұжырымды белгіле де, не дәлелін тап, не тұжырымды алып таста."
    ),
    expected: t(
      "A page plan within 15 content pages where every headline points to dated log evidence, and a list of claims you dropped.",
      "План не больше 15 страниц содержания, где каждый заголовок опирается на датированные записи журнала, и список убранных утверждений.",
      "Әр тақырыбы күні қойылған журнал дәлеліне сүйенетін, 15 мазмұн бетінен аспайтын жоспар және алынып тасталған тұжырымдар тізімі."
    ),
    questions: [
      {
        id: "l5-portfolio-q1",
        prompt: t("Under rule A201 (2026-2027), how long can the portfolio be?", "Какой длины может быть портфолио по правилу A201 (2026-2027)?", "A201 ережесі (2026-2027) бойынша портфолио қанша бет болуы мүмкін?"),
        options: [
          {
            text: t("One cover page plus no more than 15 pages of content.", "Одна титульная страница плюс не более 15 страниц содержания.", "Бір мұқаба беті және 15 беттен аспайтын мазмұн."),
            ok: true,
            why: t("Correct for this season. The cover carries the team number and its content is not judged.", "Верно для этого сезона. На титуле номер команды, его содержание не оценивается.", "Осы маусым үшін дұрыс. Мұқабада команда нөмірі болады, мазмұны бағаланбайды."),
          },
          {
            text: t("Any length, as long as the PDF is under 15 MB.", "Любой длины, если PDF меньше 15 МБ.", "PDF 15 МБ-тан аз болса, кез келген көлемде."),
            why: t("The 15 MB limit applies to digital files in addition to the page limit, not instead of it.", "Ограничение 15 МБ действует вместе с лимитом страниц, а не вместо него.", "15 МБ шегі беттер шегімен қатар қолданылады, оның орнына емес."),
          },
          {
            text: t("20 pages, including the cover.", "20 страниц вместе с титулом.", "Мұқабаны қоса алғанда 20 бет."),
            why: t("That number is not in the current manual. Check the official text rather than numbers from older seasons or forums.", "Такого числа нет в текущем руководстве. Проверяйте официальный текст, а не цифры из прошлых сезонов или форумов.", "Мұндай сан ағымдағы нұсқаулықта жоқ. Өткен маусымдардың не форумдардың сандарына емес, ресми мәтінге сүйен."),
          },
        ],
      },
      {
        id: "l5-portfolio-q2",
        prompt: t("Your best outreach evidence is a video. How should it appear in the portfolio?", "Лучшее доказательство работы с сообществом — видео. Как показать его в портфолио?", "Қоғамдық жұмыстың ең жақсы дәлелі — бейне. Оны портфолиода қалай көрсету керек?"),
        options: [
          {
            text: t("A QR code to the video, with no other description.", "QR-код на видео без другого описания.", "Бейнеге QR-код, басқа сипаттамасыз."),
            why: t("Judges do not click links or watch videos, so the evidence would never be seen.", "Судьи не переходят по ссылкам и не смотрят видео — доказательство никто не увидит.", "Қазылар сілтеме ашпайды, бейне көрмейді — дәлелді ешкім көрмейді."),
          },
          {
            text: t("A still photo with a caption and the numbers and results written on the page.", "Кадр с подписью и цифрами и результатами прямо на странице.", "Жазуы бар кадр және беттің өзінде жазылған сандар мен нәтижелер."),
            ok: true,
            why: t("What is on the page is what judges can use. Describe what happened and what changed.", "Судьи используют то, что на странице. Опишите, что произошло и что изменилось.", "Қазылар беттегі нәрсені ғана пайдаланады. Не болғанын және не өзгергенін сипатта."),
          },
          {
            text: t("A link to the team website where the video is posted.", "Ссылка на сайт команды, где лежит видео.", "Бейне орналасқан команда сайтына сілтеме."),
            why: t("Judges cannot consider external sources such as websites and social media.", "Судьи не могут учитывать внешние источники, такие как сайты и соцсети.", "Қазылар сайттар мен әлеуметтік желілер сияқты сыртқы көздерді ескере алмайды."),
          },
        ],
      },
      {
        id: "l5-portfolio-q3",
        prompt: t("How should team members be named in the portfolio?", "Как указывать участников команды в портфолио?", "Команда мүшелерін портфолиода қалай атау керек?"),
        options: [
          {
            text: t("Full names and grades, so judges know who did what.", "Полные имена и классы, чтобы судьи знали, кто что делал.", "Қазылар кім не істегенін білсін деп толық аты-жөні мен сыныбы."),
            why: t("The rule asks teams to strictly minimise personal information. First name and last initial is enough to credit work.", "Правило требует строго минимизировать личные данные. Имени и первой буквы фамилии достаточно.", "Ереже жеке ақпаратты барынша азайтуды талап етеді. Есім мен тегінің бас әрпі жеткілікті."),
          },
          {
            text: t("First names and last initials.", "Имя и первая буква фамилии.", "Есімі және тегінің бас әрпі."),
            ok: true,
            why: t("That is what rule A201 asks for: enough to credit people, as little personal data as possible.", "Именно этого требует A201: достаточно для указания авторства, минимум личных данных.", "A201 дәл осыны сұрайды: авторлықты көрсетуге жеткілікті, жеке дерек барынша аз."),
          },
          {
            text: t("Phone numbers, so judges can follow up.", "Телефоны, чтобы судьи могли связаться.", "Қазылар хабарласа алсын деп телефон нөмірлері."),
            why: t("Contact details are personal information and judges decide from the interview and portfolio, not follow-up calls.", "Контакты — личные данные, а судьи решают по интервью и портфолио, а не по звонкам.", "Байланыс деректері — жеке ақпарат, ал қазылар қоңырау арқылы емес, сұхбат пен портфолио бойынша шешеді."),
          },
        ],
      },
    ],
    docs: [MANUAL, FTC_DOCS],
  },

  // ───────────────────────────────────────────── 3. Interview
  {
    id: "l5-interview",
    level: 5,
    season: SEASON,
    title: t("Preparing for the judging interview", "Подготовка к судейскому интервью", "Қазылар сұхбатына дайындық"),
    summary: t(
      "A short pitch, everyone speaking, the robot on the table and answers backed by evidence, including what did not work.",
      "Короткая презентация, говорят все, робот на столе, ответы с доказательствами — включая то, что не сработало.",
      "Қысқа таныстырылым, бәрі сөйлейді, робот үстелде, жауаптар дәлелмен — жұмыс істемегені туралы да."
    ),
    minutes: 40,
    objectives: [
      t("Explain what judges may and may not take into account (official).", "Объяснить, что судьи могут и не могут учитывать (официально).", "Қазылардың нені ескере алатынын және алмайтынын түсіндіру (ресми)."),
      t("Prepare a short team pitch in which every member speaks.", "Подготовить короткую презентацию, в которой говорит каждый участник.", "Әр мүше сөйлейтін қысқа команда таныстырылымын дайындау."),
      t("Answer questions with specific evidence, and talk honestly about failures.", "Отвечать на вопросы конкретными доказательствами и честно говорить о неудачах.", "Сұрақтарға нақты дәлелмен жауап беру және сәтсіздіктер туралы адал айту."),
    ],
    body: [
      t(
        "Official (2026-2027 Competition Manual, Section 6): judges use the interview(s) and the portfolio. They cannot consider external sources such as websites and social media, past performance or match ranking, and they cannot take extra papers from the interview. The interview is where judges check that the portfolio reflects the students' own work. The length and format are set by the manual and the event, so check both before you plan.",
        "Официально (Competition Manual 2026-2027, раздел 6): судьи используют интервью и портфолио. Они не могут учитывать внешние источники, такие как сайты и соцсети, прошлые результаты или рейтинг в матчах, и не могут взять дополнительные бумаги с интервью. На интервью судьи убеждаются, что портфолио отражает работу самих учеников. Длительность и формат задают руководство и мероприятие — проверьте оба перед подготовкой.",
        "Ресми (Competition Manual 2026-2027, 6-бөлім): қазылар сұхбат пен портфолионы пайдаланады. Олар сайттар мен әлеуметтік желілер сияқты сыртқы көздерді, өткен нәтижелерді немесе матч рейтингін ескере алмайды, сұхбаттан қосымша қағаз да ала алмайды. Сұхбатта қазылар портфолионың оқушылардың өз жұмысын көрсететінін тексереді. Ұзақтығы мен форматын нұсқаулық пен іс-шара белгілейді — дайындалмас бұрын екеуін де тексеріңдер."
      ),
      t(
        "Our advice: open with a short pitch, about a minute or two, that says who you are, what your robot does best and one thing you are proud of beyond the robot. Split it so that every member speaks; judges notice when one person answers everything. The rest of the time is for questions, which is where you score, so do not fill it all with a speech.",
        "Наш совет: начните с короткой презентации, примерно на минуту-две: кто вы, что ваш робот делает лучше всего и одна вещь, которой вы гордитесь помимо робота. Разделите её так, чтобы говорил каждый: судьи замечают, когда на всё отвечает один человек. Остальное время — для вопросов, именно там вы показываете себя, поэтому не занимайте его целиком речью.",
        "Біздің кеңес: бір-екі минуттық қысқа таныстырылымнан бастаңдар: сендер кімсіңдер, роботтарың не нәрсені ең жақсы істейді және роботтан бөлек мақтан ететін бір нәрсе. Оны әр мүше сөйлейтіндей бөліңдер: бәріне бір адам жауап берсе, қазылар байқайды. Қалған уақыт — сұрақтарға, өздеріңді көрсететін жер сол, сондықтан оны түгел сөзбен толтырмаңдар."
      ),
      t(
        "Bring the robot if the event allows it, and let the person who built or programmed a part demonstrate it. Answer with evidence: “we tested three wheel types; mecanum lost about a third of the pushing force in our test, but we chose it for strafing” is stronger than “mecanum is the best”. If you do not know an answer, say so and say who on the team does.",
        "Возьмите робота, если мероприятие это разрешает, и пусть узел показывает тот, кто его собирал или программировал. Отвечайте с доказательствами: «мы испытали три типа колёс; меканум в нашем тесте потерял около трети толкающей силы, но мы выбрали его ради движения вбок» сильнее, чем «меканум — лучший». Если не знаете ответа, так и скажите и назовите, кто в команде знает.",
        "Іс-шара рұқсат етсе, роботты алып келіңдер, түйінді оны жасаған не бағдарламалаған адам көрсетсін. Дәлелмен жауап беріңдер: «біз дөңгелектің үш түрін сынадық; біздің сынақта mecanum итеру күшінің шамамен үштен бірін жоғалтты, бірақ бүйірге жүру үшін соны таңдадық» деген «mecanum — ең жақсысы» дегеннен күшті. Жауапты білмесеңдер, солай айтып, командада кім білетінін атаңдар."
      ),
      t(
        "Be honest about what did not work. A clear answer about a failed design and what you changed shows engineering maturity; claiming everything worked first time is hard to believe and easy to disprove. The same goes for help: say what mentors, sponsors or tools did, and what the students did.",
        "Честно говорите о том, что не сработало. Понятный рассказ о неудачной конструкции и о том, что вы изменили, показывает инженерную зрелость; заявление, что всё заработало с первого раза, трудно принять на веру и легко опровергнуть. То же с помощью: скажите, что сделали наставники, спонсоры или инструменты, а что — ученики.",
        "Жұмыс істемеген нәрсе туралы адал айтыңдар. Сәтсіз құрылым және не өзгерткендерің туралы түсінікті әңгіме инженерлік пісіп-жетілгендікті көрсетеді; бәрі бірінші реттен жұмыс істеді деу сенімсіз әрі оңай теріске шығарылады. Көмек туралы да солай: тәлімгерлер, демеушілер не құралдар не істегенін, оқушылар не істегенін айтыңдар."
      ),
      t(
        "Practise with mock interviews: a mentor, an alumnus or another team asks questions you did not see in advance. Typical practice questions: What was your hardest design decision and how did you make it? What would you change if you started again? How do you train new members? Which outreach activity had the most effect, and how do you know? Record the session and listen for who never got to speak.",
        "Тренируйтесь на пробных интервью: наставник, выпускник или другая команда задают вопросы, которые вы не видели заранее. Типичные вопросы для тренировки: какое решение по конструкции было самым трудным и как вы его приняли? Что бы вы изменили, начав заново? Как вы обучаете новичков? Какое мероприятие с сообществом дало больший эффект и откуда вы это знаете? Запишите тренировку и проверьте, кто так и не сказал ни слова.",
        "Сынақ сұхбаттарымен жаттығыңдар: тәлімгер, түлек немесе басқа команда алдын ала көрмеген сұрақтар қояды. Жаттығуға арналған әдеттегі сұрақтар: ең қиын құрылымдық шешім қандай болды және оны қалай қабылдадыңдар? Басынан бастасаңдар, не өзгертер едіңдер? Жаңа мүшелерді қалай оқытасыңдар? Қай қоғамдық іс-шара көбірек әсер етті және оны қайдан білесіңдер? Жаттығуды жазып алып, кім бір сөз де айтпағанын тексеріңдер."
      ),
    ],
    mistakes: [
      t("One captain answers every question while the rest of the team stands silently.", "Капитан отвечает на все вопросы, остальные молчат.", "Барлық сұраққа капитан жауап береді, қалғандары үнсіз тұрады."),
      t("Reading a memorised speech that uses up the time meant for questions.", "Читать заученную речь, которая съедает время для вопросов.", "Сұрақтарға арналған уақытты жейтін жаттанды сөзді оқу."),
      t("Bringing extra handouts or pointing judges to the team website or social media.", "Приносить дополнительные листовки или отсылать судей на сайт команды или в соцсети.", "Қосымша парақтар әкелу немесе қазыларды команда сайтына не әлеуметтік желіге жіберу."),
    ],
    exercise: t(
      "Write a pitch of about 90 seconds split between all team members. Then run one mock interview with five questions the team has not seen, and note for each answer: who spoke, and what evidence (number, test, log entry) they used.",
      "Напишите презентацию примерно на 90 секунд, разделённую между всеми участниками. Затем проведите одно пробное интервью с пятью незнакомыми вопросами и для каждого ответа отметьте: кто говорил и на какое доказательство (число, испытание, запись в журнале) опирался.",
      "Барлық мүшелерге бөлінген шамамен 90 секундтық таныстырылым жазыңдар. Содан кейін команда көрмеген бес сұрағы бар бір сынақ сұхбатын өткізіп, әр жауап үшін белгілеңдер: кім сөйледі және қандай дәлелге (сан, сынақ, журнал жазбасы) сүйенді."
    ),
    expected: t(
      "A pitch every member can deliver their part of, and a table showing that each answer had a speaker and at least one concrete piece of evidence.",
      "Презентация, в которой каждый знает свою часть, и таблица, где у каждого ответа есть говорящий и хотя бы одно конкретное доказательство.",
      "Әр мүше өз бөлігін білетін таныстырылым және әр жауаптың сөйлеушісі мен кемінде бір нақты дәлелі көрсетілген кесте."
    ),
    questions: [
      {
        id: "l5-interview-q1",
        prompt: t("A judge asks how the autonomous routine was tuned. Who should answer?", "Судья спрашивает, как настраивали автономную программу. Кто должен отвечать?", "Қазы автономды бағдарламаның қалай бапталғанын сұрайды. Кім жауап беруі керек?"),
        options: [
          {
            text: t("The captain, so the answer sounds confident.", "Капитан, чтобы ответ звучал уверенно.", "Жауап сенімді естілсін деп капитан."),
            why: t("Judges want to hear from the people who did the work; a second-hand answer usually lacks the details.", "Судьи хотят слышать тех, кто делал работу; пересказ обычно без деталей.", "Қазылар жұмысты істегендерді естігісі келеді; өзгенің айтуы әдетте егжей-тегжейсіз болады."),
          },
          {
            text: t("The student who programmed it, with what they tested and measured.", "Ученик, который её программировал, рассказывая, что испытывал и измерял.", "Оны бағдарламалаған оқушы, нені сынап, өлшегенін айтып."),
            ok: true,
            why: t("The person who did it can give real numbers and decisions, which is what convinces judges.", "Тот, кто делал, назовёт реальные числа и решения — это и убеждает судей.", "Істеген адам нақты сандар мен шешімдерді айта алады — қазыларды дәл осы сендіреді."),
          },
          {
            text: t("The mentor, because they understand the code best.", "Наставник, потому что он лучше всех понимает код.", "Тәлімгер, өйткені кодты ол бәрінен жақсы түсінеді."),
            why: t("FTC judging looks at the students' work and understanding. Mentors do not answer for the team.", "Судейство FTC оценивает работу и понимание учеников. Наставники не отвечают за команду.", "FTC қазылары оқушылардың жұмысы мен түсінігін бағалайды. Тәлімгерлер команда атынан жауап бермейді."),
          },
        ],
      },
      {
        id: "l5-interview-q2",
        prompt: t("A judge asks what did not work this season. Best answer?", "Судья спрашивает, что не сработало в этом сезоне. Лучший ответ?", "Қазы осы маусымда не жұмыс істемегенін сұрайды. Ең жақсы жауап?"),
        options: [
          {
            text: t("“Everything worked as planned.”", "«Всё работало по плану».", "«Бәрі жоспар бойынша жұмыс істеді»."),
            why: t("Hardly any engineering project goes that way, so judges will not believe it, and it hides what you learned.", "Так почти не бывает в инженерии, судьи не поверят, а вы скроете, чему научились.", "Инженерияда бұлай болмайды дерлік, қазылар сенбейді, ал сендер үйренгендеріңді жасырасыңдар."),
          },
          {
            text: t("A specific failure, its cause, and what you changed because of it.", "Конкретная неудача, её причина и что вы изменили из-за неё.", "Нақты сәтсіздік, оның себебі және соның салдарынан не өзгерткендерің."),
            ok: true,
            why: t("It shows the iterate step of the design process and honest self-assessment.", "Это показывает шаг улучшения в инженерном процессе и честную самооценку.", "Бұл жобалау процесіндегі жетілдіру қадамын және адал өзін-өзі бағалауды көрсетеді."),
          },
          {
            text: t("Change the subject to your best match score.", "Перевести разговор на лучший результат в матче.", "Әңгімені матчтағы ең жақсы нәтижеге бұру."),
            why: t("Judges cannot consider match ranking, and dodging the question wastes interview time.", "Судьи не могут учитывать рейтинг матчей, а уход от вопроса тратит время интервью.", "Қазылар матч рейтингін ескере алмайды, ал сұрақтан жалтару сұхбат уақытын босқа кетіреді."),
          },
        ],
      },
      {
        id: "l5-interview-q3",
        prompt: t("Can judges use your team's social media posts about outreach?", "Могут ли судьи учитывать посты команды в соцсетях о работе с сообществом?", "Қазылар команданың қоғамдық жұмыс туралы әлеуметтік желідегі жазбаларын ескере ала ма?"),
        options: [
          {
            text: t("Yes, if you show them the link in the interview.", "Да, если показать ссылку на интервью.", "Иә, сұхбатта сілтемені көрсетсеңдер."),
            why: t("The manual says judges cannot consider external sources such as websites and social media.", "Руководство говорит: судьи не могут учитывать внешние источники, такие как сайты и соцсети.", "Нұсқаулық бойынша қазылар сайттар мен әлеуметтік желілер сияқты сыртқы көздерді ескере алмайды."),
          },
          {
            text: t("Yes, if the account has many followers.", "Да, если у аккаунта много подписчиков.", "Иә, аккаунттың жазылушылары көп болса."),
            why: t("Follower counts are not evidence of impact, and external sources are not considered at all.", "Подписчики не доказывают пользу, а внешние источники не учитываются вовсе.", "Жазылушылар саны пайданы дәлелдемейді, ал сыртқы көздер мүлде ескерілмейді."),
          },
          {
            text: t("No. Describe the outreach in the portfolio and the interview instead.", "Нет. Опишите работу с сообществом в портфолио и на интервью.", "Жоқ. Қоғамдық жұмысты портфолио мен сұхбатта сипаттаңдар."),
            ok: true,
            why: t("Judges decide from the interview and the portfolio, so that is where the evidence has to be.", "Судьи решают по интервью и портфолио — значит, доказательства должны быть там.", "Қазылар сұхбат пен портфолио бойынша шешеді — дәлел сонда болуы керек."),
          },
        ],
      },
    ],
    docs: [MANUAL, FTC_DOCS, FIRST],
  },

  // ───────────────────────────────────────────── 4. Inspection and match prep
  {
    id: "l5-inspection",
    level: 5,
    season: SEASON,
    title: t("Robot inspection and match-day preparation", "Техосмотр робота и подготовка к матчам", "Роботты тексеру және матч күніне дайындық"),
    summary: t(
      "Pass inspection with the official checklist, check the robot before every match, and run an organised pit.",
      "Пройдите техосмотр по официальному чек-листу, проверяйте робота перед каждым матчем и держите пит в порядке.",
      "Ресми тексеру парағымен тексеруден өтіңдер, әр матч алдында роботты тексеріңдер және питті ретті ұстаңдар."
    ),
    minutes: 45,
    objectives: [
      t("Find the current season's official inspection checklist and self-inspect before the event.", "Найти официальный чек-лист техосмотра текущего сезона и провести самопроверку до соревнований.", "Ағымдағы маусымның ресми тексеру парағын тауып, жарысқа дейін өздерің тексеру."),
      t("Run a pre-match checklist: battery, Driver Station and Control Hub link, OpMode selection.", "Проходить чек-лист перед матчем: аккумулятор, связь Driver Station и Control Hub, выбор OpMode.", "Матч алдындағы тексеру парағынан өту: аккумулятор, Driver Station мен Control Hub байланысы, OpMode таңдау."),
      t("Organise the pit, spare parts and team roles for competition day.", "Организовать пит, запчасти и роли в команде на день соревнований.", "Жарыс күніне пит, қосалқы бөлшектер мен командадағы рөлдерді ұйымдастыру."),
    ],
    body: [
      t(
        "Inspection checks that the robot meets the rules of the current season (size, materials, electrical system, safety). Use the official inspection checklist published for the current season, through the Competition Manual and FTC Docs, and self-inspect at the workshop a week or more before the event. Do not rely on size limits or part rules you remember from a previous season: they can change, so this lesson does not repeat them.",
        "Техосмотр проверяет, что робот соответствует правилам текущего сезона (размер, материалы, электрика, безопасность). Используйте официальный чек-лист техосмотра этого сезона (через Competition Manual и FTC Docs) и проведите самопроверку в мастерской за неделю или больше до соревнований. Не полагайтесь на ограничения по размеру и правила по деталям, которые помните с прошлого сезона: они меняются, поэтому этот урок их не повторяет.",
        "Тексеру роботтың ағымдағы маусым ережелеріне (өлшемі, материалдары, электр жүйесі, қауіпсіздігі) сай екенін анықтайды. Осы маусымға жарияланған ресми тексеру парағын (Competition Manual және FTC Docs арқылы) пайдаланып, жарыстан бір апта не одан да ерте шеберханада өздерің тексеріңдер. Өткен маусымнан есте қалған өлшем шектеулері мен бөлшек ережелеріне сенбеңдер: олар өзгереді, сондықтан бұл сабақ оларды қайталамайды."
      ),
      t(
        "The control system is defined by the manual too. Arduino, ESP32 and Raspberry Pi boards from RoPros projects are great for learning, but they are not legal robot controllers on an FTC competition robot; check the manual for which electronics are allowed. Official: teams may take part in judging regardless of their robot's inspection status, so a failed inspection is a problem to fix, not a reason to skip the interview.",
        "Система управления тоже определяется руководством. Платы Arduino, ESP32 и Raspberry Pi из проектов RoPros отлично подходят для обучения, но не являются разрешёнными контроллерами робота на соревнованиях FTC; какая электроника разрешена, смотрите в руководстве. Официально: команды могут участвовать в судействе независимо от статуса техосмотра робота, поэтому непройденный техосмотр — задача, которую нужно решить, а не повод пропустить интервью.",
        "Басқару жүйесін де нұсқаулық анықтайды. RoPros жобаларындағы Arduino, ESP32 және Raspberry Pi платалары оқуға өте жақсы, бірақ FTC жарыс роботында рұқсат етілген контроллер емес; қай электрониканы қолдануға болатынын нұсқаулықтан қараңдар. Ресми: командалар роботтың тексеру мәртебесіне қарамастан төрешілікке (қазылар бағалауына) қатыса алады, сондықтан тексеруден өтпеу — сұхбатты өткізіп жіберу себебі емес, түзетілетін мәселе."
      ),
      t(
        "Before every match, run the same short checklist (our suggestion): battery fully charged and its voltage checked; battery and power switch secure; Driver Station and Control Hub connected; the right Autonomous and TeleOp OpModes selected; gamepads assigned to the right drivers; mechanisms in their starting position; a quick test of each motor and servo in the pit. A small pit-check OpMode like the one below lets you test each motor with a button without driving.",
        "Перед каждым матчем проходите один и тот же короткий чек-лист (наш совет): аккумулятор полностью заряжен и его напряжение проверено; аккумулятор и выключатель надёжно закреплены; Driver Station и Control Hub соединены; выбраны нужные OpMode для Autonomous и TeleOp; геймпады назначены нужным пилотам; механизмы в стартовом положении; быстрый тест каждого мотора и сервопривода в пите. Небольшая проверочная OpMode, как ниже, позволяет проверить каждый мотор кнопкой, не выезжая.",
        "Әр матч алдында бірдей қысқа тексеру парағынан өтіңдер (біздің кеңес): аккумулятор толық зарядталған және кернеуі тексерілген; аккумулятор мен қосқыш берік бекітілген; Driver Station мен Control Hub қосылған; Autonomous және TeleOp үшін дұрыс OpMode таңдалған; геймпадтар дұрыс жүргізушілерге берілген; механизмдер бастапқы күйде; питте әр мотор мен сервоны жылдам тексеру. Төмендегідей шағын тексеру OpMode-ы әр моторды жүрмей-ақ батырмамен тексеруге мүмкіндік береді."
      ),
      t(
        "A good pit is boring: tools on a mat or in labelled bins, charged and uncharged batteries kept apart and labelled, spare parts sorted (wheels, servos, a spare motor, wires and connectors, zip ties, screws and nuts), a printed copy of the checklist and the match schedule on the wall. Keep the area tidy and safe: safety glasses where the event requires them, no running cables across walkways.",
        "Хороший пит скучен: инструменты на коврике или в подписанных ящиках, заряженные и разряженные аккумуляторы лежат отдельно и подписаны, запчасти разложены (колёса, сервоприводы, запасной мотор, провода и разъёмы, стяжки, винты и гайки), на стене распечатанный чек-лист и расписание матчей. Держите место в чистоте и безопасности: защитные очки там, где их требует мероприятие, никаких кабелей через проходы.",
        "Жақсы пит — қарапайым пит: құралдар кілемшеде не жазуы бар жәшіктерде, зарядталған және зарядталмаған аккумуляторлар бөлек әрі белгіленген, қосалқы бөлшектер реттелген (дөңгелектер, сервожетектер, қосалқы мотор, сымдар мен қосқыштар, қысқыштар, бұрандалар мен сомындар), қабырғада басып шығарылған тексеру парағы мен матч кестесі. Орынды таза әрі қауіпсіз ұстаңдар: іс-шара талап еткен жерде қорғаныс көзілдірігі, өтетін жерлер арқылы кабель тартпаңдар."
      ),
      t(
        "Plan logistics and roles. A packing list checked the night before (robot, batteries, charger, Driver Station phone or device, gamepads, spare parts, tools, extension cord, printed portfolio if the event wants paper). On the day, give clear roles: drive team, a pit lead who runs the checklist, a scout, someone watching the schedule so the team queues on time, and people ready for the judging interview.",
        "Спланируйте логистику и роли. Список вещей, проверенный накануне вечером (робот, аккумуляторы, зарядка, телефон или устройство Driver Station, геймпады, запчасти, инструменты, удлинитель, распечатанное портфолио, если мероприятие просит бумагу). В день соревнований раздайте понятные роли: команда пилотов, ответственный за пит, который ведёт чек-лист, скаут, человек, следящий за расписанием, чтобы команда вовремя встала в очередь, и участники, готовые к интервью.",
        "Логистика мен рөлдерді жоспарлаңдар. Алдыңғы кеші тексерілген заттар тізімі (робот, аккумуляторлар, зарядтағыш, Driver Station телефоны не құрылғысы, геймпадтар, қосалқы бөлшектер, құралдар, ұзартқыш, іс-шара қағаз сұраса — басылған портфолио). Жарыс күні нақты рөлдер беріңдер: жүргізушілер командасы, тексеру парағын жүргізетін пит жауаптысы, скаут, команда кезекке уақытында тұруы үшін кестені бақылайтын адам және сұхбатқа дайын мүшелер."
      ),
    ],
    code: {
      lang: "java",
      status: "reviewed",
      sdk: "FTC SDK 12.0",
      source: `package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;

// Pit check: hold a button to spin one drive motor slowly.
// Names must match the robot configuration on the Control Hub.
@TeleOp(name = "Pit Check", group = "Test")
public class PitCheck extends LinearOpMode {
    @Override
    public void runOpMode() {
        String[] names = {"frontLeft", "frontRight", "backLeft", "backRight"};
        DcMotor[] motors = new DcMotor[names.length];
        for (int i = 0; i < names.length; i++) {
            motors[i] = hardwareMap.get(DcMotor.class, names[i]);
            motors[i].setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        }
        telemetry.addData("Status", "Ready. X/Y/A/B = one motor each");
        telemetry.update();
        waitForStart();

        while (opModeIsActive()) {
            boolean[] pressed = {gamepad1.x, gamepad1.y, gamepad1.a, gamepad1.b};
            for (int i = 0; i < motors.length; i++) {
                motors[i].setPower(pressed[i] ? 0.3 : 0.0);
                telemetry.addData(names[i], "%s  pos %d",
                        pressed[i] ? "ON" : "off", motors[i].getCurrentPosition());
            }
            telemetry.update();
        }
    }
}`,
    },
    mistakes: [
      t("Using size limits or part rules remembered from last season instead of the current manual.", "Использовать размеры и правила по деталям из прошлого сезона вместо текущего руководства.", "Ағымдағы нұсқаулықтың орнына өткен маусымнан есте қалған өлшем мен бөлшек ережелерін қолдану."),
      t("Queueing with a battery that was not charged or checked, or with last match's OpMode still selected.", "Вставать в очередь с незаряженным или непроверенным аккумулятором или с OpMode с прошлого матча.", "Зарядталмаған не тексерілмеген аккумулятормен немесе алдыңғы матчтың OpMode-ымен кезекке тұру."),
      t("Mixing charged and empty batteries in one unlabelled box.", "Смешивать заряженные и разряженные аккумуляторы в одной неподписанной коробке.", "Зарядталған және бос аккумуляторларды жазуы жоқ бір қорапқа араластыру."),
    ],
    exercise: t(
      "Download the official inspection checklist for the current season and self-inspect your robot (or, if you have no FTC robot yet, a RoPros rover as practice). Then write your team's one-page pre-match checklist and packing list, and time how long the pre-match checklist takes.",
      "Скачайте официальный чек-лист техосмотра текущего сезона и проведите самопроверку робота (если робота FTC ещё нет — для тренировки на ровере RoPros). Затем составьте одностраничный чек-лист перед матчем и список вещей для команды и засеките, сколько занимает чек-лист перед матчем.",
      "Ағымдағы маусымның ресми тексеру парағын жүктеп алып, роботтарыңды өздерің тексеріңдер (FTC роботы әлі жоқ болса — жаттығу ретінде RoPros роверінде). Содан кейін командаға бір беттік матч алдындағы тексеру парағы мен заттар тізімін жазып, матч алдындағы тексерудің қанша уақыт алатынын өлшеңдер."
    ),
    expected: t(
      "A list of items that failed self-inspection with a fix for each, and a pre-match checklist the team can finish in a few minutes.",
      "Список пунктов, не прошедших самопроверку, с исправлением для каждого, и чек-лист перед матчем, который команда проходит за несколько минут.",
      "Өзін-өзі тексеруден өтпеген тармақтар тізімі мен әрқайсысын түзету жолы және команда бірнеше минутта өтетін матч алдындағы тексеру парағы."
    ),
    questions: [
      {
        id: "l5-inspection-q1",
        prompt: t("Where should you get the robot size limits for this season?", "Где брать ограничения по размеру робота на этот сезон?", "Осы маусымға арналған робот өлшемінің шектеулерін қайдан алу керек?"),
        options: [
          {
            text: t("The current Competition Manual and official inspection checklist.", "Из текущего Competition Manual и официального чек-листа техосмотра.", "Ағымдағы Competition Manual мен ресми тексеру парағынан."),
            ok: true,
            why: t("Rules are set per season and updated during it; only the current official documents count.", "Правила задаются на сезон и обновляются в нём; считаются только текущие официальные документы.", "Ережелер әр маусымға белгіленеді және оның ішінде жаңартылады; тек ағымдағы ресми құжаттар есептеледі."),
          },
          {
            text: t("Last season's checklist; sizes rarely change.", "Из чек-листа прошлого сезона — размеры редко меняются.", "Өткен маусымның парағынан — өлшемдер сирек өзгереді."),
            why: t("Assuming nothing changed is how teams fail inspection. Always check the current season.", "Именно из-за уверенности, что ничего не изменилось, команды не проходят техосмотр. Всегда проверяйте текущий сезон.", "Ештеңе өзгермеді деп ойлау командалардың тексеруден өтпеуіне себеп болады. Әрқашан ағымдағы маусымды тексеріңдер."),
          },
          {
            text: t("A forum post from another team.", "Из поста другой команды на форуме.", "Басқа команданың форумдағы жазбасынан."),
            why: t("Forums can help you understand a rule, but they are not the rule and may be out of date.", "Форумы помогают понять правило, но не являются правилом и могут устареть.", "Форумдар ережені түсінуге көмектеседі, бірақ ереже емес және ескірген болуы мүмкін."),
          },
        ],
      },
      {
        id: "l5-inspection-q2",
        prompt: t("Your robot has not passed inspection yet. Can the team do the judging interview?", "Робот ещё не прошёл техосмотр. Может ли команда пройти судейское интервью?", "Робот әлі тексеруден өткен жоқ. Команда қазылар сұхбатына қатыса ала ма?"),
        options: [
          {
            text: t("No, inspection must be passed first.", "Нет, сначала нужно пройти техосмотр.", "Жоқ, алдымен тексеруден өту керек."),
            why: t("The 2026-2027 manual says teams may take part in judging regardless of inspection status.", "В руководстве 2026-2027 сказано: команды могут участвовать в судействе независимо от статуса техосмотра.", "2026-2027 нұсқаулығында командалар тексеру мәртебесіне қарамастан қазылар бағалауына қатыса алады делінген."),
          },
          {
            text: t("Yes, judging does not depend on inspection status.", "Да, судейство не зависит от статуса техосмотра.", "Иә, қазылар бағалауы тексеру мәртебесіне байланысты емес."),
            ok: true,
            why: t("Correct (official). Go to the interview and keep fixing the robot in parallel.", "Верно (официально). Идите на интервью и параллельно продолжайте чинить робота.", "Дұрыс (ресми). Сұхбатқа барыңдар, қатар роботты жөндей беріңдер."),
          },
          {
            text: t("Only if a mentor asks the judges for an exception.", "Только если наставник попросит судей сделать исключение.", "Тек тәлімгер қазылардан ерекшелік сұраса ғана."),
            why: t("No exception is needed; the rule already allows it.", "Исключение не нужно: правило это уже разрешает.", "Ерекшелік керек емес: ереже оған бұрыннан рұқсат береді."),
          },
        ],
      },
      {
        id: "l5-inspection-q3",
        prompt: t("Which check belongs right before queueing for a match?", "Какая проверка нужна прямо перед очередью на матч?", "Матчқа кезекке тұрар алдында қандай тексеріс керек?"),
        options: [
          {
            text: t("None; it worked in the last match.", "Никакая — в прошлом матче всё работало.", "Ешқандай — өткен матчта бәрі жұмыс істеді."),
            why: t("Batteries drain and wires loosen between matches. A short checklist catches it before it costs a match.", "Между матчами аккумуляторы садятся, а провода расшатываются. Короткий чек-лист ловит это до того, как вы проиграете матч.", "Матчтар арасында аккумулятор отырады, сымдар босайды. Қысқа тексеру парағы мұны матчты жоғалтпай тұрып анықтайды."),
          },
          {
            text: t("Charged and checked battery, Driver Station and Control Hub connected, right OpModes selected.", "Заряженный и проверенный аккумулятор, связь Driver Station и Control Hub, выбраны нужные OpMode.", "Зарядталған әрі тексерілген аккумулятор, Driver Station мен Control Hub байланысы, дұрыс OpMode таңдалған."),
            ok: true,
            why: t("These are the common causes of a robot that does not move at the start of a match.", "Это частые причины того, что робот не двигается в начале матча.", "Бұлар — матч басында роботтың қозғалмауының жиі себептері."),
          },
          {
            text: t("Rewriting the autonomous code with a new idea.", "Переписать автономный код с новой идеей.", "Автономды кодты жаңа идеямен қайта жазу."),
            why: t("Untested changes right before a match are a common cause of failure. Test changes in the pit or practice field first.", "Непроверенные изменения прямо перед матчем — частая причина провала. Сначала проверьте их в пите или на тренировочном поле.", "Матч алдындағы тексерілмеген өзгерістер — сәтсіздіктің жиі себебі. Алдымен оларды питте не жаттығу алаңында тексеріңдер."),
          },
        ],
      },
    ],
    docs: [MANUAL, FTC_DOCS, { label: "FtcRobotController (FTC SDK)", href: "https://github.com/FIRST-Tech-Challenge/FtcRobotController", official: true }],
    related: { lab: ["current", "motors"], guides: ["four-wheel-drive-rover", "mecanum-rover"] },
  },

  // ───────────────────────────────────────────── 5. Strategy and scouting
  {
    id: "l5-strategy-scouting",
    level: 5,
    season: SEASON,
    title: t("Game strategy, scouting and alliances", "Стратегия игры, скаутинг и альянсы", "Ойын стратегиясы, скаутинг және одақтар"),
    summary: t(
      "Read the scoring in the manual, decide what your robot does first, scout with a simple sheet and work well with alliance partners.",
      "Разберите подсчёт очков в руководстве, решите, что робот делает в первую очередь, ведите скаутинг по простому листу и работайте с партнёрами по альянсу.",
      "Нұсқаулықтағы ұпай есебін талдаңдар, робот алдымен не істейтінін шешіңдер, қарапайым парақпен скаутинг жүргізіңдер және одақтағы серіктестермен жақсы жұмыс істеңдер."
    ),
    minutes: 50,
    objectives: [
      t("Turn the manual's scoring table into priorities using expected points.", "Превратить таблицу очков из руководства в приоритеты через ожидаемые очки.", "Нұсқаулықтағы ұпай кестесін күтілетін ұпай арқылы басымдықтарға айналдыру."),
      t("Scout matches with a simple, objective sheet.", "Вести скаутинг матчей по простому объективному листу.", "Матчтарды қарапайым, объективті парақпен скаутинг жасау."),
      t("Communicate with alliance partners before and during matches.", "Общаться с партнёрами по альянсу до и во время матчей.", "Одақтағы серіктестермен матч алдында және кезінде сөйлесу."),
      t("Apply Gracious Professionalism and Coopertition at competitions.", "Применять Gracious Professionalism и Coopertition на соревнованиях.", "Жарыстарда Gracious Professionalism мен Coopertition қағидаларын ұстану."),
    ],
    body: [
      t(
        "Start with the game manual for the current season, not videos. List every way to score in Autonomous, TeleOp and the endgame, with the points from the manual, and note the rules that limit how you score (penalties, possession limits, zones). Read the rule updates during the season too, because scoring and rules can be clarified after kickoff.",
        "Начните с руководства по игре текущего сезона, а не с видео. Выпишите все способы набрать очки в Autonomous, TeleOp и эндшпиле с очками из руководства и отметьте правила, которые ограничивают набор очков (штрафы, ограничения на владение элементами, зоны). Читайте и обновления правил в течение сезона: подсчёт и правила могут уточняться после старта сезона.",
        "Бейнелерден емес, ағымдағы маусымның ойын нұсқаулығынан бастаңдар. Autonomous, TeleOp және эндшпильде ұпай жинаудың барлық тәсілін нұсқаулықтағы ұпайларымен жазып шығып, ұпай жинауды шектейтін ережелерді белгілеңдер (айыппұлдар, элементтерді ұстау шектеулері, аймақтар). Маусым ішіндегі ереже жаңартуларын да оқыңдар: ұпай есебі мен ережелер маусым басталғаннан кейін нақтылануы мүмкін."
      ),
      t(
        "Decide what the robot should do first with expected points: points per action times the chance you succeed, times how many times you can do it in the time. Example with made-up numbers: an action worth 10 points that you succeed at 90% of the time is worth 9 on average; a 25-point action you manage 30% of the time is worth 7.5. A common approach is to make one reliable scoring action work first, then add harder ones. Write this calculation in your log; it is exactly the kind of math for decisions the Think award mentions.",
        "Что робот должен делать в первую очередь, решайте через ожидаемые очки: очки за действие × вероятность успеха × сколько раз успеете за время. Пример с условными числами: действие на 10 очков с успехом в 90% случаев даёт в среднем 9; действие на 25 очков с успехом в 30% — 7,5. Распространённый подход — сначала добиться одного надёжного способа набирать очки, потом добавлять более сложные. Запишите этот расчёт в журнал: это именно та математика для решений, о которой говорится в описании награды Think.",
        "Робот алдымен не істеуі керегін күтілетін ұпаймен шешіңдер: бір әрекеттің ұпайы × сәттілік ықтималдығы × уақыт ішінде неше рет үлгересің. Шартты сандармен мысал: 90% жағдайда сәтті болатын 10 ұпайлық әрекет орта есеппен 9 береді; 30% жағдайда сәтті болатын 25 ұпайлық әрекет — 7,5. Жиі қолданылатын тәсіл — алдымен ұпай жинаудың бір сенімді жолын іске қосып, кейін күрделірек әрекеттерді қосу. Бұл есепті журналға жазыңдар: Think марапатының сипаттамасындағы шешімге арналған математика дәл осы."
      ),
      t(
        "Scouting means recording what each team actually did in each match. Keep the sheet simple so a scout can fill it while watching: match, team, Autonomous, TeleOp, endgame and short notes (for example “lost connection”, “strong defence”). Record observations, not reputations. After a few matches you can see which teams are consistent, which is what matters for alliance selection and for planning with partners.",
        "Скаутинг — это запись того, что каждая команда действительно сделала в каждом матче. Лист должен быть простым, чтобы скаут заполнял его во время просмотра: матч, команда, Autonomous, TeleOp, эндшпиль и короткие заметки (например, «потеря связи», «сильная защита»). Записывайте наблюдения, а не репутации. Через несколько матчей видно, какие команды стабильны, — это и важно для выбора альянса и планирования с партнёрами.",
        "Скаутинг — әр команданың әр матчта шын мәнінде не істегенін жазу. Скаут көріп отырып толтыра алатындай парақ қарапайым болсын: матч, команда, Autonomous, TeleOp, эндшпиль және қысқа ескертпелер (мысалы, «байланыс үзілді», «күшті қорғаныс»). Беделді емес, байқағанды жазыңдар. Бірнеше матчтан кейін қай командалар тұрақты екені көрінеді — одақ таңдау мен серіктестермен жоспарлау үшін маңыздысы да осы."
      ),
      t(
        "Before each match, talk to your alliance partners: who does what in Autonomous so the routines do not collide, who scores where in TeleOp, and the endgame plan. During the match, the drive team keeps calls short and clear. How alliance selection works at a given event is set by the manual; prepare a ranked list from your scouting data and be ready to explain why a team fits your strategy.",
        "Перед каждым матчем договоритесь с партнёрами по альянсу: кто что делает в Autonomous, чтобы программы не столкнулись, кто где набирает очки в TeleOp, какой план на эндшпиль. Во время матча пилоты говорят коротко и ясно. Как проходит выбор альянсов на конкретном мероприятии, определяет руководство; подготовьте рейтинг команд по данным скаутинга и будьте готовы объяснить, почему команда подходит вашей стратегии.",
        "Әр матч алдында одақтағы серіктестермен келісіңдер: бағдарламалар соқтығыспауы үшін Autonomous-та кім не істейді, TeleOp-та кім қайда ұпай жинайды, эндшпильдегі жоспар қандай. Матч кезінде жүргізушілер қысқа әрі нақты сөйлейді. Нақты іс-шарада одақ таңдау қалай өтетінін нұсқаулық анықтайды; скаутинг деректері бойынша командалар рейтингін дайындап, команданың стратегияларыңа неге сай екенін түсіндіруге дайын болыңдар."
      ),
      t(
        "Gracious Professionalism and Coopertition apply in the pits too. Today's opponent is often tomorrow's partner: lend a spare part, help a team debug a connection problem, share what you learned. Between matches, troubleshoot calmly from your notes: what failed, when, is it repeatable, then fix one thing and re-test in the pit before the next match.",
        "Gracious Professionalism и Coopertition действуют и в пите. Сегодняшний соперник часто завтрашний партнёр: одолжите запчасть, помогите команде разобраться с проблемой связи, поделитесь тем, что узнали. Между матчами спокойно ищите неисправности по своим заметкам: что сломалось, когда, повторяется ли; потом исправьте одну вещь и проверьте в пите до следующего матча.",
        "Gracious Professionalism мен Coopertition питте де қолданылады. Бүгінгі қарсылас жиі ертеңгі серіктес болады: қосалқы бөлшек беріп тұрыңдар, командаға байланыс ақауын табуға көмектесіңдер, үйренгендеріңмен бөлісіңдер. Матчтар арасында ақауды жазбаларың бойынша сабырмен іздеңдер: не істен шықты, қашан, қайталана ма; содан кейін бір нәрсені түзетіп, келесі матчқа дейін питте тексеріңдер."
      ),
    ],
    diagram: [
      "match | team  | auto | teleop | endgame | notes",
      "------+-------+------+--------+---------+------------",
      " Q1   |       |      |        |         |",
      " Q2   |       |      |        |         |",
      " Q3   |       |      |        |         |",
      "",
      "expected points = points x success rate x attempts",
      "  10 x 0.9 x 1 = 9.0      25 x 0.3 x 1 = 7.5",
    ].join("\n"),
    mistakes: [
      t("Building strategy from videos of other teams instead of the scoring rules in the current manual.", "Строить стратегию по видео других команд, а не по правилам подсчёта в текущем руководстве.", "Стратегияны ағымдағы нұсқаулықтағы ұпай ережелерінен емес, басқа командалардың бейнелерінен құру."),
      t("Chasing the highest-value action before the robot can score anything reliably.", "Гнаться за самым дорогим действием, пока робот не умеет надёжно набирать хоть что-то.", "Робот бірдеңені сенімді жинай алмай тұрып, ең қымбат әрекетті қуу."),
      t("Scouting reputations or rankings instead of what each team did in each match.", "Записывать репутацию или рейтинг вместо того, что команда сделала в каждом матче.", "Әр команданың әр матчта не істегенінің орнына беделін не рейтингін жазу."),
    ],
    exercise: t(
      "Take the scoring section of the current game manual. List every scoring action with its points, estimate your robot's success rate and attempts for each, and compute expected points. Then print five scouting sheets and scout one real or recorded match with two scouts, and compare their sheets.",
      "Возьмите раздел подсчёта очков из текущего руководства. Выпишите все действия с их очками, оцените для каждого вероятность успеха вашего робота и число попыток и посчитайте ожидаемые очки. Затем распечатайте пять листов скаутинга, проведите скаутинг одного реального или записанного матча двумя скаутами и сравните их листы.",
      "Ағымдағы ойын нұсқаулығының ұпай есебі бөлімін алыңдар. Ұпай әкелетін әр әрекетті ұпайымен жазып, әрқайсысы үшін роботтарыңның сәттілік ықтималдығы мен әрекет санын бағалап, күтілетін ұпайды есептеңдер. Содан кейін бес скаутинг парағын басып шығарып, бір нақты не жазылған матчты екі скаутпен бақылап, олардың парақтарын салыстырыңдар."
    ),
    expected: t(
      "A ranked list of scoring priorities with the calculation behind it, and two scouting sheets that mostly agree; where they disagree, a clearer definition on the sheet.",
      "Список приоритетов с расчётом, на котором он основан, и два листа скаутинга, которые в основном совпадают; где не совпадают — более чёткое определение на листе.",
      "Есебі көрсетілген ұпай басымдықтарының тізімі және негізінен сәйкес келетін екі скаутинг парағы; сәйкес келмеген жерде — парақтағы нақтырақ анықтама."
    ),
    questions: [
      {
        id: "l5-strategy-scouting-q1",
        prompt: t(
          "Action A: 10 points, works 90% of the time. Action B: 25 points, works 30% of the time. One attempt each. Which gives more points on average?",
          "Действие A: 10 очков, получается в 90% случаев. Действие B: 25 очков, получается в 30%. По одной попытке. Что в среднем даёт больше?",
          "A әрекеті: 10 ұпай, 90% жағдайда сәтті. B әрекеті: 25 ұпай, 30% жағдайда сәтті. Әрқайсысына бір әрекет. Орта есеппен қайсысы көбірек береді?"
        ),
        options: [
          {
            text: t("A: 9 points on average versus 7.5 for B.", "A: в среднем 9 очков против 7,5 у B.", "A: орта есеппен 9 ұпай, B-де 7,5."),
            ok: true,
            why: t("10 × 0.9 = 9 and 25 × 0.3 = 7.5. Reliability can beat a bigger number.", "10 × 0,9 = 9, 25 × 0,3 = 7,5. Надёжность может обыграть большое число.", "10 × 0,9 = 9, 25 × 0,3 = 7,5. Сенімділік үлкен саннан озуы мүмкін."),
          },
          {
            text: t("B, because 25 is more than 10.", "B, потому что 25 больше 10.", "B, өйткені 25 саны 10-нан үлкен."),
            why: t("That ignores how often it works. Multiply points by success rate.", "Здесь не учтено, как часто получается. Умножайте очки на вероятность успеха.", "Мұнда қаншалықты жиі сәтті болатыны ескерілмеген. Ұпайды сәттілік ықтималдығына көбейтіңдер."),
          },
          {
            text: t("They are the same.", "Они одинаковы.", "Екеуі бірдей."),
            why: t("9 and 7.5 are not equal; work it out rather than guessing.", "9 и 7,5 не равны; посчитайте, а не угадывайте.", "9 бен 7,5 тең емес; болжамай, есептеңдер."),
          },
        ],
      },
      {
        id: "l5-strategy-scouting-q2",
        prompt: t("What belongs on a scouting sheet?", "Что должно быть в листе скаутинга?", "Скаутинг парағында не болуы керек?"),
        options: [
          {
            text: t("What each team did in that match: auto, teleop, endgame, short notes.", "Что команда сделала в этом матче: auto, teleop, эндшпиль, короткие заметки.", "Команданың сол матчта не істегені: auto, teleop, эндшпиль, қысқа ескертпелер."),
            ok: true,
            why: t("Observed, per-match data shows consistency, which matters most when choosing and planning with partners.", "Наблюдаемые данные по матчам показывают стабильность — это важнее всего для выбора и планирования с партнёрами.", "Әр матч бойынша байқалған деректер тұрақтылықты көрсетеді — серіктес таңдау мен жоспарлауда ең маңыздысы осы."),
          },
          {
            text: t("Which teams are famous or won last season.", "Какие команды знамениты или выиграли в прошлом сезоне.", "Қай командалар атақты немесе өткен маусымда жеңген."),
            why: t("Reputation is not what a robot does this season; it can mislead your choices.", "Репутация — не то, что робот делает в этом сезоне; она может сбить с толку.", "Бедел — роботтың осы маусымда не істейтіні емес; ол адастыруы мүмкін."),
          },
          {
            text: t("Only the current ranking table.", "Только текущая таблица рейтинга.", "Тек ағымдағы рейтинг кестесі."),
            why: t("Rankings mix in partners and luck; they do not show what each robot can do.", "В рейтинге смешаны партнёры и удача; он не показывает, что умеет каждый робот.", "Рейтингте серіктестер мен сәттілік араласқан; ол әр роботтың не істей алатынын көрсетпейді."),
          },
        ],
      },
      {
        id: "l5-strategy-scouting-q3",
        prompt: t(
          "A team you will play against later asks to borrow a spare servo. What fits Gracious Professionalism and Coopertition?",
          "Команда, с которой вы позже сыграете, просит запасной сервопривод. Что соответствует Gracious Professionalism и Coopertition?",
          "Кейін қарсы ойнайтын команда қосалқы сервожетек сұрайды. Gracious Professionalism мен Coopertition-ге не сай келеді?"
        ),
        options: [
          {
            text: t("Refuse, because helping them hurts your chances.", "Отказать: помощь им снижает ваши шансы.", "Бас тарту: оларға көмек сендердің мүмкіндіктеріңді азайтады."),
            why: t("FIRST values competing hard while helping others; teams that help each other make the whole event better.", "Ценности FIRST — соревноваться в полную силу и при этом помогать; когда команды помогают друг другу, соревнование лучше для всех.", "FIRST құндылықтары — шын жарысып, бірге көмектесу; командалар бір-біріне көмектессе, іс-шара бәріне жақсырақ."),
          },
          {
            text: t("Lend it if you can spare it, and help them test it.", "Одолжить, если можете обойтись, и помочь проверить.", "Артық болса, беріп, тексеруге көмектесу."),
            ok: true,
            why: t("That is Gracious Professionalism and Coopertition in practice: compete fully, help fully.", "Это Gracious Professionalism и Coopertition на деле: соревноваться в полную силу и помогать в полную силу.", "Бұл — іс жүзіндегі Gracious Professionalism мен Coopertition: толық жарысу, толық көмектесу."),
          },
          {
            text: t("Lend it only if they promise to pick you in alliance selection.", "Одолжить, только если пообещают выбрать вас в альянс.", "Тек одаққа таңдауға уәде берсе ғана беру."),
            why: t("Help with conditions attached is a trade, not Gracious Professionalism.", "Помощь с условиями — это сделка, а не Gracious Professionalism.", "Шартпен берілген көмек — Gracious Professionalism емес, сауда."),
          },
        ],
      },
    ],
    docs: [MANUAL, FTC_DOCS, FIRST],
    related: { guides: ["mecanum-rover"] },
  },
];
