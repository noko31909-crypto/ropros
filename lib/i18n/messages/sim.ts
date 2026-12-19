import { defineMessages } from "@/lib/i18n/config";
import type { ErrCode } from "@/lib/ftc/sim/lang";

type Msgs = {
  title: string; lead: string; honest: string; lessons: string; back: string;
  examplesLabel: string; examples: Record<string, string>;
  run: string; pause: string; resume: string; reset: string; speed: string;
  mode: string; auto: string; teleop: string; drive: string; tank: string; mecanum: string; timeLimit: string;
  robot: string; wheel: string; ticks: string; rpm: string;
  editor: string; editorHint: string; telemetry: string; telemetryEmpty: string;
  state: string; x: string; y: string; heading: string; time: string; encoders: string;
  status: Record<"ready" | "running" | "paused" | "done" | "timeup" | "error", string>;
  field: string; fieldDesc: string; keys: string; gamepadOn: string;
  touch: { title: string; hint: string; drive: string; turn: string; launch: string; intake: string };
  trademark: string; camera: string; cameras: Record<"driverRed" | "driverBlue" | "overhead" | "follow" | "orbit" | "broadcast", string>;
  lite: string; matchAuto: string; phase: Record<"auto" | "teleop", string>; clock: string; viewHint: string;
  fieldState: string; practice: string; held: string; intake: string; on: string; off: string; launcher: string;
  hive: Record<"red" | "blue", string>; upFar: string; upNear: string; toFlip: string; flowers: string; tags: string;
  line: string; errors: Record<ErrCode, string>;
  docsTitle: string; docs: string[]; tryIt: string; cardBody: string;
};

