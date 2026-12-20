/**
 * Switch Lab: short lessons and "what happens?" questions, one skill at a time. Every wrong option carries the
 * misconception behind it, so the feedback explains the mistake instead of only marking it. Imports only basics.ts, so
 * tests and scripts can load it without dependencies. tests/lab.test.ts checks the shape and the guides each skill unlocks.
 */
import { BASIC_SKILLS } from "./basics.ts";

export type L = { en: string; ru: string; kk: string };
export type LabOption = { text: L; ok?: true; why: L };
export type LabQuestion = { id: string; prompt: L; code?: string; options: LabOption[] };
export type LabWidget = "ohm" | "pwm" | "divider" | "uno" | "breadboard" | "colors";
export type LabLesson = { id: string; title: L; body: L; widget?: LabWidget; link?: { href: string; label: L } };
/** `basics`: the Arduino and parts skills shown first, under their own heading on the skill board. */
export type LabSkill = { id: string; icon: string; basics?: true; title: L; tagline: L; lessons: LabLesson[]; questions: LabQuestion[]; unlocks: string[] };

const l = (en: string, ru: string, kk: string): L => ({ en, ru, kk });
const ok = (text: L, why: L): LabOption => ({ text, ok: true, why });
const no = (text: L, why: L): LabOption => ({ text, why });

