import { defineMessages } from "../config.ts";
import type { KitId, NeedId, StepId } from "../../workshop/rover/data.ts";
import type { Tune } from "../../workshop/rover/sim.ts";

/** The 3D rover builder (/workshop): the guide's four-wheel-drive rover, step by step. One line per task of `TASKS`. */
type Step = { title: string; short: string; intro: string; tasks: string[]; check: string; mistake: string };
type Msgs = {
  title: string; lead: string; honest: string; guide: string; loading: string; scene: (step: string) => string;
  step: (n: number, all: number) => string; steps: Record<StepId, Step>; stepsLabel: string;
  need: string; todo: string; check: string; mistake: string; back: string; next: (s: string) => string; keys: string; restart: string;
  doneTask: (n: number) => string; replay: (n: number) => string; progress: (n: number, all: number) => string;
  view: { play: string; pause: string; again: string; speed: string; zoomIn: string; zoomOut: string; explode: string; collapse: string; reset: string; labels: string; soundOn: string; soundOff: string; time: string; hint: string };
  kit: Record<KitId, { name: string; why: string }>; needs: Record<NeedId, string>;
  parts: { have: (n: number, all: number) => string; tick: (name: string) => string; owned: string; fromBench: string; shop: string };
  owners: Record<string, string>;
  wires: { title: string; how: string; show: (from: string, to: string) => string };
  code: { title: string; copy: string; copied: string; serial: string };
  drive: {
    mode: string; sketch: string; manual: string; stop: string; stick: string; keys: string; speed: string;
    distance: string; pwm: string; bumps: string; floor: string; cm: string; none: string;
    goal: string; goalDone: string; tuneTitle: string; tuneHow: string; tune: Record<keyof Tune, string>; reset: string; copy: string; copied: string;
    map: string; mapHow: string; layout: string; again: string; top: string; follow: string; log: string; logEmpty: string; clear: string; idle: string;
  };
  repair: { title: string; body: string; cta: string };
  noGl: { title: string; body: string };
  promo: { title: string; body: string; cta: string; alt: string; guide: string };
};