const en: Msgs = {
  title: "FTC robot simulator",
  lead: "Write OpMode code in Java style, press Run and drive a robot in a 3D practice arena modelled on the 2026–27 BIOBUZZ field: the HIVE, the FLOWERS, POLLEN and NECTAR. Encoders, the IMU and telemetry behave like the ones in the Level 3 lessons.",
  honest: "A simplified simulator for practising logic. It is not the FTC SDK: the physics are idealised (no battery sag, no wheel slip) and real robots need tuning. Code that works here still has to be tested on your robot.",
  lessons: "Level 3: programming lessons", back: "Back to FTC Academy",
  examplesLabel: "Start from an example",
  examples: { "encoder-drive": "Drive 60 cm with encoders", "imu-turn": "Turn 90° with the IMU", square: "Drive a square", "p-turn": "P-controller turn", "mecanum-strafe": "Mecanum strafe (timed)", "auto-launch": "Auto: aim and launch two POLLEN", "teleop-tank": "TeleOp: arcade drive", "teleop-mecanum": "TeleOp: mecanum drive" },
  run: "Run", pause: "Pause", resume: "Resume", reset: "Reset", speed: "Speed",
  mode: "OpMode", auto: "Autonomous", teleop: "TeleOp", drive: "Drivetrain", tank: "Tank (2 motors)", mecanum: "Mecanum (4 motors)", timeLimit: "Time limit, s",
  robot: "Robot", wheel: "Wheel diameter, mm", ticks: "Encoder ticks per wheel turn", rpm: "Wheel max RPM",
  editor: "OpMode code (the body of runOpMode)", editorHint: "Ctrl+Enter runs the code. Tab inserts two spaces; Esc then Tab leaves the editor.",
  telemetry: "Telemetry", telemetryEmpty: "Nothing yet. Call telemetry.update() to show your addData lines.",
  state: "Robot state", x: "x", y: "y", heading: "Yaw", time: "Time", encoders: "Encoders",
  status: { ready: "Ready", running: "Running", paused: "Paused", done: "Finished", timeup: "Time is up: the OpMode was stopped", error: "Stopped with an error" },
  field: "3D practice arena", fieldDesc: "A 3D view of a 144 × 144 in field (6 × 6 tiles) with the HIVE in the centre, four FLOWERS at the walls and the red and blue loading zones. The red robot starts on the red (left) side. The panels next to the view list the same information as text.",
  keys: "TeleOp: click the field, then W/S or ↑/↓ = drive, A/D or ←/→ = strafe (turn on a tank robot), Q/E = rotate, Space = launch (right trigger), F = intake on/off (A button), 1–4 = A/B/X/Y. A gamepad also works: left stick drive, right stick turn, RT launch, A intake.",
  gamepadOn: "Gamepad connected",
  touch: { title: "Touch gamepad", hint: "Left stick drives, right stick turns. Hold Launch to shoot; A switches the intake.", drive: "Left stick: drive", turn: "Right stick: turn", launch: "Launch", intake: "A: intake" },
  trademark: "Unofficial practice simulator. BIOBUZZ™ and FIRST® are trademarks of FIRST; field elements are approximations from the public Competition Manual (TU14), used with permission. Physics are simplified. ropros is not affiliated with FIRST.",
  camera: "Camera", cameras: { driverRed: "Red driver station", driverBlue: "Blue driver station", overhead: "Overhead", follow: "Follow the robot", orbit: "Orbit (drag)", broadcast: "Broadcast" },
  lite: "Lite graphics", matchAuto: "Start with a 0:30 autonomous period (hands off), then 2:00 TeleOp", phase: { auto: "Autonomous", teleop: "TeleOp" }, clock: "Clock",
  viewHint: "Drag the view to orbit, scroll or pinch to zoom.",
  fieldState: "Field", practice: "Practice points — not official scoring", held: "Balls held", intake: "Intake", on: "on", off: "off", launcher: "Launcher power",
  hive: { red: "Red HIVE", blue: "Blue HIVE" }, upFar: "upper CELL on the far side", upNear: "upper CELL on the audience side", toFlip: "{0} of {1} balls until it flips (simplified)",
  flowers: "POLLEN stacked in the FLOWERS", tags: "AprilTags 30–45 sit under the CELLS. Their patterns here are illustrative, not the official tag codes.",
  line: "Line {0}",
  errors: {
    unexpected: "Unexpected “{0}”.", expected: "Expected “{0}” but found “{1}”.", unterminated: "Unclosed {0}.",
    notStatement: "Not a statement: a line must call a method, assign a variable or declare one.",
    unknownName: "Unknown name “{0}”. Declare the variable first or check the spelling.",
    unknownDevice: "This robot has no device “{0}”. Its devices are: {1}.",
    redeclared: "“{0}” is already declared.", unknownMethod: "Unknown method “{0}”. See the list of supported methods below.",
    argCount: "{0} takes {1} argument(s), not {2}.", argType: "Argument {1} of {0} must be {2}, not {3}.",
    condition: "A condition must be true or false (boolean), not {0}.",
    lossy: "Possible lossy conversion from {0} to {1}: cast it, for example (int) value.",
    assignType: "A {0} value cannot be stored in a {1}.", operands: "“{0}” cannot be used with {1} {2}.",
    voidValue: "This method returns nothing, so it cannot be used as a value.",
    divZero: "Integer division by zero.", stepLimit: "The program ran more than {0} statements and was stopped.",
    breakOutside: "“{0}” can only be used inside a loop.",
  },
  docsTitle: "What the simulator understands",
  docs: [
    "Variables: int, double, boolean, String; = += -= *= /= ++ --; casts like (int) x. int / int drops the fraction, as in Java.",
    "Control: if / else, while, for, break, continue. Each loop pass takes 10 ms of robot time; sleep(ms) waits.",
    "Motors: leftDrive, rightDrive (tank) or frontLeft, frontRight, backLeft, backRight (mecanum), or DcMotor m = hardwareMap.get(DcMotor.class, \"leftDrive\");",
    "Motor methods: setPower, getPower, setMode(DcMotor.RunMode.…), setTargetPosition, getTargetPosition, getCurrentPosition, isBusy, setDirection(DcMotor.Direction.REVERSE). In this simulator positive power rolls every wheel forward.",
    "IMU: imu.resetYaw(), imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES). Yaw is positive counter-clockwise.",
    "Also: opModeIsActive(), waitForStart(), getRuntime(), telemetry.addData / addLine / update, Math.*, Range.clip, gamepad1.left_stick_y and other sticks, triggers and buttons.",
    "Game parts (simulator only): intake.setPower(x) runs the intake (it holds up to 3 balls, simplified), launcher.setPower(x) sets the launch speed, launcher.fire() launches one held ball on a ballistic arc. The red robot starts with 2 preloaded POLLEN.",
  ],
  tryIt: "Try it in the simulator",
  cardBody: "Write Java-style OpMode code and watch a robot drive with encoders, the IMU and telemetry.",
};