const CORE_SKILLS: readonly LabSkill[] = [
  {
    id: "current", icon: "Zap",
    title: l("Voltage, current, resistance", "Напряжение, ток, сопротивление", "Кернеу, ток, кедергі"),
    tagline: l("The three numbers behind every circuit.", "Три числа, на которых держится любая схема.", "Кез келген сызбаның негізіндегі үш сан."),
    lessons: [
      { id: "push", title: l("Voltage is the push", "Напряжение — это напор", "Кернеу — итеруші күш"),
        body: l("Voltage, in volts (V), is the push that moves charge. An Arduino Uno pin gives 5 V; ESP32 and Raspberry Pi pins give 3.3 V.",
          "Напряжение в вольтах (В) — это напор, который двигает заряд. Пин Arduino Uno даёт 5 В, пины ESP32 и Raspberry Pi — 3,3 В.",
          "Кернеу (вольт, В) зарядты қозғайтын итеруші күш. Arduino Uno пині 5 В береді, ESP32 мен Raspberry Pi пиндері 3,3 В береді.") },
      { id: "flow", title: l("Current is the flow", "Ток — это поток", "Ток — ағын"),
        body: l("Current, in amps (A), is how much charge flows. Parts burn out from too much current. An Arduino pin is happy at about 20 mA.",
          "Ток в амперах (А) показывает, сколько заряда течёт. Детали сгорают от слишком большого тока. Пину Arduino комфортно примерно 20 мА.",
          "Ток (ампер, А) қанша заряд ағатынын көрсетеді. Тым көп ток бөлшектерді күйдіреді. Arduino пиніне шамамен 20 мА қалыпты.") },
      { id: "resist", title: l("Resistance limits the flow", "Сопротивление ограничивает поток", "Кедергі ағынды шектейді"), widget: "ohm",
        body: l("Resistance, in ohms (Ω), holds current back. At the same voltage, more resistance means less current. Drag the sliders to feel it.",
          "Сопротивление в омах (Ом) сдерживает ток. При том же напряжении больше сопротивление — меньше ток. Подвигайте ползунки.",
          "Кедергі (Ом) токты тежейді. Кернеу бірдей болса, кедергі көп болған сайын ток азаяды. Сырғытпаларды жылжытып көріңіз.") },
    ],
    questions: [
      { id: "resistor-role", prompt: l("What does a resistor do in a circuit?", "Что делает резистор в схеме?", "Резистор сызбада не істейді?"), options: [
        ok(l("Limits the current", "Ограничивает ток", "Токты шектейді"), l("Right: it turns some energy into heat, so less current flows.", "Верно: часть энергии уходит в тепло, и ток становится меньше.", "Дұрыс: энергияның бір бөлігі жылуға айналады, ток азаяды.")),
        no(l("Stores energy for later", "Запасает энергию на потом", "Энергияны кейінге сақтайды"), l("That is a capacitor or a battery. A resistor stores nothing.", "Это делает конденсатор или батарея. Резистор ничего не запасает.", "Мұны конденсатор не батарея істейді. Резистор ештеңе сақтамайды.")),
        no(l("Raises the voltage", "Повышает напряжение", "Кернеуді арттырады"), l("A resistor can only drop voltage, never raise it.", "Резистор может только снижать напряжение, но не повышать.", "Резистор кернеуді тек төмендетеді, ешқашан арттырмайды.")),
      ] },
      { id: "amp-unit", prompt: l("Which unit measures current?", "В чём измеряют ток?", "Ток неменен өлшенеді?"), options: [
        ok(l("Amps (A)", "Амперы (А)", "Ампер (А)"), l("Yes. Small currents are in milliamps: 20 mA = 0.02 A.", "Да. Малые токи пишут в миллиамперах: 20 мА = 0,02 А.", "Иә. Кіші токтар миллиампермен жазылады: 20 мА = 0,02 А.")),
        no(l("Volts (V)", "Вольты (В)", "Вольт (В)"), l("Volts measure the push (voltage), not the flow.", "Вольты измеряют напор (напряжение), а не поток.", "Вольт итеруші күшті (кернеуді) өлшейді, ағынды емес.")),
        no(l("Ohms (Ω)", "Омы (Ом)", "Ом"), l("Ohms measure resistance.", "Омы измеряют сопротивление.", "Ом кедергіні өлшейді.")),
      ] },
      { id: "pin-current", prompt: l("An Arduino pin can comfortably supply about…", "Пин Arduino спокойно отдаёт примерно…", "Arduino пині шамамен қанша ток бере алады?"), options: [
        ok(l("20 mA", "20 мА", "20 мА"), l("Right. 40 mA is the absolute maximum, so stay well under it.", "Верно. 40 мА — абсолютный максимум, держитесь заметно ниже.", "Дұрыс. 40 мА — шекті мән, одан едәуір төмен ұстаңыз.")),
        no(l("2 A", "2 А", "2 А"), l("That would destroy the pin. Big loads like motors need a driver.", "Это сожжёт пин. Мощным нагрузкам вроде моторов нужен драйвер.", "Бұл пинді күйдіреді. Мотор сияқты үлкен жүктемеге драйвер керек.")),
        no(l("20 µA", "20 мкА", "20 мкА"), l("Far too little: an LED alone wants about 10–20 mA.", "Слишком мало: одному светодиоду нужно около 10–20 мА.", "Тым аз: бір жарықдиодқа 10–20 мА шамасы керек.")),
      ] },
      { id: "double-r", prompt: l("Same voltage, you double the resistance. The current…", "Напряжение то же, сопротивление удвоили. Ток…", "Кернеу сол, кедергі екі есе артты. Ток…"), options: [
        ok(l("Halves", "уменьшится вдвое", "екі есе азаяды"), l("Yes: I = V / R, so twice the R gives half the I.", "Да: I = V / R, вдвое больше R — вдвое меньше I.", "Иә: I = V / R, R екі есе артса, I екі есе азаяды.")),
        no(l("Doubles", "удвоится", "екі есе артады"), l("More resistance always means less current at the same voltage.", "Больше сопротивление — всегда меньше ток при том же напряжении.", "Кернеу бірдей болса, кедергі көп болған сайын ток әрқашан аз.")),
        no(l("Stays the same", "не изменится", "өзгермейді"), l("Current depends on resistance: I = V / R.", "Ток зависит от сопротивления: I = V / R.", "Ток кедергіге тәуелді: I = V / R.")),
      ] },
      { id: "pi-volts", prompt: l("A Raspberry Pi GPIO pin works at…", "Пин GPIO у Raspberry Pi работает на…", "Raspberry Pi GPIO пині қандай кернеуде жұмыс істейді?"), options: [
        ok(l("3.3 V", "3,3 В", "3,3 В"), l("Right, and its inputs are not 5 V tolerant.", "Верно, и его входы не выдерживают 5 В.", "Дұрыс, оның кірістері 5 В-ты көтермейді.")),
        no(l("5 V", "5 В", "5 В"), l("5 V on a Pi GPIO pin can damage the chip. The 5 V header pins are power only.", "5 В на GPIO Pi может повредить чип. Пины 5 В на гребёнке — только питание.", "Pi GPIO-ға 5 В чипті бүлдіруі мүмкін. 5 В пиндері тек қоректендіру үшін.")),
        no(l("12 V", "12 В", "12 В"), l("No logic pin on these boards takes 12 V.", "Ни один логический пин этих плат не рассчитан на 12 В.", "Бұл тақталардың ешбір логикалық пині 12 В-қа арналмаған.")),
      ] },
      { id: "loop", prompt: l("What lets current flow at all?", "Что вообще позволяет току течь?", "Токтың ағуына не мүмкіндік береді?"), options: [
        ok(l("A full loop back to GND", "Замкнутая цепь обратно к GND", "GND-ға қайтатын тұйық тізбек"), l("Current needs a loop: out of the pin, through the parts, back to GND.", "Току нужен контур: из пина, через детали и обратно в GND.", "Токқа тұйық жол керек: пиннен, бөлшектер арқылы, GND-ға қайта.")),
        no(l("A longer wire", "Провод подлиннее", "Ұзынырақ сым"), l("Length does not close a circuit; an open loop carries no current.", "Длина не замыкает цепь: в разомкнутой цепи тока нет.", "Ұзындық тізбекті тұйықтамайды: ажыраған тізбекте ток жоқ.")),
        no(l("A second LED", "Второй светодиод", "Екінші жарықдиод"), l("More parts in an open loop still carry nothing.", "Сколько деталей ни добавь, в разомкнутой цепи тока не будет.", "Ажыраған тізбекке бөлшек қоссаңыз да, ток жүрмейді.")),
      ] },
    ],
    unlocks: ["arduino-voltmeter", "battery-18650-checker"],
  },
  {
    id: "ohms-law", icon: "Calculator",
    title: l("Ohm's law and LEDs", "Закон Ома и светодиоды", "Ом заңы және жарықдиодтар"),
    tagline: l("Pick the right resistor every time.", "Подбирайте резистор без угадывания.", "Резисторды әрдайым дұрыс таңдаңыз."),
    lessons: [
      { id: "vir", title: l("V = I × R", "V = I × R", "V = I × R"), widget: "ohm",
        body: l("Know two, get the third. 5 V across 250 Ω gives 5 / 250 = 0.02 A, which is 20 mA.",
          "Знаете два — найдёте третье. 5 В на 250 Ом дают 5 / 250 = 0,02 А, то есть 20 мА.",
          "Екеуін білсеңіз, үшіншісін табасыз. 250 Ом-дағы 5 В: 5 / 250 = 0,02 А, яғни 20 мА.") },
      { id: "led-r", title: l("The LED resistor", "Резистор для светодиода", "Жарықдиод резисторы"),
        body: l("An LED drops about 2 V (red) to 3 V (blue, white). The resistor takes the rest: (5 − 2) V / 0.015 A = 200 Ω, so use the common 220 Ω.",
          "Светодиод забирает около 2 В (красный) или 3 В (синий, белый). Остальное — на резисторе: (5 − 2) В / 0,015 А = 200 Ом, берём ближайший 220 Ом.",
          "Жарықдиод шамамен 2 В (қызыл) не 3 В (көк, ақ) алады. Қалғаны резисторға: (5 − 2) В / 0,015 А = 200 Ом, сондықтан 220 Ом аламыз.") },
      { id: "polarity", title: l("LEDs have a direction", "У светодиода есть полярность", "Жарықдиодтың полярлығы бар"),
        body: l("The long leg (anode) faces +; the short leg by the flat edge (cathode) goes to GND. Backwards, it simply stays dark.",
          "Длинная ножка (анод) — к плюсу, короткая у плоского края (катод) — к GND. Наоборот он просто не горит.",
          "Ұзын аяғы (анод) плюсқа, жалпақ жиегіндегі қысқа аяғы (катод) GND-ға. Керісінше қосылса, жай ғана жанбайды.") },
    ],
    questions: [
      { id: "pick-r", prompt: l("Red LED (2 V) on a 5 V pin, aiming for about 15 mA. Which resistor?", "Красный светодиод (2 В) на пине 5 В, нужен ток около 15 мА. Какой резистор?", "Қызыл жарықдиод (2 В) 5 В пинде, шамамен 15 мА керек. Қай резистор?"), options: [
        ok(l("220 Ω", "220 Ом", "220 Ом"), l("(5 − 2) / 0.015 = 200 Ω; 220 Ω is the nearest common value.", "(5 − 2) / 0,015 = 200 Ом; 220 Ом — ближайший стандартный номинал.", "(5 − 2) / 0,015 = 200 Ом; 220 Ом — ең жақын стандартты мән.")),
        no(l("22 Ω", "22 Ом", "22 Ом"), l("Too small: about 136 mA would flow and the LED and pin would burn.", "Слишком мало: пойдёт около 136 мА, сгорят и светодиод, и пин.", "Тым аз: шамамен 136 мА жүріп, жарықдиод та, пин де күйеді.")),
        no(l("22 kΩ", "22 кОм", "22 кОм"), l("Too big: about 0.14 mA, the LED is barely visible.", "Слишком много: около 0,14 мА, светодиод почти не видно.", "Тым көп: шамамен 0,14 мА, жарықдиод әрең көрінеді.")),
      ] },
      { id: "no-r", prompt: l("An LED wired straight from 5 V to GND, no resistor. What happens?", "Светодиод подключили прямо от 5 В к GND без резистора. Что будет?", "Жарықдиод резисторсыз 5 В-тан тікелей GND-ға қосылды. Не болады?"), options: [
        ok(l("Too much current flows and it burns out", "Пойдёт слишком большой ток, и он сгорит", "Тым көп ток жүріп, ол күйеді"), l("Nothing limits the current, so it fails within seconds.", "Ток ничем не ограничен, и он выходит из строя за секунды.", "Токты ештеңе шектемейді, сондықтан бірнеше секундта істен шығады.")),
        no(l("It glows extra bright, which is fine", "Будет светить ярче, это нормально", "Жарқырақ жанады, бұл қалыпты"), l("It may flash bright, then die: an LED needs a resistor.", "Он может ярко вспыхнуть и умереть: светодиоду нужен резистор.", "Жарқ етіп, сөніп қалуы мүмкін: жарықдиодқа резистор керек.")),
        no(l("Nothing, LEDs limit their own current", "Ничего, светодиод сам ограничивает ток", "Ештеңе, жарықдиод өз тогын өзі шектейді"), l("They don't. That is exactly why every LED gets a resistor.", "Не ограничивает. Именно поэтому каждому светодиоду ставят резистор.", "Шектемейді. Сол себепті әр жарықдиодқа резистор қойылады.")),
      ] },
      { id: "dark-led", prompt: l("The LED stays dark and nothing gets warm. Most likely cause?", "Светодиод не горит, ничего не греется. Скорее всего…", "Жарықдиод жанбайды, ештеңе қызбайды. Ең ықтимал себеп?"), options: [
        ok(l("It is in backwards", "Он вставлен наоборот", "Ол керісінше қойылған"), l("The long leg (anode) must face +.", "Длинная ножка (анод) должна смотреть к плюсу.", "Ұзын аяғы (анод) плюсқа қарауы керек.")),
        no(l("220 Ω is too big", "220 Ом — слишком много", "220 Ом тым көп"), l("220 Ω still lights an LED nicely at 5 V.", "С 220 Ом при 5 В светодиод прекрасно светит.", "5 В-та 220 Ом-мен жарықдиод жақсы жанады.")),
        no(l("The LED needs 12 V", "Светодиоду нужно 12 В", "Жарықдиодқа 12 В керек"), l("A standard LED needs only about 2–3 V.", "Обычному светодиоду нужно всего 2–3 В.", "Қарапайым жарықдиодқа тек 2–3 В керек.")),
      ] },
      { id: "calc-i", prompt: l("5 V across 1 kΩ. What is the current?", "5 В на 1 кОм. Какой ток?", "1 кОм-да 5 В. Ток қанша?"), options: [
        ok(l("5 mA", "5 мА", "5 мА"), l("5 V / 1000 Ω = 0.005 A = 5 mA.", "5 В / 1000 Ом = 0,005 А = 5 мА.", "5 В / 1000 Ом = 0,005 А = 5 мА.")),
        no(l("5 A", "5 А", "5 А"), l("1 kΩ is 1000 Ω: divide by 1000, not by 1.", "1 кОм — это 1000 Ом: делите на 1000, а не на 1.", "1 кОм — 1000 Ом: 1-ге емес, 1000-ға бөліңіз.")),
        no(l("200 mA", "200 мА", "200 мА"), l("That is R / V flipped around. Current is V / R.", "Это перевёрнутое R / V. Ток — это V / R.", "Бұл аударылған R / V. Ток — V / R.")),
      ] },
      { id: "anode", prompt: l("Which LED leg is the anode?", "Какая ножка светодиода — анод?", "Жарықдиодтың қай аяғы анод?"), options: [
        ok(l("The longer one", "Длинная", "Ұзынырағы"), l("Yes, the anode goes toward +.", "Да, анод подключают к плюсу.", "Иә, анод плюсқа қосылады.")),
        no(l("The one by the flat edge", "Та, что у плоского края", "Жалпақ жиегіндегісі"), l("The flat edge marks the cathode (to GND).", "Плоский край отмечает катод (к GND).", "Жалпақ жиек катодты (GND-ға) белгілейді.")),
        no(l("Either, LEDs work both ways", "Любая, работает в обе стороны", "Кез келгені, екі жаққа да жұмыс істейді"), l("An LED is a diode: it conducts only one way.", "Светодиод — диод, он проводит только в одну сторону.", "Жарықдиод — диод, ол тек бір бағытта өткізеді.")),
      ] },
      { id: "shared-r", prompt: l("Two LEDs in parallel share one resistor. What's the problem?", "Два светодиода параллельно с одним общим резистором. В чём проблема?", "Екі жарықдиод параллель, бір ортақ резисторда. Мәселе неде?"), options: [
        ok(l("One can hog the current and burn", "Один может забрать весь ток и сгореть", "Біреуі бүкіл токты алып, күйіп кетуі мүмкін"), l("LEDs never match exactly. Give each its own resistor.", "Светодиоды не бывают одинаковыми. Каждому — свой резистор.", "Жарықдиодтар бірдей болмайды. Әрқайсысына жеке резистор қойыңыз.")),
        no(l("None, that's the standard way", "Никакой, так и делают", "Ешқандай, солай істейді"), l("The standard way is one resistor per LED.", "Стандарт — по резистору на каждый светодиод.", "Стандарт — әр жарықдиодқа бір резистор.")),
        no(l("Both get double current", "Оба получат двойной ток", "Екеуі екі есе ток алады"), l("They share the current; they don't double it.", "Они делят ток, а не удваивают его.", "Олар токты бөліседі, екі есе арттырмайды.")),
      ] },
    ],
    unlocks: ["automatic-night-light", "led-chaser-knight-rider"],
  },
  {
    id: "digital-out", icon: "ToggleRight",
    title: l("Digital outputs", "Цифровые выходы", "Цифрлық шығыстар"),
    tagline: l("HIGH, LOW and your first Blink.", "HIGH, LOW и первый Blink.", "HIGH, LOW және алғашқы Blink."),
    lessons: [
      { id: "high-low", title: l("HIGH or LOW", "HIGH или LOW", "HIGH не LOW"),
        body: l("A digital pin is HIGH (5 V on an Uno, 3.3 V on ESP32 and Pi) or LOW (0 V). pinMode(13, OUTPUT) makes pin 13 drive things.",
          "Цифровой пин — либо HIGH (5 В на Uno, 3,3 В на ESP32 и Pi), либо LOW (0 В). pinMode(13, OUTPUT) делает пин 13 выходом.",
          "Цифрлық пин не HIGH (Uno-да 5 В, ESP32 мен Pi-де 3,3 В), не LOW (0 В). pinMode(13, OUTPUT) 13-пинді шығысқа айналдырады.") },
      { id: "blink", title: l("Blink", "Blink", "Blink"),
        body: l("digitalWrite(13, HIGH) turns the LED on; delay(500) waits half a second. Repeat inside loop() and you have Blink.",
          "digitalWrite(13, HIGH) включает светодиод, delay(500) ждёт полсекунды. Повторите это в loop(), и получится Blink.",
          "digitalWrite(13, HIGH) жарықдиодты қосады, delay(500) жарты секунд күтеді. Мұны loop() ішінде қайталасаңыз, Blink шығады.") },
      { id: "pi-gpiozero", title: l("The same on a Pi", "То же на Pi", "Pi-де де солай"),
        body: l("On a Raspberry Pi, Python's gpiozero does it: LED(17).on(). On a Pi 5, never use RPi.GPIO: it can't reach the new RP1 chip.",
          "На Raspberry Pi это делает gpiozero на Python: LED(17).on(). На Pi 5 не используйте RPi.GPIO: он не видит новый чип RP1.",
          "Raspberry Pi-де мұны Python-дағы gpiozero істейді: LED(17).on(). Pi 5-те RPi.GPIO қолданбаңыз: ол жаңа RP1 чипін көрмейді.") },
    ],
    questions: [
      { id: "once", prompt: l("This runs in setup(). What does the LED on pin 13 do?", "Это в setup(). Что сделает светодиод на пине 13?", "Бұл setup() ішінде. 13-пиндегі жарықдиод не істейді?"),
        code: "pinMode(13, OUTPUT);\ndigitalWrite(13, HIGH);\ndelay(1000);\ndigitalWrite(13, LOW);", options: [
        ok(l("On for 1 s, then off", "Горит 1 с, потом гаснет", "1 с жанып, сосын сөнеді"), l("setup() runs once, so this happens once.", "setup() выполняется один раз, значит и это — один раз.", "setup() бір рет орындалады, сондықтан бұл бір рет болады.")),
        no(l("Blinks forever", "Мигает бесконечно", "Шексіз жыпылықтайды"), l("Only loop() repeats; setup() runs a single time.", "Повторяется только loop(), setup() — один раз.", "Тек loop() қайталанады, setup() бір рет орындалады.")),
        no(l("Stays off", "Не загорается", "Жанбайды"), l("HIGH puts 5 V on the pin first, so it lights.", "HIGH сначала подаёт на пин 5 В, и он загорается.", "HIGH алдымен пинге 5 В береді, сондықтан жанады.")),
      ] },
      { id: "no-pinmode", prompt: l("You forgot pinMode(13, OUTPUT). The LED…", "Вы забыли pinMode(13, OUTPUT). Светодиод…", "pinMode(13, OUTPUT) ұмытылды. Жарықдиод…"), options: [
        ok(l("Glows dimly or not at all", "Светит тускло или не горит", "Күңгірт жанады не мүлде жанбайды"), l("The pin stays an input; digitalWrite only toggles a weak pull-up.", "Пин остаётся входом, digitalWrite лишь включает слабую подтяжку.", "Пин кіріс болып қалады, digitalWrite тек әлсіз тартқышты қосады.")),
        no(l("Works the same", "Работает так же", "Бәрібір жұмыс істейді"), l("pinMode decides whether the pin can drive current.", "Именно pinMode решает, может ли пин отдавать ток.", "Пиннің ток бере алатынын pinMode шешеді.")),
        no(l("Damages the board", "Портит плату", "Тақтаны бүлдіреді"), l("It is harmless, just dim.", "Это безвредно, просто тускло.", "Бұл зиянсыз, жай күңгірт.")),
      ] },
      { id: "esp-high", prompt: l("HIGH on an ESP32 pin is…", "HIGH на пине ESP32 — это…", "ESP32 пиніндегі HIGH — бұл…"), options: [
        ok(l("3.3 V", "3,3 В", "3,3 В"), l("The ESP32 is a 3.3 V chip.", "ESP32 — 3,3-вольтовый чип.", "ESP32 — 3,3 вольттық чип.")),
        no(l("5 V", "5 В", "5 В"), l("Only 5 V boards like the Uno give 5 V on HIGH.", "5 В на HIGH дают только 5-вольтовые платы вроде Uno.", "HIGH-та 5 В-ты тек Uno сияқты 5 вольттық тақталар береді.")),
        no(l("12 V", "12 В", "12 В"), l("No microcontroller pin outputs 12 V.", "Ни один пин микроконтроллера не выдаёт 12 В.", "Микроконтроллердің ешбір пині 12 В бермейді.")),
      ] },
      { id: "no-delay", prompt: l("This is the whole loop(). The LED looks…", "Это весь loop(). Светодиод выглядит…", "Бұл бүкіл loop(). Жарықдиод қандай көрінеді?"),
        code: "void loop() {\n  digitalWrite(13, HIGH);\n  digitalWrite(13, LOW);\n}", options: [
        ok(l("Dim, but always on", "Тусклым, но постоянно горящим", "Күңгірт, бірақ үнемі жанып тұр"), l("It flips thousands of times a second; your eye sees the average.", "Он переключается тысячи раз в секунду, глаз видит среднее.", "Ол секундына мыңдаған рет ауысады, көз орташасын көреді.")),
        no(l("Off", "Выключенным", "Сөнген"), l("It is HIGH part of the time, so it does light.", "Часть времени он HIGH, так что светится.", "Уақыттың бір бөлігінде HIGH, сондықтан жанады.")),
        no(l("Blinking slowly", "Медленно мигающим", "Баяу жыпылықтаған"), l("With no delay() it's far too fast to see blinking.", "Без delay() это слишком быстро, мигания не видно.", "delay() болмаса, жыпылықтау көрінбейтіндей жылдам.")),
      ] },
      { id: "pi5-lib", prompt: l("Which library drives GPIO on a Raspberry Pi 5?", "Какая библиотека управляет GPIO на Raspberry Pi 5?", "Raspberry Pi 5-те GPIO-ны қай кітапхана басқарады?"), options: [
        ok(l("gpiozero", "gpiozero", "gpiozero"), l("It ships with Raspberry Pi OS and works on the Pi 5.", "Она есть в Raspberry Pi OS и работает на Pi 5.", "Ол Raspberry Pi OS-те бар және Pi 5-те жұмыс істейді.")),
        no(l("RPi.GPIO", "RPi.GPIO", "RPi.GPIO"), l("It can't reach the Pi 5's RP1 chip: \"Cannot determine SOC peripheral base address\".", "Она не видит чип RP1 у Pi 5: «Cannot determine SOC peripheral base address».", "Ол Pi 5-тің RP1 чипін көрмейді: «Cannot determine SOC peripheral base address».")),
        no(l("Arduino.h", "Arduino.h", "Arduino.h"), l("That is for Arduino sketches in C++, not Python on a Pi.", "Это для скетчей Arduino на C++, а не Python на Pi.", "Бұл Arduino-ның C++ скетчтеріне арналған, Pi-дегі Python-ға емес.")),
      ] },
      { id: "delay-ms", prompt: l("delay(250) waits…", "delay(250) ждёт…", "delay(250) қанша күтеді?"), options: [
        ok(l("A quarter of a second", "Четверть секунды", "Секундтың төрттен бірі"), l("delay counts milliseconds: 250 ms.", "delay считает миллисекунды: 250 мс.", "delay миллисекундпен санайды: 250 мс.")),
        no(l("250 seconds", "250 секунд", "250 секунд"), l("delay counts milliseconds, not seconds.", "delay считает миллисекунды, а не секунды.", "delay секундпен емес, миллисекундпен санайды.")),
        no(l("250 microseconds", "250 микросекунд", "250 микросекунд"), l("That would be delayMicroseconds(250).", "Это был бы delayMicroseconds(250).", "Бұл delayMicroseconds(250) болар еді.")),
      ] },
    ],
    unlocks: ["pedestrian-traffic-light", "morse-code-beacon"],
  },
  {
    id: "digital-in", icon: "MousePointerClick",
    title: l("Buttons and inputs", "Кнопки и входы", "Батырмалар мен кірістер"),
    tagline: l("Read the world without random noise.", "Читаем мир без случайного шума.", "Әлемді кездейсоқ шусыз оқимыз."),
    lessons: [
      { id: "float", title: l("Floating inputs", "«Плавающие» входы", "«Қалқыған» кірістер"),
        body: l("digitalRead(pin) returns HIGH or LOW. A pin connected to nothing \"floats\" and reads random values.",
          "digitalRead(pin) возвращает HIGH или LOW. Пин, ни к чему не подключённый, «плавает» и читает случайные значения.",
          "digitalRead(pin) HIGH не LOW қайтарады. Ешнәрсеге қосылмаған пин «қалқиды» да, кездейсоқ мәндер оқиды.") },
      { id: "pullup", title: l("Pull-ups", "Подтяжка", "Тартқыш резистор"),
        body: l("A pull-up holds the pin HIGH until the button connects it to GND. INPUT_PULLUP switches on the chip's built-in one, so pressed reads LOW.",
          "Подтягивающий резистор держит пин в HIGH, пока кнопка не замкнёт его на GND. INPUT_PULLUP включает встроенный, и нажатие читается как LOW.",
          "Тартқыш резистор батырма пинді GND-ға қоспайынша оны HIGH-та ұстайды. INPUT_PULLUP кірістірілгенін қосады, сондықтан басу LOW болып оқылады.") },
      { id: "bounce", title: l("Debounce", "Дребезг", "Діріл (bounce)"),
        body: l("Buttons bounce: one press flickers for a few milliseconds. Wait 20–50 ms after a change before you trust it.",
          "Контакты дребезжат: одно нажатие мерцает несколько миллисекунд. Подождите 20–50 мс после изменения, прежде чем ему верить.",
          "Батырма дірілдейді: бір басу бірнеше миллисекунд жыпылықтайды. Өзгерістен кейін 20–50 мс күтіп барып сеніңіз.") },
    ],
    questions: [
      { id: "pullup-read", prompt: l("Button between pin 2 and GND. While pressed, digitalRead(2) returns…", "Кнопка между пином 2 и GND. При нажатии digitalRead(2) вернёт…", "Батырма 2-пин мен GND арасында. Басылғанда digitalRead(2) не қайтарады?"),
        code: "pinMode(2, INPUT_PULLUP);", options: [
        ok(l("LOW", "LOW", "LOW"), l("The press connects the pin to GND.", "Нажатие соединяет пин с GND.", "Басу пинді GND-ға қосады.")),
        no(l("HIGH", "HIGH", "HIGH"), l("HIGH is the idle state; pressing pulls it to GND.", "HIGH — это состояние покоя, нажатие тянет к GND.", "HIGH — тыныштық күйі, басу оны GND-ға тартады.")),
        no(l("Random", "Случайное значение", "Кездейсоқ"), l("The pull-up stops it from floating.", "Подтяжка не даёт ему «плавать».", "Тартқыш оның қалқуына жол бермейді.")),
      ] },
      { id: "floating", prompt: l("A pin set to INPUT with nothing connected reads…", "Пин в режиме INPUT, ни к чему не подключён. Он читает…", "Ештеңе қосылмаған INPUT пин не оқиды?"), options: [
        ok(l("Random HIGHs and LOWs", "Случайные HIGH и LOW", "Кездейсоқ HIGH мен LOW"), l("It floats and picks up noise.", "Он «плавает» и ловит помехи.", "Ол қалқып, бөгеуіл ұстайды.")),
        no(l("Always LOW", "Всегда LOW", "Әрдайым LOW"), l("Only a pull-down would keep it LOW.", "LOW удержит только подтяжка к земле.", "Тек жерге тартқыш оны LOW-да ұстайды.")),
        no(l("Always HIGH", "Всегда HIGH", "Әрдайым HIGH"), l("Only a pull-up would keep it HIGH.", "HIGH удержит только подтяжка к питанию.", "Тек тартқыш резистор оны HIGH-та ұстайды.")),
      ] },
      { id: "triple", prompt: l("One press counts as three. Why?", "Одно нажатие считается как три. Почему?", "Бір басу үшеу болып саналады. Неге?"), options: [
        ok(l("Switch bounce", "Дребезг контактов", "Контакт дірілі"), l("Debounce: ignore changes for about 30 ms.", "Нужен антидребезг: игнорируйте изменения около 30 мс.", "Дірілге қарсы: 30 мс шамасында өзгерістерді елемеңіз.")),
        no(l("The button is broken", "Кнопка сломана", "Батырма сынған"), l("Every mechanical button bounces; it's normal.", "Дребезжит любая механическая кнопка, это нормально.", "Кез келген механикалық батырма дірілдейді, бұл қалыпты.")),
        no(l("The pull-up is too strong", "Подтяжка слишком сильная", "Тартқыш тым күшті"), l("The resistor value doesn't create extra presses.", "Номинал резистора не создаёт лишних нажатий.", "Резистор мәні артық басу тудырмайды.")),
      ] },
      { id: "fix-float", prompt: l("Simplest fix for a floating button input on an Arduino?", "Самый простой способ убрать «плавание» входа кнопки на Arduino?", "Arduino-да батырма кірісінің қалқуын жоюдың ең оңай жолы?"), options: [
        ok(l("pinMode(pin, INPUT_PULLUP), button to GND", "pinMode(pin, INPUT_PULLUP), кнопка на GND", "pinMode(pin, INPUT_PULLUP), батырма GND-ға"), l("The built-in pull-up gives a clean HIGH until pressed.", "Встроенная подтяжка даёт чистый HIGH до нажатия.", "Кірістірілген тартқыш басқанша таза HIGH береді.")),
        no(l("Add delay(1000) to loop()", "Добавить delay(1000) в loop()", "loop()-қа delay(1000) қосу"), l("That only slows everything down; the pin still floats.", "Это лишь замедлит всё, а пин продолжит «плавать».", "Бұл тек бәрін баяулатады, пин қалқи береді.")),
        no(l("Wire the pin straight to 5 V", "Подключить пин прямо к 5 В", "Пинді тікелей 5 В-қа қосу"), l("Then it always reads HIGH, and a button to GND would short 5 V.", "Тогда он всегда HIGH, а кнопка на GND закоротит 5 В.", "Сонда ол әрдайым HIGH, ал GND-ға батырма 5 В-ты тұйықтайды.")),
      ] },
      { id: "gpiozero-button", prompt: l("In gpiozero, Button(23) by default…", "В gpiozero Button(23) по умолчанию…", "gpiozero-да Button(23) әдепкі бойынша…"), options: [
        ok(l("Uses the internal pull-up; wire the button to GND", "Включает внутреннюю подтяжку, кнопку подключают к GND", "Ішкі тартқышты қосады, батырма GND-ға қосылады"), l("Right, pressed reads as is_pressed = True.", "Верно, нажатие даёт is_pressed = True.", "Дұрыс, басқанда is_pressed = True болады.")),
        no(l("Needs an external pull-down", "Требует внешнюю подтяжку к земле", "Сыртқы жерге тартқыш керек"), l("gpiozero pulls up by default.", "gpiozero по умолчанию подтягивает к питанию.", "gpiozero әдепкі бойынша жоғары тартады.")),
        no(l("Must be wired to 5 V", "Нужно подключать к 5 В", "5 В-қа қосу керек"), l("Pi GPIO is 3.3 V only; 5 V can damage it.", "GPIO у Pi только 3,3 В, 5 В может его повредить.", "Pi GPIO тек 3,3 В, 5 В оны бүлдіруі мүмкін.")),
      ] },
      { id: "wrong-side", prompt: l("Button between pin 2 and 5 V, pin set to INPUT_PULLUP. Pressing it…", "Кнопка между пином 2 и 5 В, пин в INPUT_PULLUP. Нажатие…", "Батырма 2-пин мен 5 В арасында, пин INPUT_PULLUP-та. Басқанда…"), options: [
        ok(l("Changes nothing: it reads HIGH either way", "Ничего не меняет: всегда HIGH", "Ештеңе өзгертпейді: бәрібір HIGH"), l("Pulled up and pressed are both HIGH. Wire the button to GND.", "И подтяжка, и нажатие дают HIGH. Подключите кнопку к GND.", "Тартқыш та, басу да HIGH береді. Батырманы GND-ға қосыңыз.")),
        no(l("Reads LOW", "Читается LOW", "LOW оқылады"), l("LOW needs a path to GND, not to 5 V.", "Для LOW нужен путь к GND, а не к 5 В.", "LOW үшін 5 В-қа емес, GND-ға жол керек.")),
        no(l("Burns the pin", "Сжигает пин", "Пинді күйдіреді"), l("An input tied to 5 V is safe on an Uno, just useless.", "Вход на 5 В для Uno безопасен, просто бесполезен.", "Uno үшін 5 В-қа қосылған кіріс қауіпсіз, жай пайдасыз.")),
      ] },
    ],
    unlocks: ["reaction-time-game", "digital-dice"],
  },
  {
    id: "pwm", icon: "Waves",
    title: l("PWM and brightness", "ШИМ и яркость", "ШИМ және жарықтық"),
    tagline: l("Fake an in-between with fast on and off.", "Получаем «середину» быстрым вкл-выкл.", "Жылдам қосу-сөндірумен «аралықты» аламыз."),
    lessons: [
      { id: "duty", title: l("Duty cycle", "Коэффициент заполнения", "Толтыру коэффициенті"), widget: "pwm",
        body: l("PWM flips a pin on and off very fast. The share of time it's on, the duty cycle, sets the average: 25% on looks like a quarter brightness.",
          "ШИМ очень быстро включает и выключает пин. Доля времени «вкл» — коэффициент заполнения — задаёт среднее: 25% выглядит как четверть яркости.",
          "ШИМ пинді өте жылдам қосып-сөндіреді. «Қосулы» уақыт үлесі — толтыру коэффициенті — орташаны береді: 25% жарықтықтың төрттен біріндей көрінеді.") },
      { id: "analogwrite", title: l("analogWrite", "analogWrite", "analogWrite"),
        body: l("On an Arduino, analogWrite(pin, 0–255) sets it: 128 is about 50%. Only pins marked ~ (3, 5, 6, 9, 10, 11 on an Uno) can do it.",
          "На Arduino это analogWrite(pin, 0–255): 128 — примерно 50%. Умеют только пины со значком ~ (3, 5, 6, 9, 10, 11 на Uno).",
          "Arduino-да analogWrite(pin, 0–255): 128 шамамен 50%. Мұны тек ~ белгісі бар пиндер (Uno-да 3, 5, 6, 9, 10, 11) істейді.") },
      { id: "motors-servo", title: l("Beyond LEDs", "Не только светодиоды", "Жарықдиодтан тыс"),
        body: l("PWM also sets motor speed through a driver. Servos use their own 50 Hz pulse, which the Servo library makes for you.",
          "ШИМ задаёт и скорость мотора через драйвер. Сервоприводам нужен свой импульс 50 Гц — его делает библиотека Servo.",
          "ШИМ драйвер арқылы мотор жылдамдығын да береді. Серволарға өз 50 Гц импульсы керек — оны Servo кітапханасы жасайды.") },
    ],
    questions: [
      { id: "aw64", prompt: l("analogWrite(9, 64) gives about…", "analogWrite(9, 64) даёт примерно…", "analogWrite(9, 64) шамамен не береді?"), options: [
        ok(l("25% brightness", "25% яркости", "25% жарықтық"), l("64 out of 255 is about a quarter.", "64 из 255 — примерно четверть.", "255-тен 64 — шамамен төрттен бір.")),
        no(l("64% brightness", "64% яркости", "64% жарықтық"), l("The scale is 0–255, not 0–100.", "Шкала 0–255, а не 0–100.", "Шкала 0–100 емес, 0–255.")),
        no(l("6.4 V", "6,4 В", "6,4 В"), l("PWM never raises voltage; it averages between 0 and 5 V.", "ШИМ не повышает напряжение, он усредняет от 0 до 5 В.", "ШИМ кернеуді арттырмайды, 0 мен 5 В аралығын орташалайды.")),
      ] },
      { id: "pin7", prompt: l("analogWrite(7, 100) on an Uno…", "analogWrite(7, 100) на Uno…", "Uno-да analogWrite(7, 100)…"), options: [
        ok(l("Just switches fully on or off", "Просто полностью включает или выключает", "Тек толық қосады не сөндіреді"), l("Pin 7 has no PWM. Use a pin marked ~.", "У пина 7 нет ШИМ. Возьмите пин со значком ~.", "7-пинде ШИМ жоқ. ~ белгісі бар пинді алыңыз.")),
        no(l("Works on any pin", "Работает на любом пине", "Кез келген пинде жұмыс істейді"), l("Only ~ pins have PWM hardware.", "ШИМ есть только на пинах с ~.", "ШИМ тек ~ пиндерінде бар.")),
        no(l("Damages the pin", "Портит пин", "Пинді бүлдіреді"), l("Harmless, it just won't dim.", "Безвредно, просто не будет плавности.", "Зиянсыз, тек бәсеңдемейді.")),
      ] },
      { id: "duty100", prompt: l("A duty cycle of 100% means the LED is…", "Заполнение 100% означает, что светодиод…", "100% толтыру жарықдиод қалай екенін білдіреді?"), options: [
        ok(l("Always on", "Горит постоянно", "Үнемі жанып тұр")	, l("On 100% of the time: full brightness.", "Включён 100% времени — полная яркость.", "Уақыттың 100%-ы қосулы — толық жарықтық.")),
        no(l("Off", "Выключен", "Сөнген"), l("That's 0%.", "Это 0%.", "Бұл 0%.")),
        no(l("Half bright", "На половине яркости", "Жартылай жарық"), l("That's about 50%.", "Это примерно 50%.", "Бұл шамамен 50%.")),
      ] },
      { id: "why-dim", prompt: l("Why does PWM look like dimming, not flicker?", "Почему ШИМ выглядит как плавная яркость, а не мерцание?", "Неге ШИМ жыпылықтау емес, бәсеңдеу сияқты көрінеді?"), options: [
        ok(l("It switches faster than the eye can see", "Переключается быстрее, чем видит глаз", "Көз көргеннен жылдам ауысады"), l("About 490 Hz on most Uno pins; your eye averages it.", "Около 490 Гц на большинстве пинов Uno, глаз усредняет.", "Uno пиндерінің көбінде шамамен 490 Гц, көз орташалайды.")),
        no(l("The voltage really drops", "Напряжение реально падает", "Кернеу шынымен төмендейді"), l("The pulses are still full 5 V; only their share changes.", "Импульсы всё те же 5 В, меняется только их доля.", "Импульстар бәрібір 5 В, тек үлесі өзгереді.")),
        no(l("The resistor changes value", "Резистор меняет номинал", "Резистор мәнін өзгертеді"), l("The resistor stays the same; timing does the work.", "Резистор не меняется, работает время.", "Резистор өзгермейді, жұмысты уақыт атқарады.")),
      ] },
      { id: "motor-pwm", prompt: l("To control a motor's speed with PWM, you…", "Чтобы управлять скоростью мотора через ШИМ, нужно…", "Мотор жылдамдығын ШИМ-мен басқару үшін…"), options: [
        ok(l("Send PWM to a motor driver", "Подавать ШИМ на драйвер мотора", "ШИМ-ді мотор драйверіне беру"), l("The driver switches the motor's own supply.", "Драйвер коммутирует отдельное питание мотора.", "Драйвер мотордың жеке қорегін коммутациялайды.")),
        no(l("Wire the motor straight to the PWM pin", "Подключить мотор прямо к пину ШИМ", "Моторды ШИМ пиніне тікелей қосу"), l("A pin can't supply motor current; it would reset or die.", "Пин не потянет ток мотора: плата перезагрузится или сгорит.", "Пин мотор тогын бере алмайды: тақта қайта жүктеледі не күйеді.")),
        no(l("Add a bigger resistor", "Поставить резистор побольше", "Үлкенірек резистор қою"), l("That wastes power as heat and stalls the motor.", "Это греет резистор и глушит мотор.", "Бұл қуатты жылуға шығарып, моторды тоқтатады.")),
      ] },
      { id: "fade", prompt: l("What does the LED on pin 9 do?", "Что сделает светодиод на пине 9?", "9-пиндегі жарықдиод не істейді?"),
        code: "for (int b = 0; b <= 255; b++) {\n  analogWrite(9, b);\n  delay(4);\n}", options: [
        ok(l("Fades in over about a second", "Плавно разгорается примерно за секунду", "Шамамен бір секундта біртіндеп жанады"), l("256 steps × 4 ms ≈ 1 s.", "256 шагов × 4 мс ≈ 1 с.", "256 қадам × 4 мс ≈ 1 с.")),
        no(l("Blinks 255 times", "Мигает 255 раз", "255 рет жыпылықтайды"), l("analogWrite sets a brightness, it doesn't toggle.", "analogWrite задаёт яркость, а не мигание.", "analogWrite жарықтықты береді, қосып-сөндірмейді.")),
        no(l("Stays at full brightness", "Сразу горит на полную", "Бірден толық жанады"), l("It climbs from 0 up to 255.", "Яркость растёт от 0 до 255.", "Жарықтық 0-ден 255-ке дейін өседі.")),
      ] },
    ],
    unlocks: ["rgb-mood-lamp", "encoder-led-dimmer"],
  },
  {
    id: "analog-in", icon: "Gauge",
    title: l("Analog inputs and sensors", "Аналоговые входы и датчики", "Аналогтық кірістер мен датчиктер"),
    tagline: l("Turn light, heat and knobs into numbers.", "Превращаем свет, тепло и ручки в числа.", "Жарықты, жылуды және тұтқаны санға айналдырамыз."),
    lessons: [
      { id: "adc", title: l("0 to 1023", "От 0 до 1023", "0-ден 1023-ке дейін"),
        body: l("analogRead(A0) turns 0–5 V into 0–1023 on an Uno (10 bits). 2.5 V reads about 512. An ESP32 reads 0–4095 (12 bits) for 0–3.3 V.",
          "analogRead(A0) на Uno превращает 0–5 В в 0–1023 (10 бит). 2,5 В читается как ~512. ESP32 читает 0–4095 (12 бит) для 0–3,3 В.",
          "Uno-да analogRead(A0) 0–5 В-ты 0–1023-ке айналдырады (10 бит). 2,5 В шамамен 512 болып оқылады. ESP32 0–3,3 В үшін 0–4095 (12 бит) оқиды.") },
      { id: "divider", title: l("The voltage divider", "Делитель напряжения", "Кернеу бөлгіш"), widget: "divider",
        body: l("Many sensors change resistance (light, heat). Pair one with a fixed resistor and the change becomes a voltage the ADC can read.",
          "Многие датчики меняют сопротивление (свет, тепло). В паре с постоянным резистором это изменение становится напряжением, которое читает АЦП.",
          "Көп датчик кедергісін өзгертеді (жарық, жылу). Тұрақты резистормен жұптасса, бұл өзгеріс АЦТ оқитын кернеуге айналады.") },
      { id: "map", title: l("Rescale with map()", "Масштаб через map()", "map() арқылы масштабтау"),
        body: l("map(v, 0, 1023, 0, 255) turns a knob reading into an LED brightness. A Raspberry Pi has no analog inputs: add an ADC chip like the ADS1115.",
          "map(v, 0, 1023, 0, 255) превращает показание ручки в яркость. У Raspberry Pi нет аналоговых входов: нужен АЦП вроде ADS1115.",
          "map(v, 0, 1023, 0, 255) тұтқа көрсеткішін жарықтыққа айналдырады. Raspberry Pi-де аналогтық кіріс жоқ: ADS1115 сияқты АЦТ қосыңыз.") },
    ],
    questions: [
      { id: "full", prompt: l("analogRead(A0) with 5 V on A0 (Uno) returns…", "analogRead(A0) при 5 В на A0 (Uno) вернёт…", "A0-да 5 В болса, analogRead(A0) (Uno) не қайтарады?"), options: [
        ok(l("1023", "1023", "1023"), l("Full scale on a 10-bit ADC.", "Полная шкала 10-битного АЦП.", "10 биттік АЦТ-тың толық шкаласы.")),
        no(l("5", "5", "5"), l("The reading is a number from 0 to 1023, not volts.", "Результат — число 0–1023, а не вольты.", "Нәтиже вольт емес, 0–1023 аралығындағы сан.")),
        no(l("255", "255", "255"), l("255 is analogWrite's range, not analogRead's.", "255 — это шкала analogWrite, а не analogRead.", "255 — analogWrite шкаласы, analogRead емес.")),
      ] },
      { id: "half", prompt: l("10 kΩ from 5 V to A0 and 10 kΩ from A0 to GND. A0 sees about…", "10 кОм от 5 В к A0 и 10 кОм от A0 к GND. На A0 примерно…", "5 В-тан A0-ға 10 кОм және A0-ден GND-ға 10 кОм. A0-да шамамен…"), options: [
        ok(l("2.5 V (reads ~512)", "2,5 В (читается ~512)", "2,5 В (~512 оқылады)"), l("Equal resistors split the voltage in half.", "Равные резисторы делят напряжение пополам.", "Тең резисторлар кернеуді қақ бөледі.")),
        no(l("5 V", "5 В", "5 В"), l("The top resistor drops half of it.", "Половина падает на верхнем резисторе.", "Жартысы жоғарғы резисторда түседі.")),
        no(l("0 V", "0 В", "0 В"), l("Only if the bottom resistor were 0 Ω.", "Только если нижний резистор 0 Ом.", "Тек төменгі резистор 0 Ом болса.")),
      ] },
      { id: "ldr", prompt: l("Why put a light sensor (LDR) in a voltage divider?", "Зачем фоторезистор ставят в делитель напряжения?", "Жарық датчигін (LDR) неге кернеу бөлгішке қояды?"), options: [
        ok(l("To turn its resistance change into a voltage", "Чтобы изменение сопротивления стало напряжением", "Кедергі өзгерісін кернеуге айналдыру үшін"), l("The ADC can only measure voltage.", "АЦП умеет измерять только напряжение.", "АЦТ тек кернеуді өлшей алады.")),
        no(l("To protect it from 5 V", "Чтобы защитить его от 5 В", "Оны 5 В-тан қорғау үшін"), l("The main job is conversion, not protection.", "Главное — преобразование, а не защита.", "Басты мақсат — қорғау емес, түрлендіру.")),
        no(l("To make it brighter", "Чтобы он ярче светил", "Жарқырақ жануы үшін"), l("An LDR senses light; it doesn't emit any.", "Фоторезистор чувствует свет, а не светит.", "LDR жарықты сезеді, шығармайды.")),
      ] },
      { id: "pi-pot", prompt: l("Reading a potentiometer on a Raspberry Pi 5 needs…", "Чтобы прочитать потенциометр на Raspberry Pi 5, нужен…", "Raspberry Pi 5-те потенциометрді оқу үшін не керек?"), options: [
        ok(l("An ADC chip such as ADS1115 or MCP3008", "АЦП, например ADS1115 или MCP3008", "ADS1115 не MCP3008 сияқты АЦТ чипі"), l("The Pi has no analog inputs of its own.", "У Pi нет своих аналоговых входов.", "Pi-де өзінің аналогтық кірісі жоқ.")),
        no(l("analogRead() on GPIO 17", "analogRead() на GPIO 17", "GPIO 17-де analogRead()"), l("Pi GPIO pins are digital only.", "GPIO у Pi только цифровые.", "Pi GPIO пиндері тек цифрлық.")),
        no(l("A bigger resistor", "Резистор побольше", "Үлкенірек резистор"), l("No resistor turns a digital pin into an analog one.", "Никакой резистор не сделает цифровой пин аналоговым.", "Ешбір резистор цифрлық пинді аналогқа айналдырмайды.")),
      ] },
      { id: "map-half", prompt: l("Knob halfway. What is b?", "Ручка на середине. Чему равно b?", "Тұтқа ортасында. b неге тең?"),
        code: "int v = analogRead(A0);\nint b = map(v, 0, 1023, 0, 255);\nanalogWrite(9, b);", options: [
        ok(l("About 127", "Около 127", "Шамамен 127"), l("Half of 0–255.", "Половина от 0–255.", "0–255-тің жартысы.")),
        no(l("About 512", "Около 512", "Шамамен 512"), l("512 is the raw reading v, before map().", "512 — это сырое v до map().", "512 — map()-қа дейінгі шикі v.")),
        no(l("1023", "1023", "1023"), l("That's the top of the raw range.", "Это верх сырой шкалы.", "Бұл шикі шкаланың жоғарғы шегі.")),
      ] },
      { id: "esp-12bit", prompt: l("An ESP32 reads 0–4095 because its ADC is…", "ESP32 читает 0–4095, потому что его АЦП…", "ESP32 0–4095 оқиды, себебі оның АЦТ-ы…"), options: [
        ok(l("12-bit", "12-битный", "12 биттік"), l("2¹² = 4096 steps.", "2¹² = 4096 шагов.", "2¹² = 4096 қадам.")),
        no(l("Broken", "Сломан", "Сынған"), l("It's normal, just finer steps than an Uno.", "Это норма, просто шаг мельче, чем у Uno.", "Бұл қалыпты, тек Uno-дан ұсақ қадам.")),
        no(l("5 V tolerant", "Выдерживает 5 В", "5 В-ты көтереді"), l("ESP32 pins are 3.3 V; bits are about resolution.", "Пины ESP32 — 3,3 В, а биты — это разрешение.", "ESP32 пиндері 3,3 В, ал бит — ажыратымдылық.")),
      ] },
    ],
    unlocks: ["light-theremin", "smart-street-light"],
  },
  {
    id: "i2c", icon: "Cable",
    title: l("I²C: two wires, many parts", "I²C: два провода, много устройств", "I²C: екі сым, көп құрылғы"),
    tagline: l("Screens and sensors on one shared bus.", "Экраны и датчики на одной общей шине.", "Экран мен датчиктер бір ортақ шинада."),
    lessons: [
      { id: "sda-scl", title: l("SDA and SCL", "SDA и SCL", "SDA және SCL"),
        body: l("I²C uses two wires, SDA (data) and SCL (clock), plus power and GND. On an Uno they're A4 and A5; on a Pi, GPIO2 and GPIO3.",
          "I²C использует два провода — SDA (данные) и SCL (такт) — плюс питание и GND. На Uno это A4 и A5, на Pi — GPIO2 и GPIO3.",
          "I²C екі сымды пайдаланады — SDA (дерек) және SCL (такт), оған қоса қорек пен GND. Uno-да бұлар A4 және A5, Pi-де GPIO2 және GPIO3.") },
      { id: "address", title: l("Addresses", "Адреса", "Мекенжайлар"),
        body: l("Each device has an address, like 0x27 for an LCD backpack or 0x76 for a BME280. Many devices share the wires as long as addresses differ.",
          "У каждого устройства есть адрес: 0x27 у переходника LCD, 0x76 у BME280. Много устройств делят провода, если адреса разные.",
          "Әр құрылғының мекенжайы бар: LCD адаптерінде 0x27, BME280-де 0x76. Мекенжайлары әртүрлі болса, көп құрылғы сымдарды бөліседі.") },
      { id: "scan", title: l("Scan first", "Сначала сканируйте", "Алдымен сканерлеңіз"),
        body: l("Stuck? Run an I²C scanner sketch, or i2cdetect -y 1 on a Pi. Nothing found means wiring, power, or I²C not enabled.",
          "Не работает? Запустите скетч-сканер I²C или i2cdetect -y 1 на Pi. Пусто — проверьте провода, питание или включён ли I²C.",
          "Жұмыс істемей ме? I²C сканер скетчін не Pi-де i2cdetect -y 1 іске қосыңыз. Бос болса — сым, қорек не I²C қосылмаған.") },
    ],
    questions: [
      { id: "signals", prompt: l("Which two signals does I²C use?", "Какие два сигнала у I²C?", "I²C қай екі сигналды пайдаланады?"), options: [
        ok(l("SDA and SCL", "SDA и SCL", "SDA және SCL"), l("Data and clock.", "Данные и тактирование.", "Дерек пен такт.")),
        no(l("TX and RX", "TX и RX", "TX және RX"), l("That's serial (UART).", "Это последовательный порт (UART).", "Бұл тізбекті порт (UART).")),
        no(l("MOSI and MISO", "MOSI и MISO", "MOSI және MISO"), l("That's SPI.", "Это SPI.", "Бұл SPI.")),
      ] },
      { id: "same-addr", prompt: l("Two sensors both at 0x76 on one bus…", "Два датчика с адресом 0x76 на одной шине…", "Бір шинада екі датчик те 0x76 мекенжайында…"), options: [
        ok(l("Clash: change one address or use another bus", "Конфликтуют: смените адрес одного или возьмите другую шину", "Қақтығысады: біреуінің мекенжайын өзгертіңіз не басқа шина алыңыз"), l("Many breakouts have an ADDR pin for this.", "Для этого у многих плат есть пин ADDR.", "Көп модульде бұл үшін ADDR пині бар.")),
        no(l("Work fine", "Работают нормально", "Жақсы жұмыс істейді"), l("Addresses must be unique on one bus.", "Адреса на одной шине должны быть уникальными.", "Бір шинадағы мекенжайлар бірегей болуы керек.")),
        no(l("Run twice as fast", "Работают вдвое быстрее", "Екі есе жылдам жұмыс істейді"), l("Sharing an address only causes collisions.", "Общий адрес даёт только коллизии.", "Ортақ мекенжай тек қақтығыс тудырады.")),
      ] },
      { id: "pi-empty", prompt: l("On a Raspberry Pi the scanner finds nothing. First step?", "На Raspberry Pi сканер ничего не находит. Первый шаг?", "Raspberry Pi-де сканер ештеңе таппады. Алғашқы қадам?"), options: [
        ok(l("Enable I²C in raspi-config and check the wiring", "Включить I²C в raspi-config и проверить провода", "raspi-config-та I²C қосып, сымдарды тексеру"), l("I²C is off by default on Raspberry Pi OS.", "В Raspberry Pi OS I²C по умолчанию выключен.", "Raspberry Pi OS-те I²C әдепкіде өшірулі.")),
        no(l("Reinstall Python", "Переустановить Python", "Python-ды қайта орнату"), l("Python is rarely the cause.", "Python тут почти никогда ни при чём.", "Python себеп болуы сирек.")),
        no(l("Move SDA to 5 V", "Перенести SDA на 5 В", "SDA-ны 5 В-қа ауыстыру"), l("Never: Pi pins are 3.3 V only.", "Ни в коем случае: пины Pi только 3,3 В.", "Ешқашан: Pi пиндері тек 3,3 В.")),
      ] },
      { id: "uno-pins", prompt: l("On an Arduino Uno, SDA and SCL are…", "На Arduino Uno SDA и SCL — это…", "Arduino Uno-да SDA мен SCL — бұл…"), options: [
        ok(l("A4 and A5", "A4 и A5", "A4 және A5"), l("Newer Unos also copy them to pins by AREF.", "На новых Uno они продублированы у AREF.", "Жаңа Uno-да олар AREF жанында қайталанған.")),
        no(l("D0 and D1", "D0 и D1", "D0 және D1"), l("Those are serial RX and TX.", "Это RX и TX последовательного порта.", "Бұлар тізбекті порттың RX мен TX-і.")),
        no(l("D12 and D13", "D12 и D13", "D12 және D13"), l("Those belong to SPI.", "Они относятся к SPI.", "Бұлар SPI-ға тиесілі.")),
      ] },
      { id: "lcd-blocks", prompt: l("An I²C LCD shows only blocks. Most likely?", "LCD по I²C показывает только квадраты. Скорее всего…", "I²C LCD тек шаршыларды көрсетеді. Ең ықтималы?"), options: [
        ok(l("Contrast trimmer or the wrong address in code", "Подстроечник контраста или неверный адрес в коде", "Контраст реттегіші не кодтағы қате мекенжай"), l("Turn the blue trimmer, then check 0x27 vs 0x3F.", "Покрутите синий подстроечник, затем сверьте 0x27 и 0x3F.", "Көк реттегішті бұраңыз, сосын 0x27 мен 0x3F-ті тексеріңіз.")),
        no(l("I²C can't send text", "По I²C нельзя передать текст", "I²C мәтін жібере алмайды"), l("It can; text is just bytes.", "Можно: текст — это просто байты.", "Жібере алады: мәтін — жай байттар.")),
        no(l("The bus needs a third data wire", "Шине нужен третий провод данных", "Шинаға үшінші дерек сымы керек"), l("Two signal wires are enough.", "Двух сигнальных проводов достаточно.", "Екі сигнал сымы жеткілікті.")),
      ] },
      { id: "how-many", prompt: l("How many devices can share one I²C bus?", "Сколько устройств может делить одну шину I²C?", "Бір I²C шинасын қанша құрылғы бөлісе алады?"), options: [
        ok(l("Many, each with its own address", "Много, у каждого свой адрес", "Көп, әрқайсысының өз мекенжайы бар"), l("That's what the addresses are for.", "Для этого адреса и нужны.", "Мекенжайлар сол үшін керек.")),
        no(l("Only one", "Только одно", "Тек біреу"), l("Then there'd be no need for addresses.", "Тогда адреса были бы не нужны.", "Онда мекенжай керек болмас еді.")),
        no(l("Exactly two", "Ровно два", "Дәл екеу"), l("There is no two-device limit.", "Ограничения в два устройства нет.", "Екі құрылғы шектеуі жоқ.")),
      ] },
    ],
    unlocks: ["desk-clock-ds3231", "laser-tape-measure"],
  },
  {
    id: "motors", icon: "Cog",
    title: l("Motors and drivers", "Моторы и драйверы", "Моторлар мен драйверлер"),
    tagline: l("Move things without frying the board.", "Двигаем вещи, не сжигая плату.", "Тақтаны күйдірмей заттарды қозғаймыз."),
    lessons: [
      { id: "driver", title: l("Use a driver", "Нужен драйвер", "Драйвер керек"),
        body: l("Motors want far more current than a pin gives, often 200 mA to over 1 A. A driver (TB6612, DRV8833, L298N) or a transistor switches it from a separate supply.",
          "Мотору нужен ток намного больше, чем даёт пин, — часто от 200 мА до 1 А и выше. Драйвер (TB6612, DRV8833, L298N) или транзистор коммутирует его от отдельного питания.",
          "Моторға пин беретіннен әлдеқайда көп ток керек, көбіне 200 мА-ден 1 А-ден жоғары. Драйвер (TB6612, DRV8833, L298N) не транзистор оны жеке қоректен коммутациялайды.") },
      { id: "flyback", title: l("The kickback", "Обратный выброс", "Кері серпіліс"),
        body: l("A motor is a coil: switch it off and it kicks back a voltage spike. Drivers have diodes built in; with a bare transistor, add a diode across the motor.",
          "Мотор — это катушка: при отключении он выдаёт выброс напряжения. В драйверах есть диоды, а с голым транзистором поставьте диод параллельно мотору.",
          "Мотор — катушка: сөндіргенде ол кернеу секірісін береді. Драйверлерде диод бар, ал жалаң транзисторға моторға параллель диод қойыңыз.") },
      { id: "ground", title: l("Join the grounds", "Объедините земли", "Жерлерді біріктіріңіз"),
        body: l("The board's GND and the motor supply's GND must connect, or the control signal has no reference and nothing moves reliably.",
          "GND платы и GND питания мотора нужно соединить, иначе у управляющего сигнала нет опоры и ничего не работает стабильно.",
          "Тақтаның GND-і мен мотор қорегінің GND-і қосылуы керек, әйтпесе басқару сигналының тірегі болмайды.") },
    ],
    questions: [
      { id: "pin-motor", prompt: l("Can a DC motor run straight from an Arduino pin?", "Можно запитать мотор прямо от пина Arduino?", "Тұрақты ток моторын Arduino пинінен тікелей қоректендіруге бола ма?"), options: [
        ok(l("No, use a driver or a transistor", "Нет, нужен драйвер или транзистор", "Жоқ, драйвер не транзистор керек"), l("Even small motors draw hundreds of milliamps.", "Даже маленькие моторы берут сотни миллиампер.", "Тіпті кішкентай моторлар жүздеген миллиампер алады.")),
        no(l("Yes, small motors are fine", "Да, маленькие можно", "Иә, кішкентайларына болады"), l("They still exceed the pin's ~20 mA and reset or kill it.", "Они всё равно превышают ~20 мА пина и сбрасывают или убивают его.", "Олар бәрібір пиннің ~20 мА-інен асып, оны қайта жүктейді не бүлдіреді.")),
        no(l("Yes, with analogWrite", "Да, через analogWrite", "Иә, analogWrite арқылы"), l("PWM doesn't add current; the pin is still the limit.", "ШИМ не добавляет тока: предел — всё тот же пин.", "ШИМ ток қоспайды: шек — сол баяғы пин.")),
      ] },
      { id: "resets", prompt: l("The Arduino resets whenever the motor starts. Fix?", "Arduino перезагружается при старте мотора. Как исправить?", "Мотор іске қосылғанда Arduino қайта жүктеледі. Қалай түзету керек?"), options: [
        ok(l("Separate motor supply, shared GND", "Отдельное питание мотора, общий GND", "Моторға жеке қорек, ортақ GND"), l("The start-up surge no longer drags the board's voltage down.", "Пусковой бросок больше не просаживает питание платы.", "Іске қосу тогы енді тақта кернеуін түсірмейді.")),
        no(l("Add delay() before starting", "Добавить delay() перед запуском", "Іске қосу алдында delay() қосу"), l("Timing doesn't stop the current surge.", "Задержка не убирает бросок тока.", "Кідіріс ток секірісін тоқтатпайды.")),
        no(l("Use a longer USB cable", "Взять USB-кабель длиннее", "Ұзынырақ USB кабель алу"), l("Longer cables drop more voltage, making it worse.", "Длинный кабель просаживает ещё больше.", "Ұзын кабель кернеуді одан да көп түсіреді.")),
      ] },
      { id: "diode", prompt: l("Why a diode across a motor driven by a bare transistor?", "Зачем диод параллельно мотору при управлении голым транзистором?", "Жалаң транзистормен басқарылатын моторға неге параллель диод қойылады?"), options: [
        ok(l("It absorbs the spike when switching off", "Гасит выброс при отключении", "Сөндіргендегі секірісті сіңіреді"), l("Without it the spike can kill the transistor.", "Без него выброс может убить транзистор.", "Онсыз секіріс транзисторды бүлдіруі мүмкін.")),
        no(l("It makes the motor faster", "Чтобы мотор крутился быстрее", "Мотор жылдамырақ айналуы үшін")	, l("A diode doesn't add speed.", "Диод скорости не добавляет.", "Диод жылдамдық қоспайды.")),
        no(l("It stops it spinning backwards", "Чтобы он не крутился назад", "Кері айналмауы үшін"), l("Direction is the H-bridge's job.", "Направлением управляет H-мост.", "Бағытты H-көпір басқарады.")),
      ] },
      { id: "shared-gnd", prompt: l("Should the motor supply and the Arduino share GND?", "Нужно ли соединять GND питания мотора и Arduino?", "Мотор қорегі мен Arduino-ның GND-і ортақ болуы керек пе?"), options: [
        ok(l("Yes", "Да", "Иә"), l("Signals are measured against GND; they need the same one.", "Сигналы отсчитываются от GND, он должен быть общим.", "Сигналдар GND-ге қатысты өлшенеді, ол ортақ болуы керек.")),
        no(l("No, keep them apart", "Нет, держать раздельно", "Жоқ, бөлек ұстау керек"), l("Without a shared GND the driver can't read the signal.", "Без общего GND драйвер не поймёт сигнал.", "Ортақ GND болмаса, драйвер сигналды түсінбейді.")),
        no(l("Only for servos", "Только для сервоприводов", "Тек серволарға"), l("Every separately powered load needs it.", "Это нужно для любой нагрузки с отдельным питанием.", "Бұл жеке қоректенетін кез келген жүктемеге керек.")),
      ] },
      { id: "reverse", prompt: l("To run a DC motor both ways you need…", "Чтобы мотор крутился в обе стороны, нужен…", "Моторды екі жаққа айналдыру үшін не керек?"), options: [
        ok(l("An H-bridge driver", "Драйвер с H-мостом", "H-көпірлі драйвер"), l("It flips which side of the motor gets +.", "Он меняет, на какую сторону мотора идёт плюс.", "Ол мотордың қай жағына плюс берілетінін ауыстырады.")),
        no(l("A bigger resistor", "Резистор побольше", "Үлкенірек резистор"), l("A resistor can't change direction.", "Резистор не меняет направление.", "Резистор бағытты өзгертпейді.")),
        no(l("Just a code change", "Только поменять код", "Тек кодты өзгерту"), l("A single transistor switches one way only.", "Один транзистор включает только в одну сторону.", "Бір транзистор тек бір бағытта қосады.")),
      ] },
      { id: "servo-brownout", prompt: l("A servo jitters and the board browns out. Fix?", "Серво дёргается, плата проседает. Что делать?", "Серво дірілдейді, тақта қуатсызданады. Не істеу керек?"), options: [
        ok(l("Give the servo its own 5–6 V supply, shared GND", "Отдельное питание 5–6 В для серво, общий GND", "Сервоға жеке 5–6 В қорек, ортақ GND"), l("A 4×AA pack is a classic fix.", "Классика — батарейный отсек 4×AA.", "Классикалық шешім — 4×AA батарея қорабы.")),
        no(l("Add more delay() in code", "Добавить больше delay() в код", "Кодқа көбірек delay() қосу"), l("The problem is power, not timing.", "Проблема в питании, а не во времени.", "Мәселе уақытта емес, қоректе.")),
        no(l("Power it from the 3.3 V pin", "Питать от пина 3,3 В", "3,3 В пинінен қоректендіру"), l("That pin gives even less current.", "Этот пин даёт ещё меньше тока.", "Бұл пин одан да аз ток береді.")),
      ] },
    ],
    unlocks: ["dc-motor-speed-controller", "smart-trash-can"],
  },
];

export const LAB_SKILLS: readonly LabSkill[] = [...BASIC_SKILLS, ...CORE_SKILLS];

export const labSkill = (id: string): LabSkill | undefined => LAB_SKILLS.find((s) => s.id === id);

/** Mastery after one answer, on a 0–1 scale: a correct answer closes 30% of the gap, a wrong one costs 30%. */
export const nextMastery = (p: number, correct: boolean): number => {
  const v = correct ? p + (1 - p) * 0.3 : p * 0.7;
  return Math.min(1, Math.max(0, Math.round(v * 1000) / 1000));
};

export const MASTERED = 0.8;
