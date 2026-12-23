import { defineMessages, ruPlural } from "../config.ts";
import type { StepKind } from "../../workshop/bench/plan.ts";

/** The generated 3D builds (/workshop/build/<guide>). Everything about a part or a wire is filled in from the guide by lib/workshop/bench/words.ts. */
type Step = { title: string; short: string; intro: string; check: string; mistake: string };
/** How the program gets onto the board: Arduino IDE, MicroPython through Thonny, or a Raspberry Pi running Python itself. */
export type CodeWay = "arduino" | "micropython" | "pi";
type Msgs = {
  title: (guide: string) => string; lead: string; honest: string; back: string; all: string; guide: string;
  steps: Record<Exclude<StepKind, "code">, Step>; code: Record<CodeWay, Step & { tasks: [(board: string) => string, (file: string, baud: number) => string] }>;
  noBread: { intro: string; mistake: string };
  part: (n: number, k: number) => string;
  bread: (cols: number) => string; board: (name: string, bread: boolean) => string; place: (name: string) => string; blocks: (n: number) => string;
  /** Legs of a small part in the breadboard. */
  leg: (pin: string, holes: string) => string; and: string; either: (name: string, a: string, b: string) => string; notes: { led: string; capacitor: string; diode: string; "push-button": string; "npn-transistor": string; "mosfet-n": string; "slide-switch": string };
  rail: (sign: string, side: "front" | "back" | null) => string; hole: (h: string) => string; blockEnd: string; link: (a: string, b: string) => string; block: string; blockWhy: string; feeder: string;
  notShown: string; safety: string; wiresHow: string; program: string; output: string; outputNote: string; hint: string; stop: string; start: string;
  list: { title: string; lead: string; search: string; none: string; boards: { all: string; arduino: string; esp32: string; pi: string }; count: (n: number) => string; special: string };
  promo: { title: string; body: (n: number) => string; cta: string; guide: string };
};

