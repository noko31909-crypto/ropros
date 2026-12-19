import { defineMessages } from "@/lib/i18n/config";
import type { PyErrCode } from "@/lib/fll/sim/py";
import type { FllCameraMode } from "@/lib/fll/sim/scene";

type Msgs = {
  title: string; lead: string; honest: string; trademark: string; back: string; ftcSim: string;
  examplesLabel: string; examples: Record<string, string>; reviewed: string;
  run: string; pause: string; resume: string; reset: string; speed: string;
  editor: string; editorHint: string; console: string; consoleEmpty: string;
  state: string; x: string; y: string; yaw: string; encoders: string; sensor: string; reflection: string;
  status: Record<"ready" | "running" | "paused" | "done" | "timeup" | "error", string>;
  field: string; fieldDesc: string; camera: string; cameras: Record<FllCameraMode, string>; lite: string; viewHint: string;
  files: { label: string; add: string; name: string; create: string; cancel: string; remove: string; confirmRemove: string; badName: string; exists: string; max: string; note: string; at: string };
  libs: { title: string; intro: string; own: string; items: Record<"hub" | "motor" | "motor_pair" | "color_sensor" | "color" | "runloop" | "math", string> };
  touch: { keys: string; indent: string; outdent: string; hint: string; controls: string; solved: string };
  clock: string; practice: string; missionsTitle: string; missionsNote: string; kinds: Record<"push" | "arm" | "avoid", string>;
  done: string; open: string; intact: string; touched: string; dock: Record<"farm" | "mine" | "city", string>; omitted: string;
  robotTitle: string; robotDesc: string; colors: Record<string, string>;
  line: string; importHint: string; errors: Record<PyErrCode, string>;
  docsTitle: string; docs: string[]; sources: string; sourceLinks: { rgr: string; updates: string; season: string };
  firstCard: string; firstCardBody: string;
};

const MISSION_NAMES = ["Drone Survey", "Exploding Seeds", "Flip the Rock", "Lucky Leaves", "Reaching Roots", "Leafcutter Frenzy", "Humongous Fungus", "Tangled", "Research Platform", "Fragile Microhabitats", "Window to the Past", "Forest Elder", "Keystone Species", "Seeds of Renewal", "Biocentric Architecture"];
export const missionName = (id: number) => MISSION_NAMES[id - 1] ?? `M${id}`;