const ru: Msgs = {
  title: "Симулятор робота FTC",
  lead: "Напишите код OpMode в стиле Java, нажмите «Запустить» и управляйте роботом на 3D-арене по мотивам поля BIOBUZZ 2026–27: HIVE, FLOWERS, POLLEN и NECTAR. Энкодеры, IMU и телеметрия работают как в уроках уровня 3.",
  honest: "Упрощённый симулятор для тренировки логики. Это не FTC SDK: физика идеализирована (без просадки аккумулятора и проскальзывания колёс), а настоящего робота всё равно нужно настраивать. Код, который работает здесь, обязательно проверьте на своём роботе.",
  lessons: "Уровень 3: уроки программирования", back: "Назад в FTC Academy",
  examplesLabel: "Начать с примера",
  examples: { "encoder-drive": "Проехать 60 см по энкодерам", "imu-turn": "Поворот на 90° по IMU", square: "Проехать квадрат", "p-turn": "Поворот с P-регулятором", "mecanum-strafe": "Мекканум: движение боком (по времени)", "auto-launch": "Автономка: прицелиться и запустить два POLLEN", "teleop-tank": "TeleOp: аркадное управление", "teleop-mecanum": "TeleOp: мекканум" },
  run: "Запустить", pause: "Пауза", resume: "Продолжить", reset: "Сброс", speed: "Скорость",
  mode: "OpMode", auto: "Автономный", teleop: "TeleOp", drive: "Шасси", tank: "Танковое (2 мотора)", mecanum: "Мекканум (4 мотора)", timeLimit: "Лимит времени, с",
  robot: "Робот", wheel: "Диаметр колеса, мм", ticks: "Тиков энкодера на оборот колеса", rpm: "Макс. обороты колеса, об/мин",
  editor: "Код OpMode (тело runOpMode)", editorHint: "Ctrl+Enter запускает код. Tab вставляет два пробела; Esc, затем Tab — выйти из редактора.",
  telemetry: "Телеметрия", telemetryEmpty: "Пока пусто. Вызовите telemetry.update(), чтобы показать строки addData.",
  state: "Состояние робота", x: "x", y: "y", heading: "Рыскание (yaw)", time: "Время", encoders: "Энкодеры",
  status: { ready: "Готов", running: "Работает", paused: "Пауза", done: "Завершено", timeup: "Время вышло: OpMode остановлен", error: "Остановлено с ошибкой" },
  field: "3D-арена для тренировки", fieldDesc: "3D-вид поля 144 × 144 дюйма (6 × 6 плиток): HIVE в центре, четыре FLOWERS у стен, красная и синяя зоны загрузки. Красный робот стартует с красной (левой) стороны. Панели рядом повторяют то же самое текстом.",
  keys: "TeleOp: нажмите на поле, затем W/S или ↑/↓ — ехать, A/D или ←/→ — вбок (на танковом шасси — поворот), Q/E — разворот, Пробел — выстрел (правый триггер), F — захват вкл/выкл (кнопка A), 1–4 — A/B/X/Y. Геймпад тоже работает: левый стик — езда, правый — поворот, RT — выстрел, A — захват.",
  gamepadOn: "Геймпад подключён",
  touch: { title: "Сенсорный геймпад", hint: "Левый стик — езда, правый — поворот. Держите «Выстрел», чтобы стрелять; A включает захват.", drive: "Левый стик: езда", turn: "Правый стик: поворот", launch: "Выстрел", intake: "A: захват" },
  trademark: "Неофициальный тренировочный симулятор. BIOBUZZ™ и FIRST® — товарные знаки FIRST; элементы поля — приближения по открытому Competition Manual (TU14), используются с разрешения. Физика упрощена. ropros не связан с FIRST.",
  camera: "Камера", cameras: { driverRed: "Красная станция пилота", driverBlue: "Синяя станция пилота", overhead: "Сверху", follow: "За роботом", orbit: "Облёт (перетаскивание)", broadcast: "Трансляция" },
  lite: "Облегчённая графика", matchAuto: "Начать с автономного периода 0:30 (руки прочь), затем TeleOp 2:00", phase: { auto: "Автономный период", teleop: "TeleOp" }, clock: "Время",
  viewHint: "Перетаскивайте вид, чтобы облететь поле; колесо мыши или щипок — масштаб.",
  fieldState: "Поле", practice: "Тренировочные очки — не официальный подсчёт", held: "Мячей в роботе", intake: "Захват", on: "вкл", off: "выкл", launcher: "Мощность пускателя",
  hive: { red: "Красный HIVE", blue: "Синий HIVE" }, upFar: "верхняя CELL на дальней стороне", upNear: "верхняя CELL на стороне зрителей", toFlip: "{0} из {1} мячей до переворота (упрощённо)",
  flowers: "POLLEN внутри FLOWERS", tags: "AprilTag 30–45 находятся под CELLS. Узоры здесь условные, это не официальные коды меток.",
  line: "Строка {0}",
  errors: {
    unexpected: "Неожиданный символ «{0}».", expected: "Ожидалось «{0}», а найдено «{1}».", unterminated: "Не закрыт {0}.",
    notStatement: "Это не оператор: строка должна вызывать метод, присваивать или объявлять переменную.",
    unknownName: "Неизвестное имя «{0}». Сначала объявите переменную или проверьте написание.",
    unknownDevice: "У этого робота нет устройства «{0}». Его устройства: {1}.",
    redeclared: "«{0}» уже объявлена.", unknownMethod: "Неизвестный метод «{0}». Список поддерживаемых методов ниже.",
    argCount: "{0} принимает аргументов: {1}, а не {2}.", argType: "Аргумент {1} метода {0} должен быть {2}, а не {3}.",
    condition: "Условие должно быть true или false (boolean), а не {0}.",
    lossy: "Возможная потеря точности при переводе {0} в {1}: используйте приведение, например (int) value.",
    assignType: "Значение {0} нельзя сохранить в {1}.", operands: "«{0}» нельзя применить к {1} {2}.",
    voidValue: "Этот метод ничего не возвращает, его нельзя использовать как значение.",
    divZero: "Целочисленное деление на ноль.", stepLimit: "Программа выполнила больше {0} операторов и была остановлена.",
    breakOutside: "«{0}» можно использовать только внутри цикла.",
  },
  docsTitle: "Что понимает симулятор",
  docs: [
    "Переменные: int, double, boolean, String; = += -= *= /= ++ --; приведение типов, например (int) x. int / int отбрасывает дробную часть, как в Java.",
    "Управление: if / else, while, for, break, continue. Каждый проход цикла занимает 10 мс времени робота; sleep(ms) ждёт.",
    "Моторы: leftDrive, rightDrive (танковое шасси) или frontLeft, frontRight, backLeft, backRight (мекканум), либо DcMotor m = hardwareMap.get(DcMotor.class, \"leftDrive\");",
    "Методы моторов: setPower, getPower, setMode(DcMotor.RunMode.…), setTargetPosition, getTargetPosition, getCurrentPosition, isBusy, setDirection(DcMotor.Direction.REVERSE). В этом симуляторе положительная мощность крутит каждое колесо вперёд.",
    "IMU: imu.resetYaw(), imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES). Рыскание положительно против часовой стрелки.",
    "Ещё: opModeIsActive(), waitForStart(), getRuntime(), telemetry.addData / addLine / update, Math.*, Range.clip, gamepad1.left_stick_y и другие стики, триггеры и кнопки.",
    "Игровые механизмы (только в симуляторе): intake.setPower(x) включает захват (держит до 3 мячей, упрощённо), launcher.setPower(x) задаёт скорость выстрела, launcher.fire() запускает один мяч по баллистической дуге. Красный робот стартует с 2 POLLEN внутри.",
  ],
  tryIt: "Попробовать в симуляторе",
  cardBody: "Пишите код OpMode в стиле Java и смотрите, как робот едет с энкодерами, IMU и телеметрией.",
};