export const benchMessages = defineMessages<Msgs>({
  en: {
    title: (g) => `${g}: 3D build`,
    lead: "Every part, every hole and every wire, one step at a time. Turn the scene, pause it, or replay one task.",
    honest: "A model drawn from the guide’s parts and connections. It shows where wires go, not the finished case or frame, and nobody has tested it as a real build. Check your own before you power it.",
    back: "3D workshop", all: "All 3D builds", guide: "Open the full guide",
    steps: {
      parts: { title: "Lay out the parts", short: "Parts", intro: "Everything you need is on the mat. Point at a row to find a part, or tap a part to see what it does. Tick what you already have.", check: "", mistake: "" },
      base: { title: "Set up the board", short: "Board", intro: "Start with nothing powered. The board sits next to the breadboard, so most wires stay short.", check: "The USB port is easy to reach and no cable is plugged in.", mistake: "Working with the cable already in. One slipped wire can then short the board." },
      bread: { title: "Fill the breadboard", short: "Breadboard", intro: "The five holes of a short row are joined inside, a–e on one side and f–j on the other. Letters are rows and numbers are columns, as printed on the breadboard.", check: "Every leg is in the hole named here and no two bare legs touch.", mistake: "One column off. The part looks right, but its wire ends up in a different row." },
      modules: { title: "Place the modules", short: "Modules", intro: "These parts stay off the breadboard. Put each one with its pins facing the board.", check: "You can read the pin names on every module.", mistake: "Bare pins resting on metal or on another board. They can short as soon as you add power." },
      power: { title: "Power and ground", short: "Power", intro: "Connect power and ground before the signals. Red is plus, black is ground.", check: "Every module has both a power wire and a ground wire.", mistake: "A missing ground. The part then gets power but its signals make no sense." },
      signals: { title: "Connect the signals", short: "Signals", intro: "These wires carry readings and commands. The pin names are the ones used in the code.", check: "Each wire ends at the pin in the list. Tug it gently: it should stay in.", mistake: "Two neighbouring pins swapped. Read the name on the board, do not count pins." },
      supply: { title: "External power", short: "Supply", intro: "Leave this for last. Keep the battery or adapter disconnected until you have checked every wire.", check: "Plus goes to plus, minus goes to minus, and the ground is shared with the board.", mistake: "Plus and minus swapped. That can destroy the board and the modules at once." },
      run: { title: "See it work", short: "Result", intro: "This is what should start moving, lighting up or printing. The animation is an illustration: it does not run the code.", check: "", mistake: "" },
    },
    noBread: { intro: "Nothing is powered yet. This build needs no breadboard: the wires go straight to the board.", mistake: "Working with the cable already in. One slipped wire can then short the board." },
    code: {
      arduino: { title: "Upload the code", short: "Code", intro: "The board gets its program over USB. If you use a battery or an adapter, keep it off while the cable is in.", check: "The IDE says that the upload is done.", mistake: "The wrong port, or a charge-only cable. If no port appears, try another cable first.", tasks: [(b) => `Plug the ${b} into your computer over USB.`, (f, b) => `Open ${f} in the Arduino IDE, choose the board and the port, and press Upload. Then open the Serial Monitor at ${b} baud.`] },
      micropython: { title: "Save the program", short: "Code", intro: "The board runs MicroPython. If you use a battery or an adapter, keep it off while the cable is in.", check: "The program starts again by itself after you unplug the board and plug it back in.", mistake: "Saving the file to the computer instead of the board. It then stops as soon as you close Thonny.", tasks: [(b) => `Plug the ${b} into your computer over USB.`, (f) => `Open ${f} in Thonny and save it to the board as main.py. Press Run to see its output.`] },
      pi: { title: "Run the program", short: "Code", intro: "The Raspberry Pi runs the code itself. Shut it down before you change any wire.", check: "The terminal shows readings and no error.", mistake: "Changing wires while the Pi is on. One short on the header can damage it.", tasks: [(b) => `Check every wire once more, then power the ${b}.`, (f) => `Copy ${f} to the Pi and start it from the terminal with python3.`] },
    },
    part: (n, k) => `${n} of ${k}`,
    bread: (c) => `Put down a ${c === 30 ? "half-size breadboard (30 columns)" : "full-size breadboard (63 columns)"}, column 1 on the left.`,
    board: (n, b) => (b ? `Put the ${n} in front of the breadboard, with its USB port free.` : `Put the ${n} in the middle of the table, with its USB port free.`),
    place: (n) => `Place it on the mat: ${n}.`, blocks: (n) => `Add ${n === 1 ? "a terminal block" : `${n} terminal blocks`}. A block joins wires that share one pin.`,
    leg: (p, h) => `${p} in ${h}`, and: " and ", either: (n, a, b) => `${n}: one leg in ${a}, the other in ${b}. Either way round works.`,
    notes: { led: "A is the long leg.", capacitor: "A is plus, the long leg; the stripe marks minus.", diode: "The stripe marks K.", "push-button": "It sits across the middle gap.", "npn-transistor": "The order of the legs depends on the type, so check your part’s datasheet.", "mosfet-n": "The printed side faces you.", "slide-switch": "C is the middle leg." },
    rail: (s, side) => `${side ? `${side} ` : ""}${s} rail`, hole: (h) => `hole ${h}`, blockEnd: "terminal block", link: (a, b) => `Short link: hole ${a} → hole ${b}. It gives this row more holes.`, block: "Terminal block", blockWhy: "Joins wires that share one pin. Any connector for loose wires will do", feeder: "Added so that several wires can share this pin",
    notShown: "Also in the guide, not shown in 3D", safety: "Before you power it", wiresHow: "Point at a row to see the wire in the scene. Letter and number is the hole in the breadboard.", program: "The code", output: "What it prints", outputNote: "Example output from the guide.", hint: "Drag to turn, scroll or pinch to zoom", stop: "Stop", start: "Start",
    list: { title: "Build any project in 3D", lead: "Pick a project and watch it come together: parts, breadboard holes, every wire, then the code.", search: "Find a project", none: "Nothing found. Try another word.", boards: { all: "All", arduino: "Arduino", esp32: "ESP32", pi: "Raspberry Pi" }, count: (n) => `${n} 3D ${n === 1 ? "build" : "builds"}`, special: "Special build" },
    promo: { title: "Every project in 3D", body: (n) => `${n} builds, wire by wire. Each one follows its guide: the same parts, the same pins, the same code.`, cta: "Choose a project", guide: "Build it in 3D" },
  },
  ru: {
    title: (g) => `${g}: 3D-сборка`,
    lead: "Каждая деталь, каждое отверстие и каждый провод, шаг за шагом. Сцену можно вращать, останавливать и повторять по одному пункту.",
    honest: "Модель построена по деталям и соединениям из гайда. Она показывает, куда идут провода, но не готовый корпус или раму, и вживую эту сборку никто не проверял. Перед включением проверьте свою.",
    back: "3D-мастерская", all: "Все 3D-сборки", guide: "Открыть полный гайд",
    steps: {
      parts: { title: "Разложите детали", short: "Детали", intro: "Всё нужное лежит на коврике. Наведите на строку, чтобы найти деталь, или нажмите на деталь, чтобы узнать, зачем она. Отметьте то, что уже есть.", check: "", mistake: "" },
      base: { title: "Поставьте плату", short: "Плата", intro: "Пока ничего не включаем. Плата стоит рядом с макеткой, поэтому большинство проводов будут короткими.", check: "До USB-порта легко дотянуться, кабель не подключён.", mistake: "Собирать с подключённым кабелем. Один соскочивший провод может замкнуть плату." },
      bread: { title: "Заполните макетку", short: "Макетка", intro: "Пять отверстий короткого ряда соединены внутри: a–e с одной стороны, f–j с другой. Буква и число напечатаны на самой макетке.", check: "Каждая ножка стоит в названном отверстии, голые ножки не касаются друг друга.", mistake: "Ошибка на одну колонку. Деталь выглядит правильно, но провод попадает в другой ряд." },
      modules: { title: "Разместите модули", short: "Модули", intro: "Эти детали стоят отдельно от макетки. Поверните каждую выводами к плате.", check: "Подписи выводов на каждом модуле видны.", mistake: "Голые выводы лежат на металле или на другой плате. При включении они могут замкнуть." },
      power: { title: "Питание и земля", short: "Питание", intro: "Сначала питание и земля, потом сигналы. Красный провод — плюс, чёрный — земля.", check: "К каждому модулю идут и питание, и земля.", mistake: "Забытая земля. Питание у детали есть, а сигналы бессмысленные." },
      signals: { title: "Подключите сигналы", short: "Сигналы", intro: "По этим проводам идут показания и команды. Названия выводов те же, что в коде.", check: "Каждый провод приходит на вывод из списка. Слегка потяните: он должен держаться.", mistake: "Перепутаны соседние выводы. Читайте подпись на плате, а не считайте контакты." },
      supply: { title: "Внешнее питание", short: "Источник", intro: "Это последнее. Не подключайте батарею или адаптер, пока не проверите каждый провод.", check: "Плюс идёт к плюсу, минус к минусу, земля общая с платой.", mistake: "Перепутаны плюс и минус. Так можно разом сжечь плату и модули." },
      run: { title: "Посмотрите результат", short: "Результат", intro: "Вот что должно двигаться, светиться или печататься. Анимация показывает это условно и сам код не выполняет.", check: "", mistake: "" },
    },
    noBread: { intro: "Пока ничего не включаем. Макетка здесь не нужна: провода идут прямо к плате.", mistake: "Собирать с подключённым кабелем. Один соскочивший провод может замкнуть плату." },
    code: {
      arduino: { title: "Загрузите код", short: "Код", intro: "Программа попадает на плату по USB. Если есть батарея или адаптер, держите их выключенными, пока вставлен кабель.", check: "IDE пишет, что загрузка завершена.", mistake: "Не тот порт или кабель только для зарядки. Если порт не появился, сначала попробуйте другой кабель.", tasks: [(b) => `Подключите ${b} к компьютеру по USB.`, (f, b) => `Откройте ${f} в Arduino IDE, выберите плату и порт, нажмите «Загрузить». Потом откройте Serial Monitor на скорости ${b}.`] },
      micropython: { title: "Сохраните программу", short: "Код", intro: "На плате работает MicroPython. Если есть батарея или адаптер, держите их выключенными, пока вставлен кабель.", check: "Отключите плату и включите снова: программа запустится сама.", mistake: "Файл сохранён на компьютер, а не на плату. Тогда всё остановится, как только вы закроете Thonny.", tasks: [(b) => `Подключите ${b} к компьютеру по USB.`, (f) => `Откройте ${f} в Thonny и сохраните на плату под именем main.py. Нажмите «Запустить», чтобы увидеть вывод.`] },
      pi: { title: "Запустите программу", short: "Код", intro: "Raspberry Pi выполняет код сама. Выключайте её, прежде чем трогать провода.", check: "В терминале идут показания, ошибок нет.", mistake: "Менять провода на включённой Pi. Одно замыкание на гребёнке может её повредить.", tasks: [(b) => `Ещё раз проверьте все провода и включите ${b}.`, (f) => `Скопируйте ${f} на Pi и запустите в терминале через python3.`] },
    },
    part: (n, k) => `${n} из ${k}`,
    bread: (c) => `Положите ${c === 30 ? "половинную макетку (30 колонок)" : "полноразмерную макетку (63 колонки)"}, колонка 1 слева.`,
    board: (n, b) => (b ? `Поставьте ${n} перед макеткой так, чтобы USB-порт был свободен.` : `Поставьте ${n} в середину стола так, чтобы USB-порт был свободен.`),
    place: (n) => `Положите на коврик: ${n}.`, blocks: (n) => `Добавьте ${n === 1 ? "клеммник" : `клеммники, ${n} шт.`}. Он соединяет провода, которым нужен один и тот же вывод.`,
    leg: (p, h) => `${p} в ${h}`, and: " и ", either: (n, a, b) => `${n}: одна ножка в ${a}, другая в ${b}. Сторона не важна.`,
    notes: { led: "A — длинная ножка.", capacitor: "A — плюс, длинная ножка; полоса отмечает минус.", diode: "Полоска отмечает K.", "push-button": "Кнопка стоит поперёк средней канавки.", "npn-transistor": "Порядок ножек зависит от типа, сверьтесь с даташитом.", "mosfet-n": "Надпись смотрит на вас.", "slide-switch": "C — средняя ножка." },
    rail: (s, side) => `${side === "front" ? "ближняя " : side === "back" ? "дальняя " : ""}шина «${s}»`, hole: (h) => `отверстие ${h}`, blockEnd: "клеммник", link: (a, b) => `Короткая перемычка: ${a} → ${b}. Она добавляет этому ряду отверстий.`, block: "Клеммник", blockWhy: "Соединяет провода, которым нужен один вывод. Подойдёт любой соединитель для проводов", feeder: "Добавлен, чтобы несколько проводов могли взять этот вывод",
    notShown: "Есть в гайде, но не показано в 3D", safety: "Перед включением", wiresHow: "Наведите на строку, чтобы увидеть провод в сцене. Буква с числом — отверстие макетки.", program: "Код", output: "Что печатает программа", outputNote: "Пример вывода из гайда.", hint: "Тяните, чтобы вращать; колесо или два пальца меняют масштаб", stop: "Стоп", start: "Пуск",
    list: { title: "Любой проект в 3D", lead: "Выберите проект и посмотрите, как он собирается: детали, отверстия макетки, каждый провод, потом код.", search: "Найти проект", none: "Ничего не нашлось. Попробуйте другое слово.", boards: { all: "Все", arduino: "Arduino", esp32: "ESP32", pi: "Raspberry Pi" }, count: (n) => `${n} 3D-${ruPlural(n, "сборка", "сборки", "сборок")}`, special: "Особая сборка" },
    promo: { title: "Каждый проект в 3D", body: (n) => `${n} ${ruPlural(n, "сборка", "сборки", "сборок")}, провод за проводом. Каждая повторяет свой гайд: те же детали, те же выводы, тот же код.`, cta: "Выбрать проект", guide: "Собрать в 3D" },
  },
  kk: {
    title: (g) => `${g}: 3D құрастыру`,
    lead: "Әр бөлшек, әр тесік және әр сым, қадам сайын. Көріністі бұруға, тоқтатуға және бір тармақты қайталауға болады.",
    honest: "Модель нұсқаулықтағы бөлшектер мен қосылыстардан құрылған. Ол сымдардың қайда баратынын көрсетеді, дайын корпус пен раманы көрсетпейді, әрі бұл құрастыруды ешкім шынайы түрде сынаған жоқ. Қоспас бұрын өзіңіздікін тексеріңіз.",
    back: "3D шеберхана", all: "Барлық 3D құрастырулар", guide: "Толық нұсқаулықты ашу",
    steps: {
      parts: { title: "Бөлшектерді жайыңыз", short: "Бөлшектер", intro: "Керектің бәрі төсеніште жатыр. Бөлшекті табу үшін жолға меңзеңіз немесе не үшін керегін білу үшін бөлшекті басыңыз. Барын белгілеңіз.", check: "", mistake: "" },
      base: { title: "Платаны қойыңыз", short: "Плата", intro: "Әзірге ештеңені қоспаймыз. Плата макет платасының қасында тұр, сондықтан сымдардың көбі қысқа болады.", check: "USB портына қол оңай жетеді, кабель қосылмаған.", mistake: "Кабель қосулы тұрғанда құрастыру. Бір сым шығып кетсе, плата қысқа тұйықталуы мүмкін." },
      bread: { title: "Макет платасын толтырыңыз", short: "Макет", intro: "Қысқа қатардағы бес тесік іштей қосылған: бір жағында a–e, екінші жағында f–j. Әріп пен сан макет платасының өзінде жазылған.", check: "Әр аяқ аталған тесікте тұр, жалаңаш аяқтар бір-біріне тимейді.", mistake: "Бір бағанға қателесу. Бөлшек дұрыс көрінеді, бірақ сымы басқа қатарға түседі." },
      modules: { title: "Модульдерді қойыңыз", short: "Модульдер", intro: "Бұл бөлшектер макет платасынан бөлек тұрады. Әрқайсысының шықпаларын платаға қаратыңыз.", check: "Әр модульдегі шықпа атаулары көрініп тұр.", mistake: "Жалаңаш шықпалар металда немесе басқа платада жатыр. Қуат берілгенде қысқа тұйықталуы мүмкін." },
      power: { title: "Қуат және жер", short: "Қуат", intro: "Алдымен қуат пен жер, содан кейін сигналдар. Қызыл — плюс, қара — жер.", check: "Әр модульге қуат та, жер де барады.", mistake: "Жердің ұмытылуы. Бөлшекте қуат бар, бірақ сигналдары мағынасыз." },
      signals: { title: "Сигналдарды қосыңыз", short: "Сигналдар", intro: "Бұл сымдармен көрсеткіштер мен командалар жүреді. Шықпа атаулары кодтағымен бірдей.", check: "Әр сым тізімдегі шықпаға барады. Ақырын тартыңыз: ол орнында тұруы керек.", mistake: "Көрші шықпалардың ауысып кетуі. Контактілерді санамай, платадағы жазуды оқыңыз." },
      supply: { title: "Сыртқы қуат", short: "Қуат көзі", intro: "Мұны соңына қалдырыңыз. Әр сымды тексермейінше батареяны не адаптерді қоспаңыз.", check: "Плюс плюске, минус минуске барады, жер платамен ортақ.", mistake: "Плюс пен минустың ауысуы. Бұл плата мен модульдерді бірден күйдіруі мүмкін." },
      run: { title: "Нәтижені көріңіз", short: "Нәтиже", intro: "Міне, не қозғалуы, жануы немесе басылуы керек. Анимация мұны шартты түрде көрсетеді, кодтың өзін орындамайды.", check: "", mistake: "" },
    },
    noBread: { intro: "Әзірге ештеңені қоспаймыз. Мұнда макет платасы керек емес: сымдар тікелей платаға барады.", mistake: "Кабель қосулы тұрғанда құрастыру. Бір сым шығып кетсе, плата қысқа тұйықталуы мүмкін." },
    code: {
      arduino: { title: "Кодты жүктеңіз", short: "Код", intro: "Бағдарлама платаға USB арқылы түседі. Батарея не адаптер болса, кабель тұрғанда оларды өшіріп қойыңыз.", check: "IDE жүктеу аяқталғанын жазады.", mistake: "Басқа порт немесе тек зарядтауға арналған кабель. Порт шықпаса, алдымен басқа кабельді байқап көріңіз.", tasks: [(b) => `${b} платасын компьютерге USB арқылы қосыңыз.`, (f, b) => `${f} файлын Arduino IDE-де ашып, плата мен портты таңдаңыз да, «Upload» батырмасын басыңыз. Содан кейін Serial Monitor-ды ${b} жылдамдығымен ашыңыз.`] },
      micropython: { title: "Бағдарламаны сақтаңыз", short: "Код", intro: "Платада MicroPython жұмыс істейді. Батарея не адаптер болса, кабель тұрғанда оларды өшіріп қойыңыз.", check: "Платаны ажыратып, қайта қосыңыз: бағдарлама өзі іске қосылады.", mistake: "Файлдың платаға емес, компьютерге сақталуы. Сонда Thonny жабылғанда бәрі тоқтайды.", tasks: [(b) => `${b} платасын компьютерге USB арқылы қосыңыз.`, (f) => `${f} файлын Thonny-де ашып, платаға main.py деген атпен сақтаңыз. Шығысын көру үшін «Run» батырмасын басыңыз.`] },
      pi: { title: "Бағдарламаны іске қосыңыз", short: "Код", intro: "Raspberry Pi кодты өзі орындайды. Сымдарға тимес бұрын оны өшіріңіз.", check: "Терминалда көрсеткіштер шығып тұр, қате жоқ.", mistake: "Қосулы Pi-де сымдарды ауыстыру. Бір қысқа тұйықталу оны бүлдіруі мүмкін.", tasks: [(b) => `Барлық сымды тағы бір рет тексеріп, ${b} платасын қосыңыз.`, (f) => `${f} файлын Pi-ге көшіріп, терминалда python3 арқылы іске қосыңыз.`] },
    },
    part: (n, k) => `${n}/${k}`,
    bread: (c) => `${c === 30 ? "Жартылай макет платасын (30 баған)" : "Толық өлшемді макет платасын (63 баған)"} қойыңыз, 1-баған сол жақта.`,
    board: (n, b) => (b ? `${n} платасын макет платасының алдына USB порты бос тұратындай қойыңыз.` : `${n} платасын үстелдің ортасына USB порты бос тұратындай қойыңыз.`),
    place: (n) => `Төсенішке қойыңыз: ${n}.`, blocks: (n) => `${n === 1 ? "Клеммник" : `${n} клеммник`} қосыңыз. Ол бір шықпаны қажет ететін сымдарды біріктіреді.`,
    leg: (p, h) => `${p} → ${h}`, and: " және ", either: (n, a, b) => `${n}: бір аяғы ${a}, екіншісі ${b} тесігінде. Қай жағы болса да бәрібір.`,
    notes: { led: "A — ұзын аяқ.", capacitor: "A — плюс, ұзын аяқ; жолақ минусты білдіреді.", diode: "Жолақ K жағын білдіреді.", "push-button": "Батырма ортаңғы ойықтың үстінде көлденең тұрады.", "npn-transistor": "Аяқтардың реті түріне байланысты, даташитпен салыстырыңыз.", "mosfet-n": "Жазуы бар жағы сізге қарап тұрады.", "slide-switch": "C — ортаңғы аяқ." },
    rail: (s, side) => `${side === "front" ? "жақын " : side === "back" ? "алыс " : ""}«${s}» шинасы`, hole: (h) => `${h} тесігі`, blockEnd: "клеммник", link: (a, b) => `Қысқа жалғағыш: ${a} → ${b}. Ол бұл қатарға тесік қосады.`, block: "Клеммник", blockWhy: "Бір шықпаны қажет ететін сымдарды біріктіреді. Сымға арналған кез келген жалғағыш жарайды", feeder: "Бұл шықпаны бірнеше сым қолдана алуы үшін қосылған",
    notShown: "Нұсқаулықта бар, 3D-де көрсетілмеген", safety: "Қоспас бұрын", wiresHow: "Сымды көріністен көру үшін жолға меңзеңіз. Әріп пен сан — макет платасының тесігі.", program: "Код", output: "Бағдарлама не басады", outputNote: "Нұсқаулықтағы шығыс үлгісі.", hint: "Бұру үшін сүйреңіз; дөңгелек не екі саусақ масштабты өзгертеді", stop: "Тоқтату", start: "Бастау",
    list: { title: "Кез келген жобаны 3D-де құрастырыңыз", lead: "Жобаны таңдап, қалай жиналатынын көріңіз: бөлшектер, макет платасының тесіктері, әр сым, содан кейін код.", search: "Жобаны табу", none: "Ештеңе табылмады. Басқа сөзбен көріңіз.", boards: { all: "Барлығы", arduino: "Arduino", esp32: "ESP32", pi: "Raspberry Pi" }, count: (n) => `${n} 3D құрастыру`, special: "Ерекше құрастыру" },
    promo: { title: "Әр жоба 3D-де", body: (n) => `${n} құрастыру, әр сымымен. Әрқайсысы өз нұсқаулығын қайталайды: сол бөлшектер, сол шықпалар, сол код.`, cta: "Жобаны таңдау", guide: "3D-де құрастыру" },
  },
});