const en: Msgs = {
  title: "FLL table simulator",
  lead: "Write SPIKE App 3 style Python, press Run and watch a two-wheel practice robot drive on a 3D table laid out like the 2026–27 BIOGLOW Robot Game: 15 missions, the launch areas and the black lines. Autonomous only, with a 2:30 match timer.",
  honest: "A simplified simulator for practising logic. It runs a safe subset of Python, not the real SPIKE firmware: motors reach their speed at once, wheels never slip and the mission models are plain blocks. Code that works here still has to be tested on your robot.",
  trademark: "Unofficial practice simulator. BIOGLOW™ and FIRST® are trademarks of FIRST; mission positions follow the public Robot Game Rulebook, used with permission. LEGO® and SPIKE™ are trademarks of the LEGO Group. ropros is not affiliated with FIRST or the LEGO Group. Mission models are simplified; practice points only.",
  back: "Back to the FIRST pathway", ftcSim: "FTC robot simulator",
  examplesLabel: "Start from an example",
  examples: { "drive-back": "Drive to Drone Survey and back", "gyro-turn": "Gyro turn to Flip the Rock", "line-follow": "Follow a line, raise the Research Platform" },
  reviewed: "Examples are reviewed against the SPIKE App 3 Python names; they have not been tested on a real hub.",
  run: "Run", pause: "Pause", resume: "Resume", reset: "Reset", speed: "Speed",
  editor: "Python program", editorHint: "Ctrl+Enter runs the code. Tab inserts four spaces; Esc then Tab leaves the editor.",
  console: "Console", consoleEmpty: "Nothing yet. print() writes here.",
  state: "Robot state", x: "x", y: "y", yaw: "Gyro yaw", encoders: "Motor positions", sensor: "Colour sensor (E)", reflection: "reflection",
  status: { ready: "Ready", running: "Running", paused: "Paused", done: "Finished", timeup: "Time is up: 2:30 match over", error: "Stopped with an error" },
  field: "3D practice table",
  fieldDesc: "A 3D view of a 2362 × 1143 mm table with a 2000 mm mat. The robot starts in the left (red) launch area in the bottom-left corner. Missions 01–12 sit at their rulebook positions, 13–15 on the three docks. The panels next to the view list the same information as text.",
  camera: "Camera", cameras: { broadcast: "Broadcast", driver: "Team view", overhead: "Overhead", follow: "Follow the robot", orbit: "Orbit (drag)" }, lite: "Lite graphics",
  viewHint: "Drag the view to orbit, scroll or pinch to zoom.",
  files: { label: "Project files", add: "New file", name: "File name", create: "Add", cancel: "Cancel", remove: "Delete {0}", confirmRemove: "Delete {0}? Its code will be lost.", badName: "Use lower-case letters, digits and _, starting with a letter. Not main or a built-in module name.", exists: "There is already a file with this name.", max: "Up to {0} files.", note: "main.py runs first. Put helpers in other files and import them: from drive import drive_cm.", at: "{0}, line {1}" },
  libs: { title: "Libraries", intro: "These SPIKE App 3 modules work here (a subset of each):", own: "Your own files are libraries too: import drive, or from drive import turn.", items: { hub: "port, motion_sensor (gyro), light_matrix, sound", motor: "one motor: run, run_for_degrees, relative_position", motor_pair: "drive base: pair, move, move_for_degrees, stop", color_sensor: "color, reflection", color: "colour names such as color.BLACK", runloop: "run, sleep_ms, until", math: "sqrt, sin, cos, pi and friends" } },
  touch: { keys: "Code keys", indent: "Indent", outdent: "Outdent", hint: "Use the key row for indents and symbols. Run, Pause and Reset stay in the bar at the bottom.", controls: "Simulator controls", solved: "{0} of {1} done" },
  clock: "Match clock", practice: "Practice points — not official scoring",
  missionsTitle: "Missions",
  missionsNote: "One practice point per completed mission. Positions are read from the mission map in the Robot Game Rulebook, so they are approximate. Bonuses, precision tokens, the equipment bonus and the official point values are not modelled.",
  kinds: { push: "push it with the front of the robot", arm: "at the model, turn the port C attachment 90°", avoid: "keep both habitats untouched (checked at the end)" },
  done: "done", open: "open", intact: "intact so far", touched: "touched",
  dock: { farm: "farm dock", mine: "rocky dock", city: "port dock" },
  omitted: "Simplified: Lucky Leaves leaves are not randomised; the Humongous Fungus connection bonus (needs an opposing team) and the dock bonus are left out. Teams choose which dock holds 13–15; here they sit on default docks.",
  robotTitle: "Practice robot",
  robotDesc: "About 20 × 16 cm, two 56 mm wheels 112 mm apart. Port A: left wheel motor, B: right wheel motor, C: front attachment, E: colour sensor at the front, looking down. The hub gyro gives yaw in decidegrees, counter-clockwise positive.",
  colors: { "-1": "none", "0": "black", "1": "magenta", "2": "purple", "3": "blue", "4": "azure", "5": "turquoise", "6": "green", "7": "yellow", "8": "orange", "9": "red", "10": "white" },
  line: "Line {0}", importHint: " Import it first, for example: import motor_pair (or from hub import port).",
  errors: {
    unexpected: "Unexpected “{0}”.", expected: "Expected “{0}” but found “{1}”.", unterminated: "Unclosed {0}.",
    indent: "Unexpected indentation.", dedent: "This line's indentation does not match any outer block.", expectedIndent: "Expected an indented block after the colon.",
    badTarget: "You can only assign to a name (or names separated by commas).", unsupported: "“{0}” is not supported in this simulator.",
    unknownName: "Unknown name “{0}”.{1}", unknownModule: "There is no module “{0}” here. Available: hub, motor, motor_pair, color_sensor, color, runloop, math, or one of your own files.",
    unknownAttr: "“{0}” has no “{1}”.", notCallable: "A {0} cannot be called.",
    argCount: "{0}() takes {1} argument(s), not {2}.", argType: "Argument {1} of {0}() must be {2}, not {3}.", kwarg: "{0}() has no argument called “{1}”.",
    noMotor: "There is no motor on port {0}. Motors: A (left wheel), B (right wheel), C (attachment).", noSensor: "There is no colour sensor on port {0}. It is on port E.",
    notPaired: "{0}(): pair the motors first, e.g. motor_pair.pair(motor_pair.PAIR_1, port.A, port.B).", pairPorts: "Only the wheel motors (A and B) can be paired, not {0} and {1}.",
    divZero: "Division by zero.", stepLimit: "The program ran more than {0} steps and was stopped.", recursion: "Functions called each other more than {0} levels deep.",
    awaitOutside: "“await” only works inside an async def function.", notAwaitable: "A {0} cannot be awaited.",
    missingAwait: "{0}() needs await in front of it (or runloop.run for main()).", returnOutside: "“return” only works inside a function.",
    loopOutside: "“{0}” only works inside a loop.", operands: "“{0}” cannot be used with {1} and {2}.", index: "Index {0} is out of range (length {1}).",
    unpack: "Expected {0} values to unpack, got {1}.", notIterable: "A {0} cannot be looped over.",
  },
  docsTitle: "What the simulator understands",
  docs: [
    "Python: indentation blocks, def / async def / await, return, if / elif / else, while, for … in range(…), break, continue, pass, global, lambda, f-strings, int / float / str / bool / list / tuple, print, abs, min, max, round, len. Each loop pass takes 2 ms of robot time.",
    "Imports: from hub import port, motion_sensor, light_matrix, sound; import motor, motor_pair, color_sensor, color, runloop, math или один из ваших файлов.",
    "motor_pair: pair, move(pair, steering, velocity=360), move_for_degrees, move_for_time, move_tank, move_tank_for_degrees, move_tank_for_time, stop. Velocity in degrees per second (up to 1050), steering −100…100.",
    "motor (port C is the attachment): run, stop, run_for_degrees, run_for_time, run_to_relative_position, run_to_absolute_position, relative_position, reset_relative_position, absolute_position, velocity.",
    "motion_sensor.tilt_angles() returns (yaw, pitch, roll) in decidegrees; reset_yaw(0). color_sensor.color(port.E) returns color.BLACK … color.WHITE; reflection(port.E) returns 0–100.",
    "runloop.run(main()) starts the program; await runloop.sleep_ms(ms); await runloop.until(function). Commands that move return something you can await; without await the motors keep running while your code goes on.",
  ],
  sources: "Sources",
  sourceLinks: { rgr: "Robot Game Rulebook (FIRST, PDF)", updates: "Challenge Updates (FIRST, PDF)", season: "Season materials (FIRST)" },
  firstCard: "FLL table simulator", firstCardBody: "Practise SPIKE-style Python on a 3D BIOGLOW practice table: drive, turn with the gyro, follow lines and complete missions.",
};