export const roverMessages = defineMessages<Msgs>({
  en: {
    title: "3D workshop",
    lead: "Build a four-wheel-drive Arduino rover in your browser: every screw, every wire, then the real sketch on a test floor.",
    honest: "A simplified model for learning. Parts, pins and code follow the guide, but we have not tested this rover as a real build, so check your own before you power it.",
    guide: "Open the full guide", loading: "Setting out the parts…", scene: (s) => `3D scene: ${s}`,
    step: (n, all) => `Step ${n} of ${all}`, stepsLabel: "Build steps",
    need: "You’ll need", todo: "Do this", check: "Check", mistake: "Common mistake", back: "Back", next: (s) => `Next: ${s}`, keys: "steps", restart: "Start over",
    doneTask: (n) => `Task ${n} done`, replay: (n) => `Replay task ${n}`, progress: (n, all) => `${n} of ${all} tasks done`,
    view: { play: "Play", pause: "Pause", again: "Play again", speed: "Speed", zoomIn: "Zoom in", zoomOut: "Zoom out", explode: "Take apart", collapse: "Put back together", reset: "Reset view", labels: "Labels", soundOn: "Sound on", soundOff: "Sound off", time: "Time in this step", hint: "Drag to turn, scroll or pinch to zoom" },
    steps: {
      parts: { title: "Lay out the parts", short: "Parts", intro: "Everything for the rover is on the mat. Point at a row to find a part, or tap a part to see what it is. Tick what you already have.", tasks: [], check: "", mistake: "" },
      motors: {
        title: "Mount the motors", short: "Motors", intro: "Every wheel has its own gear motor. Solder the leads now, because the tabs are hard to reach once the upper deck is on.",
        tasks: ["Solder a red and a black lead to each motor. Keep red on the same tab every time and label the pairs FL, RL, FR and RR.", "Rest the lower deck on a stand and push the eight brackets into its slots.", "Stand each motor between two brackets with its solder tabs facing the middle of the car.", "Push two M3×30 bolts through each motor and its brackets, then tighten the nuts."],
        check: "All four axles point straight out, and eight leads end up in the middle.", mistake: "Leads without labels. Once the deck is closed, it is hard to tell which pair belongs to which wheel.",
      },
      wheels: {
        title: "Fit the wheels", short: "Wheels", intro: "The hole in the hub has flat sides that match the axle, so a wheel fits only when they line up.",
        tasks: ["Line up the flats and press a wheel onto each axle. Hold the motor from the other side while you push.", "Take the stand away, put the car on the table and roll it. All four wheels should turn with the same light resistance."],
        check: "No tyre rubs against the deck or a bolt.", mistake: "Forcing a tight wheel on. That can crack the gearbox, so take it off and check the flats first.",
      },
      lower: {
        title: "Sensor and battery", short: "Lower deck", intro: "The heavy battery sits low and in the middle, so the car stays stable. The distance sensor goes to the very front.",
        tasks: ["Fix the sensor bracket to the front edge with two screws.", "Slide in the HC-SR04 with its pins up. It must look straight ahead, level with the floor.", "Lay the 2S battery between the motors with its leads to the back. Do not connect anything yet.", "Close the strap so the battery cannot slide."],
        check: "The sensor looks straight ahead, not at the floor.", mistake: "A sensor tilted down sees the floor as a wall about half a metre ahead, and the rover keeps stopping.",
      },
      upper: {
        title: "Add the upper deck", short: "Upper deck", intro: "Six brass standoffs hold the second deck 30 mm above the first. The motor leads go through the centre hole before you close it.",
        tasks: ["Stand six 30 mm standoffs on the lower deck and fix each one with a screw from below.", "Feed all eight motor leads up through the centre hole and lower the deck onto the standoffs.", "Fix the deck with six screws."],
        check: "Four pairs of leads come up through the deck, and each still has its label.", mistake: "A lead trapped under the deck. Pull each pair gently before you tighten the screws: it should move freely.",
      },
      boards: {
        title: "Boards and switch", short: "Boards", intro: "The L298N motor driver goes near the front, close to the motor leads. The Arduino goes at the back with its USB port facing out.",
        tasks: ["Screw the L298N onto four short standoffs. Leave the ENA and ENB jumpers on it for now.", "Put the Arduino Uno on three standoffs, USB port to the back, and screw it down.", "Fix the power switch at the left edge, where you can reach it quickly."],
        check: "Nothing metal touches the underside of either board.", mistake: "Screwing a board straight onto the deck. Its solder joints then carry the load, so always use standoffs.",
      },
      motorWires: {
        title: "Connect the motors", short: "Motor wires", intro: "The rover turns like a tank, so it needs only two speeds: left side and right side. Both motors of one side share one channel of the driver.",
        tasks: ["Left side: both red leads go into OUT1 and both black leads into OUT2.", "Right side: both red leads go into OUT3 and both black leads into OUT4.", "Tighten the four terminal screws and tug every wire. None should come out."],
        check: "Each of OUT1–OUT4 holds two wires.", mistake: "One motor of a pair connected the other way round. The two wheels of that side then fight each other and stall.",
      },
      signals: {
        title: "Connect the signals", short: "Signals", intro: "Ten thin jumper wires carry commands and sensor readings. ENA and ENB set the speed of a side, the IN pins set its direction.",
        tasks: ["Pull the ENA and ENB jumpers off the driver. While they are on, the motors always get full speed.", "Left side: ENA to D5, IN1 to D7, IN2 to D8.", "Right side: ENB to D6, IN3 to D9, IN4 to D10.", "Sensor: VCC to 5V, GND to GND, TRIG to D11, ECHO to D12."],
        check: "The two speed wires are on D5 and D6. Both pins support PWM.", mistake: "TRIG and ECHO swapped. The sensor never answers, the sketch reads 999 cm, and the rover drives into the wall.",
      },
      power: {
        title: "Power and ground", short: "Power", intro: "Battery plus goes through the switch and then to two places, the driver and the Arduino. All grounds meet at the driver’s GND terminal.",
        tasks: ["Set the switch to off. Run battery + to its middle contact, C.", "From contact 1, run one wire to the driver’s 12V terminal and one to VIN on the Arduino.", "Run battery − to the driver’s GND terminal.", "From the same GND terminal, run a wire to GND on the Arduino.", "Compare every wire with the list, then switch on. Keep the driver’s 5V-EN jumper and leave its 5V terminal empty."],
        check: "The L298N light and the ON light of the Arduino are lit.", mistake: "Battery + and − swapped. This can destroy the driver and the Arduino at once, so check the colours before you switch on.",
      },
      code: {
        title: "Upload the sketch", short: "Code", intro: "Do the first test with the wheels in the air. Then a wrong wire cannot send the car off the table.",
        tasks: ["Put the car on a box so that all four wheels hang free.", "Connect USB, choose Arduino Uno and its port in the Arduino IDE, and upload the sketch.", "Open the Serial Monitor at 9600 baud. All four wheels should turn forward. If one turns backward, swap that motor’s two leads. If a whole side does, swap its two OUT wires.", "Switch off, unplug the cable, check the screws and put the car on the floor."],
        check: "The Serial Monitor prints lines like “clear 182 cm, pwm 200”.", mistake: "Testing on the floor first. With one motor the wrong way round, the rover spins or drives into a wall at full speed.",
      },
      drive: { title: "Drive it", short: "Drive", intro: "The car runs the guide’s sketch line by line, with its delays, three sensor readings and turns. Change a number and see what it does on the floor.", tasks: [], check: "", mistake: "" },
    },
    kit: {
      decks: { name: "Acrylic decks", why: "Two plates that hold everything" }, motors: { name: "TT gear motors", why: "One for each wheel, 3–6 V" }, brackets: { name: "Motor brackets", why: "Two hold each motor" },
      wheels: { name: "Wheels, 65 mm", why: "Rubber tyres on yellow hubs" }, standoffs: { name: "Brass standoffs", why: "Six of 30 mm, seven of 6 mm" }, screws: { name: "Screws, bolts and nuts", why: "All M3" },
      driver: { name: "L298N motor driver", why: "Feeds both motor pairs, 2 A each" }, uno: { name: "Arduino Uno", why: "Runs the sketch" }, sensor: { name: "HC-SR04 and bracket", why: "Measures the distance ahead" },
      battery: { name: "2S battery and strap", why: "7.4 V, 2200 mAh or more" }, switch: { name: "Power switch", why: "SPDT, 3 A or more" }, jumpers: { name: "Jumper wires", why: "For signals and the sensor" },
      leads: { name: "Red and black wire", why: "For motors and power" }, usb: { name: "USB cable", why: "Uploads the sketch" },
    },
    needs: { decks: "Acrylic deck", motors: "TT gear motor", brackets: "Motor bracket", bolt30: "M3×30 bolt", nut: "M3 nut", wheels: "Wheel", sensor: "HC-SR04 sensor", sensorBracket: "Sensor bracket", battery: "2S battery, 7.4 V", strap: "Battery strap", post30: "Standoff, 30 mm", post6: "Standoff, 6 mm", screw: "M3 screw", driver: "L298N motor driver", uno: "Arduino Uno", switch: "Power switch", leads: "Red or black wire", jumpers: "Jumper wire", usb: "USB cable" },
    parts: { have: (n, all) => `${n} of ${all} ready`, tick: (n) => `I have: ${n}`, owned: "On your workbench", fromBench: "Tick the parts from my workbench", shop: "Shopping list" },
    owners: { uno: "Uno", drv: "L298N", us: "HC-SR04", bat: "Battery", sw: "Switch", m_fl: "Motor FL", m_rl: "Motor RL", m_fr: "Motor FR", m_rr: "Motor RR" },
    wires: { title: "Wires in this step", how: "Point at a row to see the wire on the car.", show: (a, b) => `Show the wire from ${a} to ${b}` },
    code: { title: "The sketch", copy: "Copy", copied: "Copied", serial: "Serial Monitor" },
    drive: {
      mode: "Who drives", sketch: "Sketch", manual: "Me", stop: "Stop", stick: "Control stick", keys: "Drag the stick or use the arrow keys or WASD.", speed: "Speed",
      distance: "Distance", pwm: "PWM", bumps: "Bumps", floor: "Floor seen", cm: "cm", none: "no echo",
      goal: "Goal: see 60% of the floor without a bump.", goalDone: "Goal reached: 60% of the floor without a bump.", tuneTitle: "Tune the sketch", tuneHow: "Changes work at once, even while the car is moving.",
      tune: { CRUISE: "Speed on an open floor, 0–255", STOP_CM: "Stops this close to an obstacle", SLOW_CM: "Starts to slow down here", TURN_MS: "Length of one look to the side" }, reset: "Guide values", copy: "Copy the sketch with these values", copied: "Copied",
      map: "Map of the test floor", mapHow: "Drag the obstacles to build your own course.", layout: "Another layout", again: "Back to start", top: "From above", follow: "Behind the car", log: "Serial Monitor", logEmpty: "Start the sketch and its messages will appear here.", clear: "Clear", idle: "Press “Sketch” and the car will drive itself.",
    },
    repair: { title: "Repair bay", body: "A Wi-Fi car on ESP32 with 20 wires to connect, a multimeter and six broken cars to fix.", cta: "Open the repair bay" },
    noGl: { title: "3D is not available here", body: "This browser or device has WebGL turned off. You can still read the steps below or open the guide with its wiring diagram." },
    promo: { title: "Build a rover in 3D", body: "Eleven steps from bare parts to a car that drives itself. Watch each part go in, follow all 23 wires, then change the sketch and see what happens on the floor.", cta: "Open the workshop", alt: "3D model of a four-wheel-drive Arduino rover with all its wires", guide: "Build it in 3D first" },
  },
  ru: {
    title: "3D-мастерская",
    lead: "Соберите полноприводный ровер на Arduino прямо в браузере: каждый винт, каждый провод, а потом настоящий скетч на испытательном полу.",
    honest: "Это упрощённая модель для обучения. Детали, пины и код взяты из гайда, но вживую мы этот ровер не проверяли, поэтому перед включением своего всё перепроверьте.",
    guide: "Открыть полный гайд", loading: "Раскладываем детали…", scene: (s) => `3D-сцена: ${s}`,
    step: (n, all) => `Шаг ${n} из ${all}`, stepsLabel: "Шаги сборки",
    need: "Понадобится", todo: "Что делать", check: "Проверка", mistake: "Частая ошибка", back: "Назад", next: (s) => `Дальше: ${s}`, keys: "шаги", restart: "Начать заново",
    doneTask: (n) => `Пункт ${n} готов`, replay: (n) => `Показать пункт ${n} ещё раз`, progress: (n, all) => `Готово ${n} из ${all}`,
    view: { play: "Смотреть", pause: "Пауза", again: "Смотреть ещё раз", speed: "Скорость", zoomIn: "Ближе", zoomOut: "Дальше", explode: "Разобрать", collapse: "Собрать обратно", reset: "Вернуть вид", labels: "Подписи", soundOn: "Включить звук", soundOff: "Выключить звук", time: "Время в этом шаге", hint: "Тяните, чтобы повернуть; колесо или два пальца меняют масштаб" },
    steps: {
      parts: { title: "Разложите детали", short: "Детали", intro: "На коврике лежит всё для ровера. Наведите на строку, чтобы найти деталь, или нажмите на деталь, чтобы узнать, что это. Отметьте то, что у вас уже есть.", tasks: [], check: "", mistake: "" },
      motors: {
        title: "Установите моторы", short: "Моторы", intro: "У каждого колеса свой мотор-редуктор. Провода припаяйте сейчас: когда сверху встанет вторая палуба, до контактов будет трудно добраться.",
        tasks: ["Припаяйте к каждому мотору красный и чёрный провод. Красный всегда на один и тот же контакт. Подпишите пары: FL, RL, FR и RR.", "Поставьте нижнюю палубу на подставку и вставьте в пазы восемь кронштейнов.", "Поставьте каждый мотор между двумя кронштейнами, контактами к середине машины.", "Проденьте через каждый мотор и его кронштейны два болта M3×30 и затяните гайки."],
        check: "Все четыре оси смотрят ровно наружу, а восемь проводов сходятся в середине.", mistake: "Провода без меток. Когда палуба закрыта, трудно понять, какая пара от какого колеса.",
      },
      wheels: {
        title: "Наденьте колёса", short: "Колёса", intro: "У отверстия в ступице плоские стороны, как у оси. Колесо наденется, только если они совпали.",
        tasks: ["Совместите плоские стороны и наденьте колесо на каждую ось. Придерживайте мотор с другой стороны.", "Уберите подставку, поставьте машину на стол и прокатите. Все четыре колеса должны крутиться одинаково легко."],
        check: "Ни одна шина не трётся о палубу или болт.", mistake: "Надевать тугое колесо силой. Так можно сломать редуктор: снимите колесо и проверьте плоские стороны.",
      },
      lower: {
        title: "Датчик и аккумулятор", short: "Нижняя палуба", intro: "Тяжёлый аккумулятор стоит низко и посередине, чтобы машина не опрокидывалась. Датчик расстояния ставим в самый перёд.",
        tasks: ["Закрепите кронштейн датчика на переднем крае двумя винтами.", "Вставьте HC-SR04 пинами вверх. Он должен смотреть прямо вперёд, параллельно полу.", "Положите аккумулятор 2S между моторами, проводами назад. Пока ничего не подключайте.", "Застегните ремешок, чтобы аккумулятор не ездил."],
        check: "Датчик смотрит прямо вперёд, а не в пол.", mistake: "Наклонённый вниз датчик видит пол как стену в полуметре, и ровер постоянно останавливается.",
      },
      upper: {
        title: "Поставьте верхнюю палубу", short: "Верхняя палуба", intro: "Шесть латунных стоек держат вторую палубу на 30 мм выше первой. Провода моторов нужно вывести через центральное отверстие до того, как вы её закроете.",
        tasks: ["Поставьте на нижнюю палубу шесть стоек 30 мм и закрепите каждую винтом снизу.", "Выведите все восемь проводов моторов через центральное отверстие и опустите палубу на стойки.", "Закрепите палубу шестью винтами."],
        check: "Через палубу выходят четыре пары проводов, и метки на месте.", mistake: "Провод, зажатый под палубой. Прежде чем затянуть винты, слегка потяните каждую пару: она должна двигаться свободно.",
      },
      boards: {
        title: "Платы и выключатель", short: "Платы", intro: "Драйвер моторов L298N стоит ближе к носу, рядом с проводами моторов. Arduino ставим сзади, USB-портом наружу.",
        tasks: ["Прикрутите L298N к четырём коротким стойкам. Перемычки ENA и ENB пока не снимайте.", "Поставьте Arduino Uno на три стойки, USB-портом назад, и прикрутите.", "Закрепите выключатель у левого края, чтобы до него было легко дотянуться."],
        check: "Ничего металлического не касается плат снизу.", mistake: "Прикручивать плату прямо к палубе. Тогда нагрузка идёт на пайку, поэтому всегда ставьте стойки.",
      },
      motorWires: {
        title: "Подключите моторы", short: "Провода моторов", intro: "Ровер поворачивает как танк, поэтому ему нужны только две скорости: левого борта и правого. Оба мотора одного борта подключены к одному каналу драйвера.",
        tasks: ["Левый борт: оба красных провода в OUT1, оба чёрных в OUT2.", "Правый борт: оба красных провода в OUT3, оба чёрных в OUT4.", "Затяните четыре клеммы и потяните за каждый провод. Ни один не должен выйти."],
        check: "В каждой клемме OUT1–OUT4 по два провода.", mistake: "Один мотор из пары подключён наоборот. Тогда колёса этого борта мешают друг другу и встают.",
      },
      signals: {
        title: "Подключите сигналы", short: "Сигналы", intro: "По десяти тонким проводам идут команды и показания датчика. ENA и ENB задают скорость борта, пины IN его направление.",
        tasks: ["Снимите с драйвера перемычки ENA и ENB. Пока они стоят, моторы всегда работают на полной скорости.", "Левый борт: ENA к D5, IN1 к D7, IN2 к D8.", "Правый борт: ENB к D6, IN3 к D9, IN4 к D10.", "Датчик: VCC к 5V, GND к GND, TRIG к D11, ECHO к D12."],
        check: "Провода скорости стоят на D5 и D6: оба пина умеют ШИМ.", mistake: "Перепутаны TRIG и ECHO. Датчик не отвечает, скетч получает 999 см, и ровер едет в стену.",
      },
      power: {
        title: "Питание и земля", short: "Питание", intro: "Плюс аккумулятора идёт через выключатель, а затем в два места: на драйвер и на Arduino. Все «земли» сходятся на клемме GND драйвера.",
        tasks: ["Переведите выключатель в положение «выключено». Подключите плюс аккумулятора к его среднему контакту C.", "От контакта 1 проведите один провод к клемме 12V драйвера, другой к VIN на Arduino.", "Подключите минус аккумулятора к клемме GND драйвера.", "От той же клеммы GND проведите провод к GND на Arduino.", "Сверьте каждый провод со списком и включите питание. Перемычку 5V-EN на драйвере оставьте, клемму 5V не подключайте."],
        check: "Горят светодиод L298N и ON на Arduino.", mistake: "Перепутаны плюс и минус аккумулятора. Драйвер и Arduino могут сгореть сразу, поэтому проверьте цвета до включения.",
      },
      code: {
        title: "Загрузите скетч", short: "Код", intro: "Первую проверку делаем с колёсами в воздухе. Тогда из-за неверного провода машина не уедет со стола.",
        tasks: ["Поставьте машину на коробку, чтобы все четыре колеса висели.", "Подключите USB, выберите в Arduino IDE плату Arduino Uno и её порт, загрузите скетч.", "Откройте Serial Monitor на 9600 бод. Все четыре колеса должны крутиться вперёд. Если одно крутится назад, поменяйте два провода этого мотора. Если весь борт, поменяйте два его провода OUT.", "Выключите питание, отсоедините кабель, проверьте винты и поставьте машину на пол."],
        check: "В Serial Monitor идут строки вроде «clear 182 cm, pwm 200».", mistake: "Сразу проверять на полу. Если хоть один мотор подключён наоборот, ровер крутится на месте или едет в стену на полной скорости.",
      },
      drive: { title: "Поехали", short: "Заезд", intro: "Машина выполняет скетч из гайда строка за строкой: с его задержками, тремя замерами датчика и поворотами. Измените число и посмотрите, что будет на полу.", tasks: [], check: "", mistake: "" },
    },
    kit: {
      decks: { name: "Акриловые палубы", why: "Две пластины, на которых держится всё" }, motors: { name: "Моторы TT", why: "По одному на колесо, 3–6 В" }, brackets: { name: "Кронштейны моторов", why: "По два на мотор" },
      wheels: { name: "Колёса 65 мм", why: "Резиновые шины на жёлтых дисках" }, standoffs: { name: "Латунные стойки", why: "Шесть по 30 мм, семь по 6 мм" }, screws: { name: "Винты, болты и гайки", why: "Все M3" },
      driver: { name: "Драйвер моторов L298N", why: "Питает обе пары моторов, по 2 А" }, uno: { name: "Arduino Uno", why: "Выполняет скетч" }, sensor: { name: "HC-SR04 с кронштейном", why: "Измеряет расстояние впереди" },
      battery: { name: "Аккумулятор 2S и ремешок", why: "7,4 В, от 2200 мА·ч" }, switch: { name: "Выключатель", why: "SPDT, на ток от 3 А" }, jumpers: { name: "Соединительные провода", why: "Для сигналов и датчика" },
      leads: { name: "Красный и чёрный провод", why: "Для моторов и питания" }, usb: { name: "USB-кабель", why: "Для загрузки скетча" },
    },
    needs: { decks: "Акриловая палуба", motors: "Мотор TT", brackets: "Кронштейн мотора", bolt30: "Болт M3×30", nut: "Гайка M3", wheels: "Колесо", sensor: "Датчик HC-SR04", sensorBracket: "Кронштейн датчика", battery: "Аккумулятор 2S, 7,4 В", strap: "Ремешок", post30: "Стойка 30 мм", post6: "Стойка 6 мм", screw: "Винт M3", driver: "Драйвер L298N", uno: "Arduino Uno", switch: "Выключатель", leads: "Красный или чёрный провод", jumpers: "Соединительный провод", usb: "USB-кабель" },
    parts: { have: (n, all) => `Есть ${n} из ${all}`, tick: (n) => `У меня есть: ${n}`, owned: "Есть в верстаке", fromBench: "Отметить детали из моего верстака", shop: "Список покупок" },
    owners: { uno: "Uno", drv: "L298N", us: "HC-SR04", bat: "Аккумулятор", sw: "Выключатель", m_fl: "Мотор FL", m_rl: "Мотор RL", m_fr: "Мотор FR", m_rr: "Мотор RR" },
    wires: { title: "Провода этого шага", how: "Наведите на строку, чтобы увидеть провод на машине.", show: (a, b) => `Показать провод от ${a} к ${b}` },
    code: { title: "Скетч", copy: "Копировать", copied: "Скопировано", serial: "Serial Monitor" },
    drive: {
      mode: "Кто управляет", sketch: "Скетч", manual: "Я", stop: "Стоп", stick: "Джойстик", keys: "Двигайте джойстик или используйте стрелки и WASD.", speed: "Скорость",
      distance: "Расстояние", pwm: "ШИМ", bumps: "Удары", floor: "Осмотрено", cm: "см", none: "нет эха",
      goal: "Цель: осмотреть 60% пола без единого удара.", goalDone: "Цель достигнута: 60% пола без единого удара.", tuneTitle: "Настройте скетч", tuneHow: "Изменения действуют сразу, даже на ходу.",
      tune: { CRUISE: "Скорость на свободном полу, 0–255", STOP_CM: "На таком расстоянии останавливается", SLOW_CM: "Отсюда начинает замедляться", TURN_MS: "Длительность одного взгляда вбок" }, reset: "Как в гайде", copy: "Копировать скетч с этими числами", copied: "Скопировано",
      map: "Карта испытательного пола", mapHow: "Перетащите препятствия и соберите свою трассу.", layout: "Другая трасса", again: "На старт", top: "Сверху", follow: "За машиной", log: "Serial Monitor", logEmpty: "Запустите скетч, и здесь появятся его сообщения.", clear: "Очистить", idle: "Нажмите «Скетч», и машина поедет сама.",
    },
    repair: { title: "Ремонтный бокс", body: "Wi-Fi-машинка на ESP32: 20 проводов, мультиметр и шесть сломанных машин, которые нужно починить.", cta: "Открыть ремонтный бокс" },
    noGl: { title: "3D здесь недоступно", body: "В этом браузере или устройстве выключен WebGL. Шаги можно прочитать ниже, а в гайде есть схема подключения." },
    promo: { title: "Соберите ровер в 3D", body: "Одиннадцать шагов от россыпи деталей до машины, которая ездит сама. Посмотрите, как встаёт каждая деталь, проследите все 23 провода, а потом измените скетч и проверьте его на полу.", cta: "Открыть мастерскую", alt: "3D-модель полноприводного ровера на Arduino со всеми проводами", guide: "Сначала собрать в 3D" },
  },
  kk: {
    title: "3D шеберхана",
    lead: "Arduino-дағы төрт доңғалақты роверді браузерде құрастырыңыз: әр бұранда, әр сым, содан кейін сынақ еденіндегі нағыз скетч.",
    honest: "Бұл оқуға арналған жеңілдетілген модель. Бөлшектер, пиндер мен код нұсқаулықтан алынған, бірақ біз бұл роверді шынайы түрде сынаған жоқпыз, сондықтан өзіңіздікін қоспас бұрын бәрін тексеріңіз.",
    guide: "Толық нұсқаулықты ашу", loading: "Бөлшектерді жайып жатырмыз…", scene: (s) => `3D көрініс: ${s}`,
    step: (n, all) => `${n}/${all} қадам`, stepsLabel: "Құрастыру қадамдары",
    need: "Керек болады", todo: "Не істеу керек", check: "Тексеру", mistake: "Жиі кездесетін қате", back: "Артқа", next: (s) => `Келесі: ${s}`, keys: "қадамдар", restart: "Басынан бастау",
    doneTask: (n) => `${n}-тармақ дайын`, replay: (n) => `${n}-тармақты қайта көрсету`, progress: (n, all) => `${all} тармақтың ${n} дайын`,
    view: { play: "Көру", pause: "Кідірту", again: "Қайта көру", speed: "Жылдамдық", zoomIn: "Жақындату", zoomOut: "Алыстату", explode: "Бөлшектеу", collapse: "Қайта жинау", reset: "Көріністі қайтару", labels: "Жазулар", soundOn: "Дыбысты қосу", soundOff: "Дыбысты өшіру", time: "Осы қадамдағы уақыт", hint: "Бұру үшін сүйреңіз; дөңгелек не екі саусақ масштабты өзгертеді" },
    steps: {
      parts: { title: "Бөлшектерді жайыңыз", short: "Бөлшектер", intro: "Ровердің барлық бөлшегі төсеніште жатыр. Бөлшекті табу үшін жолды көрсетіңіз немесе не екенін білу үшін бөлшекті басыңыз. Өзіңізде барын белгілеңіз.", tasks: [], check: "", mistake: "" },
      motors: {
        title: "Моторларды орнатыңыз", short: "Моторлар", intro: "Әр доңғалақтың өз редукторлы моторы бар. Сымдарды қазір дәнекерлеңіз: жоғарғы палуба орнаған соң түйіспелерге жету қиын.",
        tasks: ["Әр моторға қызыл және қара сым дәнекерлеңіз. Қызыл сым әрқашан бір түйіспеде болсын. Жұптарға белгі қойыңыз: FL, RL, FR, RR.", "Төменгі палубаны тұғырға қойып, ойықтарына сегіз кронштейн салыңыз.", "Әр моторды екі кронштейннің арасына, түйіспелерін көліктің ортасына қаратып қойыңыз.", "Әр мотор мен оның кронштейндері арқылы екі M3×30 болт өткізіп, сомындарын бұраңыз."],
        check: "Төрт осьтің бәрі сыртқа тік қарап тұр, сегіз сым ортада жиналған.", mistake: "Белгісіз сымдар. Палуба жабылған соң қай жұптың қай доңғалақтікі екенін ажырату қиын.",
      },
      wheels: {
        title: "Доңғалақтарды кигізіңіз", short: "Доңғалақтар", intro: "Күпшектің тесігінде осьтегідей жалпақ қырлар бар. Олар сәйкес келгенде ғана доңғалақ киіледі.",
        tasks: ["Жалпақ қырларды сәйкестендіріп, әр оське доңғалақ кигізіңіз. Басқан кезде моторды екінші жағынан ұстап тұрыңыз.", "Тұғырды алып, көлікті үстелге қойып жүргізіп көріңіз. Төрт доңғалақ та бірдей жеңіл айналуы керек."],
        check: "Бірде-бір шина палубаға не болтқа үйкелмейді.", mistake: "Тығыз доңғалақты күштеп кигізу. Редуктор сынып кетуі мүмкін: доңғалақты шығарып, жалпақ қырларын тексеріңіз.",
      },
      lower: {
        title: "Датчик пен аккумулятор", short: "Төменгі палуба", intro: "Ауыр аккумулятор төменде әрі ортада тұрады, сонда көлік аударылмайды. Қашықтық датчигі ең алдына қойылады.",
        tasks: ["Датчик кронштейнін алдыңғы шетке екі бұрандамен бекітіңіз.", "HC-SR04-ті пиндерін жоғары қаратып салыңыз. Ол тура алға, еденге параллель қарауы керек.", "2S аккумуляторын моторлардың арасына, сымдарын артқа қаратып қойыңыз. Әзірге ештеңе қоспаңыз.", "Аккумулятор жылжымауы үшін белбеуін тартыңыз."],
        check: "Датчик еденге емес, тура алға қарайды.", mistake: "Төмен еңкейген датчик еденді жарты метр алдағы қабырға деп көреді де, ровер үнемі тоқтай береді.",
      },
      upper: {
        title: "Жоғарғы палубаны қойыңыз", short: "Жоғарғы палуба", intro: "Алты жез тірек екінші палубаны біріншіден 30 мм жоғары ұстайды. Палубаны жаппас бұрын мотор сымдарын орталық тесіктен шығару керек.",
        tasks: ["Төменгі палубаға алты 30 мм тірек қойып, әрқайсысын астынан бұрандамен бекітіңіз.", "Сегіз мотор сымының бәрін орталық тесіктен шығарып, палубаны тіректерге түсіріңіз.", "Палубаны алты бұрандамен бекітіңіз."],
        check: "Палуба арқылы төрт жұп сым шығады, белгілері орнында.", mistake: "Палуба астында қысылған сым. Бұрандаларды тартпас бұрын әр жұпты сәл тартып көріңіз: ол еркін жылжуы керек.",
      },
      boards: {
        title: "Платалар мен қосқыш", short: "Платалар", intro: "L298N мотор драйвері алға жақын, мотор сымдарының қасында тұрады. Arduino артқа, USB порты сыртқа қарап қойылады.",
        tasks: ["L298N-ды төрт қысқа тірекке бұраңыз. ENA және ENB секіргіштерін әзірге алмаңыз.", "Arduino Uno-ны үш тірекке, USB портын артқа қаратып қойып, бұрандалаңыз.", "Қосқышты сол жақ шетке, қол тез жететін жерге бекітіңіз."],
        check: "Платалардың астына ешқандай металл тимейді.", mistake: "Платаны тікелей палубаға бұрау. Онда салмақ дәнекерге түседі, сондықтан әрқашан тірек қойыңыз.",
      },
      motorWires: {
        title: "Моторларды қосыңыз", short: "Мотор сымдары", intro: "Ровер танк сияқты бұрылады, сондықтан оған екі жылдамдық қана керек: сол жақ пен оң жақ. Бір жақтың екі моторы драйвердің бір арнасына қосылады.",
        tasks: ["Сол жақ: екі қызыл сым OUT1-ге, екі қара сым OUT2-ге.", "Оң жақ: екі қызыл сым OUT3-ке, екі қара сым OUT4-ке.", "Төрт клемманың бұрандасын тартып, әр сымды тартып көріңіз. Біреуі де шықпауы керек."],
        check: "OUT1–OUT4 клеммаларының әрқайсысында екі сымнан.", mistake: "Жұптың бір моторы керісінше қосылған. Сонда сол жақтың доңғалақтары бір-біріне кедергі жасап, тоқтап қалады.",
      },
      signals: {
        title: "Сигналдарды қосыңыз", short: "Сигналдар", intro: "Он жіңішке сым командалар мен датчик көрсеткіштерін тасиды. ENA мен ENB жақтың жылдамдығын, IN пиндері бағытын береді.",
        tasks: ["Драйверден ENA және ENB секіргіштерін алыңыз. Олар тұрғанда моторлар үнемі толық жылдамдықпен айналады.", "Сол жақ: ENA → D5, IN1 → D7, IN2 → D8.", "Оң жақ: ENB → D6, IN3 → D9, IN4 → D10.", "Датчик: VCC → 5V, GND → GND, TRIG → D11, ECHO → D12."],
        check: "Жылдамдық сымдары D5 пен D6-да: екі пин де ШИМ бере алады.", mistake: "TRIG пен ECHO ауысып кеткен. Датчик жауап бермейді, скетч 999 см алады да, ровер қабырғаға соғылады.",
      },
      power: {
        title: "Қуат және жер", short: "Қуат", intro: "Аккумулятор плюсы қосқыш арқылы екі жерге барады: драйверге және Arduino-ға. Барлық «жер» драйвердің GND клеммасында қосылады.",
        tasks: ["Қосқышты «өшірулі» күйге қойыңыз. Аккумулятор плюсын оның ортаңғы C түйіспесіне қосыңыз.", "1-түйіспеден бір сымды драйвердің 12V клеммасына, екіншісін Arduino-дағы VIN-ге тартыңыз.", "Аккумулятор минусын драйвердің GND клеммасына қосыңыз.", "Сол GND клеммасынан Arduino-дағы GND-ге сым тартыңыз.", "Әр сымды тізіммен салыстырып, қуатты қосыңыз. Драйвердегі 5V-EN секіргішін қалдырыңыз, 5V клеммасын қоспаңыз."],
        check: "L298N шамы мен Arduino-ның ON шамы жанып тұр.", mistake: "Аккумулятордың плюсы мен минусы ауысып кеткен. Драйвер мен Arduino бірден күюі мүмкін, сондықтан қоспас бұрын түстерді тексеріңіз.",
      },
      code: {
        title: "Скетчті жүктеңіз", short: "Код", intro: "Алғашқы сынақты доңғалақтар ауада тұрғанда жасаңыз. Сонда қате сым көлікті үстелден құлатпайды.",
        tasks: ["Төрт доңғалағы да бос тұруы үшін көлікті қорапқа қойыңыз.", "USB қосып, Arduino IDE-де Arduino Uno мен оның портын таңдап, скетчті жүктеңіз.", "Serial Monitor-ды 9600 бодта ашыңыз. Төрт доңғалақ та алға айналуы керек. Біреуі кері айналса, сол мотордың екі сымын ауыстырыңыз. Бүкіл жақ кері айналса, оның екі OUT сымын ауыстырыңыз.", "Қуатты өшіріп, кабельді ажыратып, бұрандаларды тексеріп, көлікті еденге қойыңыз."],
        check: "Serial Monitor-да «clear 182 cm, pwm 200» сияқты жолдар шығады.", mistake: "Бірден еденде сынау. Бір мотор болса да керісінше қосылса, ровер орнында айналады немесе қабырғаға толық жылдамдықпен соғылады.",
      },
      drive: { title: "Жүргізіп көріңіз", short: "Жүру", intro: "Көлік нұсқаулықтағы скетчті жолма-жол орындайды: кідірістерімен, датчиктің үш өлшемімен және бұрылыстарымен. Бір санды өзгертіп, еденде не болатынын көріңіз.", tasks: [], check: "", mistake: "" },
    },
    kit: {
      decks: { name: "Акрил палубалар", why: "Бәрін ұстап тұратын екі пластина" }, motors: { name: "TT моторлары", why: "Әр доңғалаққа біреуден, 3–6 В" }, brackets: { name: "Мотор кронштейндері", why: "Әр моторға екеуден" },
      wheels: { name: "Доңғалақтар, 65 мм", why: "Сары дискідегі резеңке шиналар" }, standoffs: { name: "Жез тіректер", why: "Алтауы 30 мм, жетеуі 6 мм" }, screws: { name: "Бұрандалар, болттар, сомындар", why: "Бәрі M3" },
      driver: { name: "L298N мотор драйвері", why: "Екі мотор жұбын қоректендіреді, 2 А-ден" }, uno: { name: "Arduino Uno", why: "Скетчті орындайды" }, sensor: { name: "HC-SR04 және кронштейні", why: "Алдағы қашықтықты өлшейді" },
      battery: { name: "2S аккумуляторы мен белбеуі", why: "7,4 В, 2200 мА·сағ не одан көп" }, switch: { name: "Қосқыш", why: "SPDT, 3 А не одан жоғары токқа" }, jumpers: { name: "Жалғағыш сымдар", why: "Сигналдар мен датчикке" },
      leads: { name: "Қызыл және қара сым", why: "Моторлар мен қуатқа" }, usb: { name: "USB кабелі", why: "Скетчті жүктейді" },
    },
    needs: { decks: "Акрил палуба", motors: "TT моторы", brackets: "Мотор кронштейні", bolt30: "M3×30 болт", nut: "M3 сомын", wheels: "Доңғалақ", sensor: "HC-SR04 датчигі", sensorBracket: "Датчик кронштейні", battery: "2S аккумуляторы, 7,4 В", strap: "Белбеу", post30: "Тірек, 30 мм", post6: "Тірек, 6 мм", screw: "M3 бұранда", driver: "L298N драйвері", uno: "Arduino Uno", switch: "Қосқыш", leads: "Қызыл не қара сым", jumpers: "Жалғағыш сым", usb: "USB кабелі" },
    parts: { have: (n, all) => `${all} түрдің ${n} бар`, tick: (n) => `Менде бар: ${n}`, owned: "Верстағыңызда бар", fromBench: "Верстағымдағы бөлшектерді белгілеу", shop: "Сатып алу тізімі" },
    owners: { uno: "Uno", drv: "L298N", us: "HC-SR04", bat: "Аккумулятор", sw: "Қосқыш", m_fl: "FL моторы", m_rl: "RL моторы", m_fr: "FR моторы", m_rr: "RR моторы" },
    wires: { title: "Осы қадамның сымдары", how: "Сымды көліктен көру үшін жолды көрсетіңіз.", show: (a, b) => `Сымды көрсету: ${a} → ${b}` },
    code: { title: "Скетч", copy: "Көшіру", copied: "Көшірілді", serial: "Serial Monitor" },
    drive: {
      mode: "Кім басқарады", sketch: "Скетч", manual: "Мен", stop: "Тоқта", stick: "Джойстик", keys: "Джойстикті жылжытыңыз немесе көрсеткілер мен WASD пернелерін қолданыңыз.", speed: "Жылдамдық",
      distance: "Қашықтық", pwm: "ШИМ", bumps: "Соғылу", floor: "Қаралды", cm: "см", none: "жаңғырық жоқ",
      goal: "Мақсат: бірде-бір соғылмай еденнің 60%-ын қарау.", goalDone: "Мақсатқа жеттіңіз: соғылмай еденнің 60%-ы қаралды.", tuneTitle: "Скетчті баптаңыз", tuneHow: "Өзгерістер бірден, жүріп келе жатқанда да әсер етеді.",
      tune: { CRUISE: "Бос едендегі жылдамдық, 0–255", STOP_CM: "Осы қашықтықта тоқтайды", SLOW_CM: "Осы жерден баяулай бастайды", TURN_MS: "Бір жаққа қарау ұзақтығы" }, reset: "Нұсқаулықтағыдай", copy: "Скетчті осы сандармен көшіру", copied: "Көшірілді",
      map: "Сынақ еденінің картасы", mapHow: "Кедергілерді сүйреп, өз трассаңызды жасаңыз.", layout: "Басқа трасса", again: "Басына қайту", top: "Үстінен", follow: "Көліктің артынан", log: "Serial Monitor", logEmpty: "Скетчті іске қоссаңыз, хабарлары осында шығады.", clear: "Тазалау", idle: "«Скетч» түймесін бассаңыз, көлік өзі жүреді.",
    },
    repair: { title: "Жөндеу боксы", body: "ESP32-дегі Wi-Fi көлік: 20 сым, мультиметр және жөндеуді күтіп тұрған алты бұзылған көлік.", cta: "Жөндеу боксын ашу" },
    noGl: { title: "Мұнда 3D жұмыс істемейді", body: "Бұл браузерде немесе құрылғыда WebGL өшірулі. Қадамдарды төменнен оқи аласыз, ал нұсқаулықта қосылу сызбасы бар." },
    promo: { title: "Роверді 3D-де құрастырыңыз", body: "Шашылған бөлшектерден өзі жүретін көлікке дейін он бір қадам. Әр бөлшектің қалай орнайтынын көріп, 23 сымның бәрін қадағалаңыз, содан кейін скетчті өзгертіп, еденде сынаңыз.", cta: "Шеберхананы ашу", alt: "Arduino-дағы төрт доңғалақты ровердің барлық сымдары бар 3D моделі", guide: "Алдымен 3D-де құрастыру" },
  },
});