const kk: Msgs = {
  title: "FTC робот симуляторы",
  lead: "OpMode кодын Java стилінде жазып, «Іске қосу» батырмасын басыңыз да, BIOBUZZ 2026–27 алаңы негізіндегі 3D аренада роботты басқарыңыз: HIVE, FLOWERS, POLLEN және NECTAR. Энкодерлер, IMU және телеметрия 3-деңгей сабақтарындағыдай жұмыс істейді.",
  honest: "Логиканы жаттықтыруға арналған жеңілдетілген симулятор. Бұл FTC SDK емес: физика идеалдандырылған (аккумулятор кернеуі түспейді, дөңгелек тайғанамайды), ал нақты роботты бәрібір баптау керек. Мұнда жұмыс істейтін кодты өз роботыңызда міндетті түрде тексеріңіз.",
  lessons: "3-деңгей: бағдарламалау сабақтары", back: "FTC Academy-ге оралу",
  examplesLabel: "Мысалдан бастау",
  examples: { "encoder-drive": "Энкодермен 60 см жүру", "imu-turn": "IMU арқылы 90° бұрылу", square: "Шаршы бойымен жүру", "p-turn": "P-реттегішпен бұрылу", "mecanum-strafe": "Меканум: бүйірмен жүру (уақыт бойынша)", "auto-launch": "Автономия: көздеп, екі POLLEN ату", "teleop-tank": "TeleOp: аркадалық басқару", "teleop-mecanum": "TeleOp: меканум" },
  run: "Іске қосу", pause: "Кідірту", resume: "Жалғастыру", reset: "Қайта бастау", speed: "Жылдамдық",
  mode: "OpMode", auto: "Автономды", teleop: "TeleOp", drive: "Шасси", tank: "Танк (2 мотор)", mecanum: "Меканум (4 мотор)", timeLimit: "Уақыт шегі, с",
  robot: "Робот", wheel: "Дөңгелек диаметрі, мм", ticks: "Дөңгелектің бір айналымына энкодер тиктері", rpm: "Дөңгелектің ең көп айналымы, айн/мин",
  editor: "OpMode коды (runOpMode денесі)", editorHint: "Ctrl+Enter кодты іске қосады. Tab екі бос орын қояды; Esc, содан кейін Tab — редактордан шығу.",
  telemetry: "Телеметрия", telemetryEmpty: "Әзірге бос. addData жолдарын көрсету үшін telemetry.update() шақырыңыз.",
  state: "Робот күйі", x: "x", y: "y", heading: "Бұрылыс (yaw)", time: "Уақыт", encoders: "Энкодерлер",
  status: { ready: "Дайын", running: "Жұмыс істеп тұр", paused: "Кідіртілді", done: "Аяқталды", timeup: "Уақыт бітті: OpMode тоқтатылды", error: "Қатемен тоқтады" },
  field: "Жаттығуға арналған 3D арена", fieldDesc: "144 × 144 дюйм алаңның 3D көрінісі (6 × 6 тақтайша): ортада HIVE, қабырғаларда төрт FLOWERS, қызыл және көк жүктеу аймақтары. Қызыл робот қызыл (сол) жақтан бастайды. Жанындағы панельдер дәл осыны мәтінмен көрсетеді.",
  keys: "TeleOp: алаңды басыңыз, содан кейін W/S немесе ↑/↓ — жүру, A/D немесе ←/→ — бүйірге (танкте — бұрылу), Q/E — айналу, Бос орын — ату (оң триггер), F — қармауышты қосу/өшіру (A батырмасы), 1–4 — A/B/X/Y. Геймпад та жұмыс істейді: сол стик — жүру, оң стик — бұрылу, RT — ату, A — қармауыш.",
  gamepadOn: "Геймпад қосылды",
  touch: { title: "Сенсорлы геймпад", hint: "Сол стик — жүру, оң стик — бұрылу. Ату үшін «Ату» батырмасын басып тұрыңыз; A қармауышты қосады.", drive: "Сол стик: жүру", turn: "Оң стик: бұрылу", launch: "Ату", intake: "A: қармауыш" },
  trademark: "Ресми емес жаттығу симуляторы. BIOBUZZ™ және FIRST® — FIRST тауар белгілері; алаң элементтері ашық Competition Manual (TU14) бойынша жуықтаулар, рұқсатпен пайдаланылады. Физика жеңілдетілген. ropros FIRST-пен байланысты емес.",
  camera: "Камера", cameras: { driverRed: "Қызыл жүргізуші орны", driverBlue: "Көк жүргізуші орны", overhead: "Жоғарыдан", follow: "Роботтың артынан", orbit: "Айналу (сүйреу)", broadcast: "Трансляция" },
  lite: "Жеңіл графика", matchAuto: "0:30 автономды кезеңнен бастау (қол тигізбей), содан кейін 2:00 TeleOp", phase: { auto: "Автономды кезең", teleop: "TeleOp" }, clock: "Уақыт",
  viewHint: "Алаңды айналдыру үшін көріністі сүйреңіз; масштаб — тінтуір дөңгелегі немесе екі саусақ.",
  fieldState: "Алаң", practice: "Жаттығу ұпайлары — ресми есеп емес", held: "Роботтағы доптар", intake: "Қармауыш", on: "қосулы", off: "өшірулі", launcher: "Атқыш қуаты",
  hive: { red: "Қызыл HIVE", blue: "Көк HIVE" }, upFar: "жоғарғы CELL алыс жақта", upNear: "жоғарғы CELL көрермендер жағында", toFlip: "аударылғанға дейін {1} доптың {0} (жеңілдетілген)",
  flowers: "FLOWERS ішіндегі POLLEN", tags: "AprilTag 30–45 CELLS астында орналасқан. Мұндағы өрнектер шартты, ресми белгі кодтары емес.",
  line: "{0}-жол",
  errors: {
    unexpected: "Күтпеген «{0}».", expected: "«{0}» күтілді, бірақ «{1}» табылды.", unterminated: "{0} жабылмаған.",
    notStatement: "Бұл оператор емес: жол әдісті шақыруы, айнымалыға мән беруі немесе оны жариялауы керек.",
    unknownName: "Белгісіз атау «{0}». Алдымен айнымалыны жариялаңыз немесе жазылуын тексеріңіз.",
    unknownDevice: "Бұл роботта «{0}» құрылғысы жоқ. Оның құрылғылары: {1}.",
    redeclared: "«{0}» бұрын жарияланған.", unknownMethod: "Белгісіз әдіс «{0}». Қолдау көрсетілетін әдістер тізімі төменде.",
    argCount: "{0} аргумент саны: {1}, ал {2} емес.", argType: "{0} әдісінің {1}-аргументі {3} емес, {2} болуы керек.",
    condition: "Шарт {0} емес, true не false (boolean) болуы керек.",
    lossy: "{0} түрінен {1} түріне ауыстырғанда дәлдік жоғалуы мүмкін: түрлендіріңіз, мысалы (int) value.",
    assignType: "{0} мәнін {1} ішінде сақтауға болмайды.", operands: "«{0}» амалын {1} {2} үшін қолдануға болмайды.",
    voidValue: "Бұл әдіс ештеңе қайтармайды, сондықтан оны мән ретінде қолдануға болмайды.",
    divZero: "Бүтін санды нөлге бөлу.", stepLimit: "Бағдарлама {0} оператордан көп орындап, тоқтатылды.",
    breakOutside: "«{0}» тек цикл ішінде қолданылады.",
  },
  docsTitle: "Симулятор не түсінеді",
  docs: [
    "Айнымалылар: int, double, boolean, String; = += -= *= /= ++ --; түрлендіру, мысалы (int) x. int / int бөлшек бөлігін тастайды, Java-дағыдай.",
    "Басқару: if / else, while, for, break, continue. Циклдің әр өтуі робот уақытының 10 мс алады; sleep(ms) күтеді.",
    "Моторлар: leftDrive, rightDrive (танк) немесе frontLeft, frontRight, backLeft, backRight (меканум), не болмаса DcMotor m = hardwareMap.get(DcMotor.class, \"leftDrive\");",
    "Мотор әдістері: setPower, getPower, setMode(DcMotor.RunMode.…), setTargetPosition, getTargetPosition, getCurrentPosition, isBusy, setDirection(DcMotor.Direction.REVERSE). Бұл симуляторда оң қуат әр дөңгелекті алға айналдырады.",
    "IMU: imu.resetYaw(), imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES). Yaw сағат тіліне қарсы оң.",
    "Тағы: opModeIsActive(), waitForStart(), getRuntime(), telemetry.addData / addLine / update, Math.*, Range.clip, gamepad1.left_stick_y және басқа стиктер, триггерлер мен батырмалар.",
    "Ойын механизмдері (тек симуляторда): intake.setPower(x) қармауышты қосады (3 допқа дейін ұстайды, жеңілдетілген), launcher.setPower(x) ату жылдамдығын береді, launcher.fire() бір допты баллистикалық доғамен атады. Қызыл робот ішінде 2 POLLEN-мен бастайды.",
  ],
  tryIt: "Симуляторда байқап көру",
  cardBody: "Java стиліндегі OpMode кодын жазып, роботтың энкодер, IMU және телеметриямен жүргенін көріңіз.",
};

export const simMessages = defineMessages({ en, ru, kk });