const ru: Msgs = {
  title: "Симулятор поля FLL",
  lead: "Напишите Python в стиле SPIKE App 3, нажмите «Запустить» и смотрите, как двухколёсный тренировочный робот едет по 3D-столу, устроенному как Robot Game BIOGLOW 2026–27: 15 миссий, зоны старта и чёрные линии. Только автономный режим, таймер матча 2:30.",
  honest: "Упрощённый симулятор для тренировки логики. Он выполняет безопасное подмножество Python, а не настоящую прошивку SPIKE: моторы набирают скорость сразу, колёса не проскальзывают, модели миссий — простые блоки. Код, который работает здесь, обязательно проверьте на своём роботе.",
  trademark: "Неофициальный тренировочный симулятор. BIOGLOW™ и FIRST® — товарные знаки FIRST; позиции миссий взяты из открытого Robot Game Rulebook, используются с разрешения. LEGO® и SPIKE™ — товарные знаки LEGO Group. ropros не связан с FIRST и LEGO Group. Модели миссий упрощены; очки только тренировочные.",
  back: "Назад к пути в FIRST", ftcSim: "Симулятор робота FTC",
  examplesLabel: "Начать с примера",
  examples: { "drive-back": "Доехать до Drone Survey и обратно", "gyro-turn": "Поворот по гироскопу к Flip the Rock", "line-follow": "Езда по линии и подъём Research Platform" },
  reviewed: "Примеры сверены с названиями Python в SPIKE App 3; на настоящем хабе они не проверялись.",
  run: "Запустить", pause: "Пауза", resume: "Продолжить", reset: "Сброс", speed: "Скорость",
  editor: "Программа на Python", editorHint: "Ctrl+Enter запускает код. Tab вставляет четыре пробела; Esc, затем Tab — выйти из редактора.",
  console: "Консоль", consoleEmpty: "Пока пусто. Сюда пишет print().",
  state: "Состояние робота", x: "x", y: "y", yaw: "Курс гироскопа", encoders: "Позиции моторов", sensor: "Датчик цвета (E)", reflection: "отражение",
  status: { ready: "Готово", running: "Выполняется", paused: "Пауза", done: "Завершено", timeup: "Время вышло: матч 2:30 окончен", error: "Остановлено с ошибкой" },
  field: "3D тренировочный стол",
  fieldDesc: "3D-вид стола 2362 × 1143 мм с ковром 2000 мм. Робот стартует в левой (красной) зоне старта в нижнем левом углу. Миссии 01–12 стоят на своих местах по правилам, 13–15 — на трёх доках. Панели рядом повторяют эту информацию текстом.",
  camera: "Камера", cameras: { broadcast: "Трансляция", driver: "Вид команды", overhead: "Сверху", follow: "За роботом", orbit: "Орбита (перетаскивание)" }, lite: "Облегчённая графика",
  viewHint: "Перетаскивайте вид, чтобы вращать камеру; колесо мыши или щипок — масштаб.",
  files: { label: "Файлы проекта", add: "Новый файл", name: "Имя файла", create: "Добавить", cancel: "Отмена", remove: "Удалить {0}", confirmRemove: "Удалить {0}? Код в нём пропадёт.", badName: "Строчные латинские буквы, цифры и _, первой — буква. Нельзя main и имена встроенных модулей.", exists: "Файл с таким именем уже есть.", max: "Не больше {0} файлов.", note: "main.py запускается первым. Вспомогательные функции держите в других файлах и импортируйте: from drive import drive_cm.", at: "{0}, строка {1}" },
  libs: { title: "Библиотеки", intro: "Здесь работают эти модули SPIKE App 3 (основная часть каждого):", own: "Ваши файлы — тоже библиотеки: import drive или from drive import turn.", items: { hub: "port, motion_sensor (гироскоп), light_matrix, sound", motor: "один мотор: run, run_for_degrees, relative_position", motor_pair: "шасси: pair, move, move_for_degrees, stop", color_sensor: "color, reflection", color: "названия цветов, например color.BLACK", runloop: "run, sleep_ms, until", math: "sqrt, sin, cos, pi и другие" } },
  touch: { keys: "Клавиши для кода", indent: "Отступ", outdent: "Убрать отступ", hint: "Ряд клавиш — для отступов и символов. Запуск, пауза и сброс — в панели внизу.", controls: "Управление симулятором", solved: "выполнено {0} из {1}" },
  clock: "Таймер матча", practice: "Тренировочные очки — не официальный подсчёт",
  missionsTitle: "Миссии",
  missionsNote: "Одно тренировочное очко за каждую выполненную миссию. Позиции сняты с карты миссий в Robot Game Rulebook, поэтому приблизительны. Бонусы, precision tokens, бонус за оборудование и официальные очки не моделируются.",
  kinds: { push: "толкните модель передом робота", arm: "у модели поверните насадку на порту C на 90°", avoid: "не задевайте оба домика (проверяется в конце)" },
  done: "выполнена", open: "не выполнена", intact: "пока не задеты", touched: "задеты",
  dock: { farm: "док у фермы", mine: "док у скал", city: "док у порта" },
  omitted: "Упрощено: листья в Lucky Leaves не перемешиваются; бонус за соединение в Humongous Fungus (нужна команда-соперник) и бонус за док не учитываются. Какой док занимают 13–15, решает команда; здесь они стоят на доках по умолчанию.",
  robotTitle: "Тренировочный робот",
  robotDesc: "Около 20 × 16 см, два колеса 56 мм на расстоянии 112 мм. Порт A — мотор левого колеса, B — правого, C — передняя насадка, E — датчик цвета спереди, смотрит вниз. Гироскоп хаба даёт курс в десятых долях градуса, против часовой стрелки — плюс.",
  colors: { "-1": "нет", "0": "чёрный", "1": "пурпурный", "2": "фиолетовый", "3": "синий", "4": "голубой", "5": "бирюзовый", "6": "зелёный", "7": "жёлтый", "8": "оранжевый", "9": "красный", "10": "белый" },
  line: "Строка {0}", importHint: " Сначала импортируйте его, например: import motor_pair (или from hub import port).",
  errors: {
    unexpected: "Неожиданное «{0}».", expected: "Ожидалось «{0}», а найдено «{1}».", unterminated: "Не закрыто: {0}.",
    indent: "Лишний отступ.", dedent: "Отступ этой строки не совпадает ни с одним внешним блоком.", expectedIndent: "После двоеточия нужен блок с отступом.",
    badTarget: "Присваивать можно только имени (или нескольким именам через запятую).", unsupported: "«{0}» в этом симуляторе не поддерживается.",
    unknownName: "Неизвестное имя «{0}».{1}", unknownModule: "Модуля «{0}» здесь нет. Доступны: hub, motor, motor_pair, color_sensor, color, runloop, math немесе өз файлдарыңыздың бірі.",
    unknownAttr: "У «{0}» нет «{1}».", notCallable: "{0} нельзя вызвать.",
    argCount: "{0}() принимает аргументов: {1}, а передано {2}.", argType: "Аргумент {1} функции {0}() должен быть {2}, а не {3}.", kwarg: "У {0}() нет аргумента «{1}».",
    noMotor: "На порту {0} нет мотора. Моторы: A (левое колесо), B (правое колесо), C (насадка).", noSensor: "На порту {0} нет датчика цвета. Он на порту E.",
    notPaired: "{0}(): сначала объедините моторы, например motor_pair.pair(motor_pair.PAIR_1, port.A, port.B).", pairPorts: "Объединять можно только моторы колёс (A и B), а не {0} и {1}.",
    divZero: "Деление на ноль.", stepLimit: "Программа выполнила больше {0} шагов и была остановлена.", recursion: "Функции вызвали друг друга глубже {0} уровней.",
    awaitOutside: "«await» работает только внутри функции async def.", notAwaitable: "{0} нельзя ждать через await.",
    missingAwait: "Перед {0}() нужен await (или runloop.run для main()).", returnOutside: "«return» работает только внутри функции.",
    loopOutside: "«{0}» работает только внутри цикла.", operands: "«{0}» нельзя применить к {1} и {2}.", index: "Индекс {0} вне диапазона (длина {1}).",
    unpack: "Для распаковки нужно {0} значений, а получено {1}.", notIterable: "По {0} нельзя пройти циклом.",
  },
  docsTitle: "Что понимает симулятор",
  docs: [
    "Python: блоки с отступами, def / async def / await, return, if / elif / else, while, for … in range(…), break, continue, pass, global, lambda, f-строки, int / float / str / bool / list / tuple, print, abs, min, max, round, len. Каждый проход цикла занимает 2 мс времени робота.",
    "Импорт: from hub import port, motion_sensor, light_matrix, sound; import motor, motor_pair, color_sensor, color, runloop, math.",
    "motor_pair: pair, move(pair, steering, velocity=360), move_for_degrees, move_for_time, move_tank, move_tank_for_degrees, move_tank_for_time, stop. Скорость в градусах в секунду (до 1050), руление −100…100.",
    "motor (порт C — насадка): run, stop, run_for_degrees, run_for_time, run_to_relative_position, run_to_absolute_position, relative_position, reset_relative_position, absolute_position, velocity.",
    "motion_sensor.tilt_angles() возвращает (yaw, pitch, roll) в десятых долях градуса; reset_yaw(0). color_sensor.color(port.E) возвращает color.BLACK … color.WHITE; reflection(port.E) — 0–100.",
    "runloop.run(main()) запускает программу; await runloop.sleep_ms(ms); await runloop.until(функция). Команды движения можно ждать через await; без await моторы продолжают работать, пока код идёт дальше.",
  ],
  sources: "Источники",
  sourceLinks: { rgr: "Robot Game Rulebook (FIRST, PDF)", updates: "Challenge Updates (FIRST, PDF)", season: "Материалы сезона (FIRST)" },
  firstCard: "Симулятор поля FLL", firstCardBody: "Тренируйте Python в стиле SPIKE на 3D-столе BIOGLOW: езда, повороты по гироскопу, линии и миссии.",
};

