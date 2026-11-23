import type { GuideContent } from "../../lib/content/schema.ts";

export default {
  slug: "pi5-motion-night-light",
  status: "unverified",
  platform: "raspberry_pi",
  board: "raspberry-pi-5",
  category: "home",
  robotics: false,
  difficulty: "beginner",
  hours: 1,
  costUsd: 72,
  xpReward: 120,
  title: {
    en: "Raspberry Pi 5 Motion Night Light",
    ru: "Ночник с датчиком движения на Raspberry Pi 5",
    kk: "Raspberry Pi 5-тегі қозғалыс датчигі бар түнгі шам",
  },
  summary: {
    en: "A PIR sensor notices you walk past and a light sensor tells day from night. In the dark the Pi 5 switches a warm LED on for 30 seconds, and every new movement keeps it on; in daylight it stays off.",
    ru: "PIR-датчик замечает, что вы прошли мимо, а датчик освещённости отличает день от ночи. В темноте Pi 5 включает тёплый светодиод на 30 секунд, и каждое новое движение продлевает свет; днём он не загорается.",
    kk: "PIR датчигі сіздің жаныңыздан өткеніңізді байқайды, ал жарық датчигі күнді түннен ажыратады. Қараңғыда Pi 5 жылы жарық диодын 30 секундқа қосады, әр жаңа қозғалыс жарықты ұзартады; күндіз ол жанбайды.",
  },
  parts: [
    { component: "raspberry-pi-5", qty: 1, spec: { en: "any RAM size, Raspberry Pi OS Bookworm, 27 W (5.1 V 5 A) USB-C supply", ru: "любой объём RAM, Raspberry Pi OS Bookworm, блок питания USB-C 27 Вт (5,1 В 5 А)", kk: "кез келген RAM көлемі, Raspberry Pi OS Bookworm, 27 Вт (5,1 В 5 А) USB-C қуат блогы" }, role: { en: "Reads both sensors and drives the light", ru: "Читает оба датчика и управляет светом", kk: "Екі датчикті оқып, жарықты басқарады" } },
    { component: "pir-hc-sr501", qty: 1, spec: { en: "HC-SR501, 3-pin", ru: "HC-SR501, 3 вывода", kk: "HC-SR501, 3 шықпа" }, role: { en: "Notices movement up to about 5 m away", ru: "Замечает движение примерно до 5 м", kk: "Шамамен 5 м-ге дейінгі қозғалысты байқайды" } },
    { component: "ldr-module", qty: 1, spec: { en: "LM393 light sensor module with a DO pin", ru: "модуль датчика света на LM393 с выводом DO", kk: "DO шықпасы бар LM393 жарық датчигі модулі" }, role: { en: "Tells day from night", ru: "Отличает день от ночи", kk: "Күнді түннен ажыратады" } },
    { component: "led", qty: 1, spec: { en: "5 mm, warm yellow", ru: "5 мм, тёплый жёлтый", kk: "5 мм, жылы сары" }, role: { en: "The night light", ru: "Сам ночник", kk: "Түнгі шамның өзі" } },
    { component: "resistor", qty: 1, spec: { en: "220 Ω, ¼ W", ru: "220 Ом, ¼ Вт", kk: "220 Ом, ¼ Вт" }, role: { en: "LED current limit (~5 mA at 3.3 V)", ru: "Ограничение тока светодиода (~5 мА при 3,3 В)", kk: "Жарық диодының тогын шектеу (3,3 В-та ~5 мА)" } },
    { component: "breadboard", qty: 1, spec: { en: "half size", ru: "половинка", kk: "жартылай" }, role: { en: "Assembly", ru: "Сборка", kk: "Құрастыру" } },
    { component: "jumper-wires", qty: 10, spec: { en: "female-female and female-male", ru: "мама-мама и мама-папа", kk: "аналық-аналық және аналық-аталық" }, role: { en: "Pi header to the sensors and the breadboard", ru: "От разъёма Pi к датчикам и макетке", kk: "Pi ағытпасынан датчиктерге және макет тақтасына" } },
  ],
  instances: [
    { id: "pir", component: "pir-hc-sr501", label: "PIR" },
    { id: "ldr", component: "ldr-module", label: "Light" },
    { id: "r1", component: "resistor", label: "220 Ω" },
    { id: "lamp", component: "led", label: "Night light" },
  ],
  connections: [
    { from: "board.5V", to: "pir.VCC", color: "red", note: { en: "pin 2, the PIR needs 5 V", ru: "пин 2, PIR-датчику нужно 5 В", kk: "2-пин, PIR датчигіне 5 В керек" } },
    { from: "pir.GND", to: "board.GND", color: "black", note: { en: "pin 6", ru: "пин 6", kk: "6-пин" } },
    { from: "pir.OUT", to: "board.GPIO4", color: "yellow", note: { en: "pin 7; the PIR output is 3.3 V", ru: "пин 7; выход PIR-датчика 3,3 В", kk: "7-пин; PIR шығысы 3,3 В" } },
    { from: "board.3V3", to: "ldr.VCC", color: "red", note: { en: "pin 1: 3.3 V keeps DO at 3.3 V", ru: "пин 1: от 3,3 В выход DO тоже 3,3 В", kk: "1-пин: 3,3 В болғанда DO да 3,3 В" } },
    { from: "ldr.GND", to: "board.GND2", color: "black", note: { en: "pin 9", ru: "пин 9", kk: "9-пин" } },
    { from: "ldr.DO", to: "board.GPIO27", color: "blue", note: { en: "pin 13", ru: "пин 13", kk: "13-пин" } },
    { from: "board.GPIO17", to: "r1.A", color: "orange", note: { en: "pin 11", ru: "пин 11", kk: "11-пин" } },
    { from: "r1.B", to: "lamp.A", color: "orange", note: { en: "long leg of the LED", ru: "длинная ножка светодиода", kk: "жарық диодының ұзын аяғы" } },
    { from: "lamp.K", to: "board.GND3", color: "black", note: { en: "pin 14", ru: "пин 14", kk: "14-пин" } },
  ],
  steps: [
    {
      title: { en: "Get the Pi 5 ready", ru: "Подготовьте Pi 5", kk: "Pi 5-ті дайындаңыз" },
      body: {
        en: "Use Raspberry Pi OS Bookworm on a 27 W USB-C supply. gpiozero is already on the desktop image (on Lite: sudo apt install python3-gpiozero). On the Pi 5 the header is driven by the RP1 chip, so tutorials built on RPi.GPIO fail there; gpiozero reaches it through lgpio and works unchanged.",
        ru: "Используйте Raspberry Pi OS Bookworm и блок питания USB-C на 27 Вт. gpiozero уже есть в образе с рабочим столом (в Lite: sudo apt install python3-gpiozero). У Pi 5 разъёмом управляет чип RP1, поэтому уроки на RPi.GPIO там не работают; gpiozero обращается к нему через lgpio и работает без изменений.",
        kk: "Raspberry Pi OS Bookworm мен 27 Вт USB-C қуат блогын қолданыңыз. gpiozero жұмыс үстелі бар бейнеде бұрыннан бар (Lite нұсқасында: sudo apt install python3-gpiozero). Pi 5-те ағытпаны RP1 чипі басқарады, сондықтан RPi.GPIO-ға негізделген сабақтар онда жұмыс істемейді; gpiozero оған lgpio арқылы жетеді және өзгеріссіз жұмыс істейді.",
      },
      expect: { en: "python3 -c \"import gpiozero\" runs without an error.", ru: "python3 -c \"import gpiozero\" выполняется без ошибки.", kk: "python3 -c \"import gpiozero\" қатесіз орындалады." },
      mistake: { en: "Installing RPi.GPIO from pip on a Pi 5: it installs, then refuses to run on this board.", ru: "Ставить RPi.GPIO через pip на Pi 5: он установится, но откажется работать на этой плате.", kk: "Pi 5-ке RPi.GPIO-ны pip арқылы орнату: ол орнатылады, бірақ бұл тақтада жұмыс істеуден бас тартады." },
    },
    {
      title: { en: "Wire the motion sensor", ru: "Подключите датчик движения", kk: "Қозғалыс датчигін қосыңыз" },
      body: {
        en: "With the Pi off, connect the HC-SR501's VCC to 5V (pin 2), GND to pin 6 and OUT to GPIO4 (pin 7). The sensor needs 5 V to run, but its output is only 3.3 V, so it is safe for the Pi. Move the jumper to H (repeat trigger) and turn the time-delay knob fully anticlockwise: the script keeps the light on, the sensor only has to report movement.",
        ru: "При выключенном Pi соедините VCC датчика HC-SR501 с 5V (пин 2), GND с пином 6, а OUT с GPIO4 (пин 7). Датчику нужно 5 В для работы, но его выход всего 3,3 В, поэтому он безопасен для Pi. Переставьте перемычку в положение H (повторный запуск) и поверните ручку задержки до упора против часовой стрелки: свет держит скрипт, датчику нужно только сообщать о движении.",
        kk: "Pi өшірулі кезде HC-SR501 датчигінің VCC шықпасын 5V-қа (2-пин), GND-ді 6-пинге, ал OUT-ты GPIO4-ке (7-пин) қосыңыз. Датчиктің жұмыс істеуіне 5 В керек, бірақ оның шығысы небәрі 3,3 В, сондықтан ол Pi үшін қауіпсіз. Секіргішті H күйіне (қайта іске қосу) ауыстырып, кідіріс тұтқасын сағат тіліне қарсы соңына дейін бұраңыз: жарықты скрипт ұстайды, датчик тек қозғалыс туралы хабарласа жеткілікті.",
      },
      expect: { en: "Three wires from the PIR to pins 2, 6 and 7, with the jumper on H.", ru: "Три провода от PIR-датчика к пинам 2, 6 и 7, перемычка на H.", kk: "PIR датчигінен 2, 6 және 7-пиндерге үш сым, секіргіш H күйінде." },
      mistake: { en: "Mixing up VCC and GND on the PIR: the pin labels hide under the white dome, so lift it off and check before powering up.", ru: "Перепутать VCC и GND у PIR-датчика: подписи выводов спрятаны под белым куполом, снимите его и проверьте до включения.", kk: "PIR датчигінде VCC пен GND-ді шатастыру: шықпалардың жазулары ақ күмбездің астында, қосар алдында оны алып, тексеріңіз." },
    },
    {
      title: { en: "Wire the light sensor", ru: "Подключите датчик освещённости", kk: "Жарық датчигін қосыңыз" },
      body: {
        en: "Connect the light module's VCC to 3V3 (pin 1), GND to pin 9 and DO to GPIO27 (pin 13). Powering it from 3.3 V keeps its DO output at 3.3 V too. Leave AO unconnected: the Pi has no analog inputs. Turn on the Pi, cover the LDR with your hand and turn the module's blue knob until its small DO LED changes exactly when the room gets as dark as you want.",
        ru: "Соедините VCC модуля освещённости с 3V3 (пин 1), GND с пином 9, а DO с GPIO27 (пин 13). Питание от 3,3 В держит и выход DO на 3,3 В. AO оставьте свободным: у Pi нет аналоговых входов. Включите Pi, закройте фоторезистор ладонью и крутите синюю ручку модуля, пока его маленький светодиод DO не будет переключаться ровно при той темноте, которая вам нужна.",
        kk: "Жарық модулінің VCC шықпасын 3V3-ке (1-пин), GND-ді 9-пинге, ал DO-ны GPIO27-ге (13-пин) қосыңыз. 3,3 В-тан қоректендіру DO шығысын да 3,3 В-та ұстайды. AO-ны бос қалдырыңыз: Pi-де аналогтық кірістер жоқ. Pi-ді қосып, фоторезисторды алақаныңызбен жабыңыз да, модульдің кішкентай DO жарық диоды сізге керек қараңғылықта дәл ауысатындай көк тұтқасын бұраңыз.",
      },
      expect: { en: "The module's DO LED changes when you cover and uncover the sensor.", ru: "Светодиод DO на модуле переключается, когда вы закрываете и открываете датчик.", kk: "Датчикті жауып-ашқанда модульдегі DO жарық диоды ауысады." },
      mistake: { en: "Powering the module from 5V: its DO pin then sends 5 V into GPIO27, which can damage the Pi.", ru: "Питать модуль от 5V: тогда вывод DO подаёт 5 В на GPIO27, и это может повредить Pi.", kk: "Модульді 5V-тан қоректендіру: онда DO шықпасы GPIO27-ге 5 В береді, бұл Pi-ді зақымдауы мүмкін." },
    },
    {
      title: { en: "Add the light", ru: "Добавьте свет", kk: "Жарықты қосыңыз" },
      body: {
        en: "Connect GPIO17 (pin 11) to the 220 Ω resistor, the resistor to the LED's long leg, and the short leg to GND (pin 14). One LED is enough to find your way at night; for a brighter lamp, switch a 5 V LED strip with a relay or a transistor instead of more LEDs on the pin.",
        ru: "Соедините GPIO17 (пин 11) с резистором 220 Ом, резистор с длинной ножкой светодиода, а короткую ножку с GND (пин 14). Одного светодиода хватит, чтобы ориентироваться ночью; для яркой лампы управляйте 5-вольтовой светодиодной лентой через реле или транзистор, а не добавляйте светодиоды на пин.",
        kk: "GPIO17-ні (11-пин) 220 Ом резисторға, резисторды жарық диодының ұзын аяғына, ал қысқа аяғын GND-ге (14-пин) қосыңыз. Түнде жол табуға бір жарық диоды жетеді; жарығырақ шам үшін пинге қосымша жарық диодтарын қоспай, 5 В жарық диодты таспаны реле немесе транзистор арқылы басқарыңыз.",
      },
      expect: { en: "The LED and its resistor sit between pin 11 and pin 14.", ru: "Светодиод с резистором стоят между пинами 11 и 14.", kk: "Жарық диоды мен оның резисторы 11 және 14-пиндер арасында." },
      mistake: { en: "Leaving out the resistor: the LED and the GPIO pin are overloaded.", ru: "Обойтись без резистора: светодиод и пин GPIO перегружаются.", kk: "Резисторсыз қосу: жарық диоды мен GPIO пині шамадан тыс жүктеледі." },
    },
    {
      title: { en: "Run it and test", ru: "Запустите и проверьте", kk: "Іске қосып, тексеріңіз" },
      body: {
        en: "Save night_light.py and run python3 night_light.py. Give the PIR about a minute to settle after power-up. Cover the light sensor so the script reports dark, then wave a hand in front of the PIR: the LED comes on and stays on for 30 seconds after the last movement. Uncovered, the script reports the motion but leaves the light off.",
        ru: "Сохраните night_light.py и выполните python3 night_light.py. После включения дайте PIR-датчику около минуты освоиться. Закройте датчик освещённости, чтобы скрипт сообщил о темноте, и помашите рукой перед PIR: светодиод загорится и будет гореть 30 секунд после последнего движения. Если датчик открыт, скрипт сообщит о движении, но свет не включит.",
        kk: "night_light.py файлын сақтап, python3 night_light.py орындаңыз. Қосылғаннан кейін PIR датчигіне бір минуттай уақыт беріңіз. Скрипт қараңғы деп хабарлайтындай жарық датчигін жабыңыз да, PIR алдында қолыңызды бұлғаңыз: жарық диоды жанып, соңғы қозғалыстан кейін 30 секунд жанып тұрады. Датчик ашық болса, скрипт қозғалысты хабарлайды, бірақ жарықты қоспайды.",
      },
      expect: { en: "\"motion in the dark: light on\" and, 30 seconds later, \"light off\".", ru: "«motion in the dark: light on», а через 30 секунд «light off».", kk: "«motion in the dark: light on», ал 30 секундтан кейін «light off»." },
      mistake: { en: "Testing right after power-up: the PIR fires on its own for the first minute while it settles.", ru: "Проверять сразу после включения: первую минуту PIR-датчик срабатывает сам по себе, пока осваивается.", kk: "Қосқаннан кейін бірден тексеру: алғашқы минутта PIR датчигі өздігінен іске қосылады." },
    },
  ],
  code: [{
    filename: "night_light.py",
    language: "python",
    libraries: ["gpiozero"],
    source: `#!/usr/bin/env python3
"""Motion night light on a Raspberry Pi 5: in the dark, movement switches the LED on for ON_SECONDS."""
import sys
from signal import SIGTERM, pause, signal
from threading import Lock, Timer
from time import strftime

from gpiozero import LED, DigitalInputDevice, MotionSensor

PIR_PIN = 4          # physical pin 7, HC-SR501 OUT (3.3 V)
LDR_PIN = 27         # physical pin 13, light module DO
LED_PIN = 17         # physical pin 11, through 220 ohm to the LED
ON_SECONDS = 30      # how long the light stays on after the last movement
DARK_IS_HIGH = True  # most LM393 light modules pull DO high in the dark; set False if yours works the other way

light = LED(LED_PIN)
pir = MotionSensor(PIR_PIN)
dark = DigitalInputDevice(LDR_PIN, pull_up=None, active_state=DARK_IS_HIGH, bounce_time=0.2)
lock = Lock()
timer = None


def log(message):
    print(f"{strftime('%H:%M:%S')} {message}", flush=True)


def lights_out():
    global timer
    with lock:
        timer = None
        light.off()
    log("light off")


def motion():
    """Runs in gpiozero's callback thread each time the PIR reports movement."""
    global timer
    if not dark.is_active:
        log("motion, but it is light: staying off")
        return
    with lock:
        first = timer is None
        if not first:
            timer.cancel()          # movement again: keep the light on from now
        light.on()
        timer = Timer(ON_SECONDS, lights_out)
        timer.daemon = True
        timer.start()
    if first:
        log("motion in the dark: light on")


def main():
    signal(SIGTERM, lambda *_: sys.exit(0))
    log("night light ready: give the PIR about a minute to settle")
    log("it is dark now" if dark.is_active else "it is light now")
    dark.when_activated = lambda: log("it got dark")
    dark.when_deactivated = lambda: log("it got light")
    pir.when_motion = motion
    try:
        pause()
    except KeyboardInterrupt:
        pass
    finally:
        light.off()


if __name__ == "__main__":
    main()
`,
  }],
  troubleshooting: [
    {
      symptom: { en: "The script always says it is light, even in the dark", ru: "Скрипт всегда пишет, что светло, даже в темноте", kk: "Скрипт қараңғыда да үнемі жарық деп жазады" },
      cause: { en: "The module's threshold knob is set too low, or your module pulls DO low in the dark instead of high.", ru: "Порог на ручке модуля слишком низкий, или ваш модуль в темноте подтягивает DO к низкому уровню, а не к высокому.", kk: "Модуль тұтқасындағы шек тым төмен, немесе сіздің модуліңіз қараңғыда DO-ны жоғары емес, төмен деңгейге тартады." },
      fix: { en: "Turn the blue knob while covering the sensor until the DO LED changes. If the messages are the wrong way round, set DARK_IS_HIGH = False.", ru: "Крутите синюю ручку, закрывая датчик, пока не переключится светодиод DO. Если сообщения перепутаны местами, задайте DARK_IS_HIGH = False.", kk: "Датчикті жауып тұрып, DO жарық диоды ауысқанша көк тұтқаны бұраңыз. Хабарламалар керісінше болса, DARK_IS_HIGH = False деп орнатыңыз." },
    },
    {
      symptom: { en: "The light comes on when nobody is there", ru: "Свет включается, когда рядом никого нет", kk: "Ешкім жоқта жарық жанады" },
      cause: { en: "The PIR sees warm air from a heater or a vent, sunlight moving on the wall, or it sits right next to the Pi's Wi-Fi antenna.", ru: "PIR-датчик видит тёплый воздух от батареи или вентиляции, движение солнечного света по стене или стоит вплотную к антенне Wi-Fi у Pi.", kk: "PIR датчигі жылытқыштан немесе желдеткіштен шыққан жылы ауаны, қабырғадағы күн сәулесінің қозғалысын көреді немесе Pi-дің Wi-Fi антеннасының дәл жанында тұр." },
      fix: { en: "Point the sensor away from heat sources and windows, move it 10 cm or more from the Pi, and turn the sensitivity knob down a little.", ru: "Направьте датчик в сторону от источников тепла и окон, отодвиньте его от Pi на 10 см и больше и немного уменьшите чувствительность ручкой.", kk: "Датчикті жылу көздері мен терезелерден бұрып, Pi-ден 10 см-ден астам қашықтыққа жылжытыңыз және сезімталдық тұтқасын сәл азайтыңыз." },
    },
    {
      symptom: { en: "\"GPIO busy\" when the script starts", ru: "«GPIO busy» при запуске скрипта", kk: "Скрипт іске қосылғанда «GPIO busy»" },
      cause: { en: "An earlier copy of the script is still running and holds the pins.", ru: "Предыдущая копия скрипта ещё работает и держит пины.", kk: "Скрипттің алдыңғы көшірмесі әлі жұмыс істеп, пиндерді ұстап тұр." },
      fix: { en: "Stop it with pkill -f night_light.py and start again.", ru: "Остановите её командой pkill -f night_light.py и запустите снова.", kk: "Оны pkill -f night_light.py пәрменімен тоқтатып, қайта іске қосыңыз." },
    },
  ],
  safety: [
    { en: "Wire with the Pi powered off. Power the light module from 3V3, never 5V, so no 5 V reaches a GPIO pin: the Pi 5's GPIO is 3.3 V only.", ru: "Собирайте схему при выключенном Pi. Питайте модуль освещённости от 3V3, никогда от 5V, чтобы 5 В не попало на пин GPIO: GPIO у Pi 5 рассчитаны только на 3,3 В.", kk: "Схеманы Pi өшірулі кезде жинаңыз. Жарық модулін 5V-тан емес, 3V3-тен қоректендіріңіз, сонда GPIO пиніне 5 В түспейді: Pi 5-тің GPIO-сы тек 3,3 В-қа арналған." },
  ],
  simulation: {
    baud: 115200,
    lines: [
      "09:41:02 night light ready: give the PIR about a minute to settle",
      "09:41:02 it is light now",
      "09:44:15 motion, but it is light: staying off",
      "21:05:40 it got dark",
      "21:12:03 motion in the dark: light on",
      "21:12:33 light off",
    ],
    leds: [{ label: "LIGHT", color: "#FFC857" }],
  },
} satisfies GuideContent;