const kk: Msgs = {
  title: "FLL алаңының симуляторы",
  lead: "SPIKE App 3 стиліндегі Python жазып, «Іске қосу» батырмасын басыңыз да, екі дөңгелекті жаттығу роботының 2026–27 BIOGLOW Robot Game сияқты жасалған 3D үстелде жүргенін көріңіз: 15 миссия, старт аймақтары және қара сызықтар. Тек автономды режим, матч таймері 2:30.",
  honest: "Логиканы жаттықтыруға арналған жеңілдетілген симулятор. Ол нағыз SPIKE микробағдарламасын емес, Python-ның қауіпсіз бөлігін орындайды: моторлар жылдамдыққа бірден жетеді, дөңгелектер тайғанамайды, миссия модельдері — қарапайым блоктар. Мұнда жұмыс істеген кодты өз роботыңызда міндетті түрде тексеріңіз.",
  trademark: "Бейресми жаттығу симуляторы. BIOGLOW™ және FIRST® — FIRST тауар белгілері; миссиялардың орны ашық Robot Game Rulebook бойынша алынған, рұқсатпен қолданылады. LEGO® және SPIKE™ — LEGO Group тауар белгілері. ropros FIRST-пен де, LEGO Group-пен де байланысты емес. Миссия модельдері жеңілдетілген; ұпайлар тек жаттығу үшін.",
  back: "FIRST жолына оралу", ftcSim: "FTC робот симуляторы",
  examplesLabel: "Мысалдан бастау",
  examples: { "drive-back": "Drone Survey-ге барып, қайту", "gyro-turn": "Гироскоппен Flip the Rock-қа бұрылу", "line-follow": "Сызық бойымен жүру, Research Platform көтеру" },
  reviewed: "Мысалдар SPIKE App 3 Python атауларымен салыстырылды; нағыз хабта тексерілмеген.",
  run: "Іске қосу", pause: "Кідірту", resume: "Жалғастыру", reset: "Қалпына келтіру", speed: "Жылдамдық",
  editor: "Python бағдарламасы", editorHint: "Ctrl+Enter кодты іске қосады. Tab төрт бос орын қояды; Esc, сосын Tab — редактордан шығу.",
  console: "Консоль", consoleEmpty: "Әзірге бос. print() осында жазады.",
  state: "Робот күйі", x: "x", y: "y", yaw: "Гироскоп бағыты", encoders: "Мотор позициялары", sensor: "Түс датчигі (E)", reflection: "шағылу",
  status: { ready: "Дайын", running: "Орындалуда", paused: "Кідіртілді", done: "Аяқталды", timeup: "Уақыт бітті: 2:30 матч аяқталды", error: "Қатемен тоқтады" },
  field: "3D жаттығу үстелі",
  fieldDesc: "2000 мм кілемі бар 2362 × 1143 мм үстелдің 3D көрінісі. Робот төменгі сол жақ бұрыштағы сол (қызыл) старт аймағынан бастайды. 01–12 миссиялар ереже бойынша орындарында, 13–15 — үш докта. Қасындағы панельдер осы ақпаратты мәтінмен береді.",
  camera: "Камера", cameras: { broadcast: "Трансляция", driver: "Команда көрінісі", overhead: "Жоғарыдан", follow: "Роботтың артынан", orbit: "Орбита (сүйреу)" }, lite: "Жеңіл графика",
  viewHint: "Камераны айналдыру үшін көріністі сүйреңіз; масштаб — тінтуір дөңгелегі не екі саусақ.",
  files: { label: "Жоба файлдары", add: "Жаңа файл", name: "Файл аты", create: "Қосу", cancel: "Бас тарту", remove: "{0} жою", confirmRemove: "{0} жойылсын ба? Ондағы код жоғалады.", badName: "Кіші латын әріптері, цифрлар және _, алдымен әріп. main және кірістірілген модуль аттары болмайды.", exists: "Бұл атпен файл бар.", max: "{0} файлдан көп емес.", note: "main.py бірінші іске қосылады. Көмекші функцияларды басқа файлдарда ұстап, импорттаңыз: from drive import drive_cm.", at: "{0}, {1}-жол" },
  libs: { title: "Кітапханалар", intro: "Мұнда SPIKE App 3-тің мына модульдері жұмыс істейді (әрқайсысының негізгі бөлігі):", own: "Өз файлдарыңыз да кітапхана: import drive немесе from drive import turn.", items: { hub: "port, motion_sensor (гироскоп), light_matrix, sound", motor: "бір мотор: run, run_for_degrees, relative_position", motor_pair: "шасси: pair, move, move_for_degrees, stop", color_sensor: "color, reflection", color: "түс атаулары, мысалы color.BLACK", runloop: "run, sleep_ms, until", math: "sqrt, sin, cos, pi және басқалары" } },
  touch: { keys: "Код пернелері", indent: "Шегініс", outdent: "Шегіністі алу", hint: "Шегініс пен таңбаларға перне қатарын қолданыңыз. Іске қосу, кідірту және қалпына келтіру — төменгі панельде.", controls: "Симулятор басқаруы", solved: "{1} ішінен {0} орындалды" },
  clock: "Матч таймері", practice: "Жаттығу ұпайлары — ресми есеп емес",
  missionsTitle: "Миссиялар",
  missionsNote: "Әр орындалған миссияға бір жаттығу ұпайы. Орындар Robot Game Rulebook-тағы миссия картасынан алынған, сондықтан жуық. Бонустар, precision tokens, жабдық бонусы және ресми ұпайлар модельденбейді.",
  kinds: { push: "модельді роботтың алдыңғы жағымен итеріңіз", arm: "модель жанында C портындағы қондырманы 90° бұраңыз", avoid: "екі мекенді де қозғамаңыз (соңында тексеріледі)" },
  done: "орындалды", open: "орындалмаған", intact: "әзірге қозғалмаған", touched: "қозғалды",
  dock: { farm: "ферма доғы", mine: "жартас доғы", city: "порт доғы" },
  omitted: "Жеңілдетілген: Lucky Leaves жапырақтары араластырылмайды; Humongous Fungus қосылу бонусы (қарсылас команда керек) және док бонусы есепке алынбайды. 13–15 қай докта тұратынын команда шешеді; мұнда олар әдепкі доктарда.",
  robotTitle: "Жаттығу роботы",
  robotDesc: "Шамамен 20 × 16 см, арасы 112 мм екі 56 мм дөңгелек. A порты — сол дөңгелек моторы, B — оң дөңгелек, C — алдыңғы қондырма, E — алдыңғы жақта төмен қараған түс датчигі. Хаб гироскопы бағытты градустың оннан бір бөлігімен береді, сағат тіліне қарсы — оң.",
  colors: { "-1": "жоқ", "0": "қара", "1": "қызғылт", "2": "күлгін", "3": "көк", "4": "ашық көк", "5": "көгілдір", "6": "жасыл", "7": "сары", "8": "қызғылт сары", "9": "қызыл", "10": "ақ" },
  line: "{0}-жол", importHint: " Алдымен импорттаңыз, мысалы: import motor_pair (немесе from hub import port).",
  errors: {
    unexpected: "Күтпеген «{0}».", expected: "«{0}» күтілді, бірақ «{1}» табылды.", unterminated: "Жабылмаған: {0}.",
    indent: "Артық шегініс.", dedent: "Бұл жолдың шегінісі ешбір сыртқы блокқа сәйкес емес.", expectedIndent: "Қос нүктеден кейін шегіністі блок керек.",
    badTarget: "Тек атқа (немесе үтірмен бөлінген аттарға) мән беруге болады.", unsupported: "«{0}» бұл симуляторда қолдау таппайды.",
    unknownName: "Белгісіз ат «{0}».{1}", unknownModule: "Мұнда «{0}» модулі жоқ. Барлары: hub, motor, motor_pair, color_sensor, color, runloop, math.",
    unknownAttr: "«{0}» ішінде «{1}» жоқ.", notCallable: "{0} шақыруға болмайды.",
    argCount: "{0}() {1} аргумент қабылдайды, {2} емес.", argType: "{0}() функциясының {1}-аргументі {2} болуы керек, {3} емес.", kwarg: "{0}() ішінде «{1}» аргументі жоқ.",
    noMotor: "{0} портында мотор жоқ. Моторлар: A (сол дөңгелек), B (оң дөңгелек), C (қондырма).", noSensor: "{0} портында түс датчигі жоқ. Ол E портында.",
    notPaired: "{0}(): алдымен моторларды біріктіріңіз, мысалы motor_pair.pair(motor_pair.PAIR_1, port.A, port.B).", pairPorts: "Тек дөңгелек моторларын (A және B) біріктіруге болады, {0} мен {1} емес.",
    divZero: "Нөлге бөлу.", stepLimit: "Бағдарлама {0} қадамнан көп орындап, тоқтатылды.", recursion: "Функциялар бірін-бірі {0} деңгейден тереңірек шақырды.",
    awaitOutside: "«await» тек async def функциясының ішінде жұмыс істейді.", notAwaitable: "{0} үшін await қолдануға болмайды.",
    missingAwait: "{0}() алдында await керек (немесе main() үшін runloop.run).", returnOutside: "«return» тек функция ішінде жұмыс істейді.",
    loopOutside: "«{0}» тек цикл ішінде жұмыс істейді.", operands: "«{0}» амалын {1} және {2} үшін қолдануға болмайды.", index: "{0} индексі ауқымнан тыс (ұзындығы {1}).",
    unpack: "Ашу үшін {0} мән керек, {1} алынды.", notIterable: "{0} бойынша цикл жүргізуге болмайды.",
  },
  docsTitle: "Симулятор не түсінеді",
  docs: [
    "Python: шегіністі блоктар, def / async def / await, return, if / elif / else, while, for … in range(…), break, continue, pass, global, lambda, f-жолдар, int / float / str / bool / list / tuple, print, abs, min, max, round, len. Циклдің әр айналымы роботтың 2 мс уақытын алады.",
    "Импорт: from hub import port, motion_sensor, light_matrix, sound; import motor, motor_pair, color_sensor, color, runloop, math.",
    "motor_pair: pair, move(pair, steering, velocity=360), move_for_degrees, move_for_time, move_tank, move_tank_for_degrees, move_tank_for_time, stop. Жылдамдық секундына градуспен (1050-ге дейін), бұру −100…100.",
    "motor (C порты — қондырма): run, stop, run_for_degrees, run_for_time, run_to_relative_position, run_to_absolute_position, relative_position, reset_relative_position, absolute_position, velocity.",
    "motion_sensor.tilt_angles() (yaw, pitch, roll) мәндерін градустың оннан бір бөлігімен қайтарады; reset_yaw(0). color_sensor.color(port.E) color.BLACK … color.WHITE қайтарады; reflection(port.E) — 0–100.",
    "runloop.run(main()) бағдарламаны іске қосады; await runloop.sleep_ms(ms); await runloop.until(функция). Қозғалыс командаларын await арқылы күтуге болады; await болмаса, код әрі қарай жүргенде моторлар жұмысын жалғастырады.",
  ],
  sources: "Дереккөздер",
  sourceLinks: { rgr: "Robot Game Rulebook (FIRST, PDF)", updates: "Challenge Updates (FIRST, PDF)", season: "Маусым материалдары (FIRST)" },
  firstCard: "FLL алаңының симуляторы", firstCardBody: "SPIKE стиліндегі Python-ды 3D BIOGLOW үстелінде жаттықтырыңыз: жүру, гироскоппен бұрылу, сызықтар және миссиялар.",
};

export const fllMessages = defineMessages({ en, ru, kk });

export const FLL_SOURCES = {
  rgr: "https://firstinspires.blob.core.windows.net/fll/challenge/2026-27/fll-challenge-bioglow-rgr.pdf",
  updates: "https://firstinspires.blob.core.windows.net/fll/challenge/2026-27/fll-challenge-bioglow-updates.pdf",
  season: "https://www.firstinspires.org/resources/library/fll/season-materials",
} as const;
