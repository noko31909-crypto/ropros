import type { GuideContent } from "../../lib/content/schema.ts";

export default {
  slug: "pi5-pomodoro-timer",
  status: "unverified",
  platform: "raspberry_pi",
  board: "raspberry-pi-5",
  category: "tools",
  robotics: false,
  difficulty: "beginner",
  hours: 1.5,
  costUsd: 73,
  xpReward: 140,
  title: {
    en: "Raspberry Pi 5 Pomodoro Timer",
    ru: "Помодоро-таймер на Raspberry Pi 5",
    kk: "Raspberry Pi 5-тегі помодоро таймері",
  },
  summary: {
    en: "One button starts 25 minutes of focus under a red light, then a buzzer calls a 5-minute break under a green one, with a longer break every fourth round. The buzzer runs from 5 V through a transistor, the usual way to switch more than a GPIO pin can carry.",
    ru: "Одна кнопка запускает 25 минут работы под красным светом, затем пищалка объявляет 5-минутный перерыв под зелёным, а каждый четвёртый перерыв длиннее. Пищалка работает от 5 В через транзистор: так обычно включают нагрузку, которую пин GPIO не потянет.",
    kk: "Бір батырма қызыл жарықпен 25 минут жұмысты бастайды, содан кейін зуммер жасыл жарықпен 5 минуттық үзілісті жариялайды, ал әр төртінші үзіліс ұзағырақ. Зуммер 5 В-тан транзистор арқылы жұмыс істейді: GPIO пині көтере алмайтын жүктемені әдетте осылай қосады.",
  },
  parts: [
    { component: "raspberry-pi-5", qty: 1, spec: { en: "any RAM size, Raspberry Pi OS Bookworm, 27 W (5.1 V 5 A) USB-C supply", ru: "любой объём RAM, Raspberry Pi OS Bookworm, блок питания USB-C 27 Вт (5,1 В 5 А)", kk: "кез келген RAM көлемі, Raspberry Pi OS Bookworm, 27 Вт (5,1 В 5 А) USB-C қуат блогы" }, role: { en: "Keeps time and runs the lights and the buzzer", ru: "Отсчитывает время, управляет светом и пищалкой", kk: "Уақытты санап, жарық пен зуммерді басқарады" } },
    { component: "push-button", qty: 1, spec: { en: "6×6 mm tactile, or one big arcade button", ru: "тактовая 6×6 мм или одна большая аркадная", kk: "6×6 мм тактілі немесе бір үлкен аркадалық" }, role: { en: "Start, skip ahead, hold to reset", ru: "Старт, пропуск этапа, удержание для сброса", kk: "Бастау, кезеңді өткізу, қалпына келтіру үшін ұстау" } },
    { component: "led", qty: 2, spec: { en: "5 mm: red and green", ru: "5 мм: красный и зелёный", kk: "5 мм: қызыл және жасыл" }, role: { en: "Work and break", ru: "Работа и перерыв", kk: "Жұмыс және үзіліс" } },
    { component: "resistor", qty: 2, spec: { en: "220 Ω, ¼ W", ru: "220 Ом, ¼ Вт", kk: "220 Ом, ¼ Вт" }, role: { en: "LED current limit (~5 mA at 3.3 V)", ru: "Ограничение тока светодиодов (~5 мА при 3,3 В)", kk: "Жарық диодтарының тогын шектеу (3,3 В-та ~5 мА)" } },
    { component: "buzzer-active", qty: 1, spec: { en: "5 V active buzzer, 12 mm", ru: "активная пищалка 5 В, 12 мм", kk: "5 В белсенді зуммер, 12 мм" }, role: { en: "Calls the end of each phase", ru: "Объявляет конец каждого этапа", kk: "Әр кезеңнің аяқталғанын хабарлайды" } },
    { component: "npn-transistor", qty: 1, spec: { en: "2N2222 or BC547", ru: "2N2222 или BC547", kk: "2N2222 немесе BC547" }, role: { en: "Switches the 5 V buzzer from a 3.3 V pin", ru: "Включает пищалку 5 В от пина 3,3 В", kk: "5 В зуммерді 3,3 В пиннен қосады" } },
    { component: "resistor", qty: 1, spec: { en: "1 kΩ, ¼ W", ru: "1 кОм, ¼ Вт", kk: "1 кОм, ¼ Вт" }, role: { en: "Transistor base resistor (~2.6 mA)", ru: "Резистор базы транзистора (~2,6 мА)", kk: "Транзистор базасының резисторы (~2,6 мА)" } },
    { component: "breadboard", qty: 1, spec: { en: "half size", ru: "половинка", kk: "жартылай" }, role: { en: "Assembly", ru: "Сборка", kk: "Құрастыру" } },
    { component: "jumper-wires", qty: 10, spec: { en: "female-male", ru: "мама-папа", kk: "аналық-аталық" }, role: { en: "Pi header to breadboard", ru: "От разъёма Pi к макетке", kk: "Pi ағытпасынан макет тақтасына" } },
  ],
  instances: [
    { id: "btn", component: "push-button", label: "Start" },
    { id: "r_work", component: "resistor", label: "220 Ω" },
    { id: "led_work", component: "led", label: "Work" },
    { id: "r_break", component: "resistor", label: "220 Ω" },
    { id: "led_break", component: "led", label: "Break" },
    { id: "r_b", component: "resistor", label: "1 kΩ" },
    { id: "q1", component: "npn-transistor", label: "2N2222" },
    { id: "bz", component: "buzzer-active", label: "Buzzer" },
  ],
  connections: [
    { from: "board.GPIO23", to: "btn.1", color: "blue", note: { en: "pin 16, internal pull-up", ru: "пин 16, внутренняя подтяжка", kk: "16-пин, ішкі тарту" } },
    { from: "btn.2", to: "board.GND3", color: "black", note: { en: "pin 14", ru: "пин 14", kk: "14-пин" } },
    { from: "board.GPIO17", to: "r_work.A", color: "red", note: { en: "pin 11", ru: "пин 11", kk: "11-пин" } },
    { from: "r_work.B", to: "led_work.A", color: "red", note: { en: "long leg of the red LED", ru: "длинная ножка красного светодиода", kk: "қызыл жарық диодының ұзын аяғы" } },
    { from: "led_work.K", to: "board.GND2", color: "black", note: { en: "pin 9", ru: "пин 9", kk: "9-пин" } },
    { from: "board.GPIO27", to: "r_break.A", color: "green", note: { en: "pin 13", ru: "пин 13", kk: "13-пин" } },
    { from: "r_break.B", to: "led_break.A", color: "green", note: { en: "long leg of the green LED", ru: "длинная ножка зелёного светодиода", kk: "жасыл жарық диодының ұзын аяғы" } },
    { from: "led_break.K", to: "board.GND2", color: "black" },
    { from: "board.GPIO22", to: "r_b.A", color: "orange", note: { en: "pin 15", ru: "пин 15", kk: "15-пин" } },
    { from: "r_b.B", to: "q1.B", color: "orange" },
    { from: "q1.E", to: "board.GND", color: "black", note: { en: "pin 6; flat side facing you: E-B-C on 2N2222", ru: "пин 6; плоской стороной к себе: E-B-C у 2N2222", kk: "6-пин; жалпақ жағы өзіңізге қарай: 2N2222-де E-B-C" } },
    { from: "board.5V", to: "bz.+", color: "red", note: { en: "pin 2, long leg of the buzzer", ru: "пин 2, длинная ножка пищалки", kk: "2-пин, зуммердің ұзын аяғы" } },
    { from: "bz.-", to: "q1.C", color: "gray", note: { en: "the transistor switches the buzzer's ground side", ru: "транзистор коммутирует «землю» пищалки", kk: "транзистор зуммердің жер жағын коммутациялайды" } },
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
      title: { en: "Wire the button and the two lights", ru: "Подключите кнопку и два светодиода", kk: "Батырма мен екі жарық диодын қосыңыз" },
      body: {
        en: "With the Pi off, put the button across the centre gap: one leg to GPIO23 (pin 16), the diagonally opposite leg to GND (pin 14). Then GPIO17 (pin 11) through 220 Ω to the red LED and GPIO27 (pin 13) through 220 Ω to the green LED; both short legs go to GND (pin 9).",
        ru: "При выключенном Pi поставьте кнопку поперёк центральной канавки: одна ножка на GPIO23 (пин 16), ножка по диагонали на GND (пин 14). Затем GPIO17 (пин 11) через 220 Ом к красному светодиоду и GPIO27 (пин 13) через 220 Ом к зелёному; обе короткие ножки на GND (пин 9).",
        kk: "Pi өшірулі кезде батырманы орталық ойықтың үстінен қойыңыз: бір аяғы GPIO23-ке (16-пин), диагональ бойынша қарсы аяғы GND-ге (14-пин). Содан кейін GPIO17 (11-пин) 220 Ом арқылы қызыл жарық диодына және GPIO27 (13-пин) 220 Ом арқылы жасыл жарық диодына; екі қысқа аяқ та GND-ге (9-пин).",
      },
      expect: { en: "A button between pins 16 and 14, and two LEDs with resistors from pins 11 and 13 to pin 9.", ru: "Кнопка между пинами 16 и 14 и два светодиода с резисторами от пинов 11 и 13 к пину 9.", kk: "16 және 14-пиндер арасында батырма және 11 бен 13-пиндерден 9-пинге резисторлары бар екі жарық диоды." },
      mistake: { en: "Using two legs on the same side of a tactile button: they are always connected, so the timer sees a press all the time.", ru: "Взять две ножки с одной стороны тактовой кнопки: они всегда соединены, и таймер видит нажатие без перерыва.", kk: "Тактілі батырманың бір жағындағы екі аяқты алу: олар әрқашан жалғанған, сондықтан таймер үздіксіз басуды көреді." },
    },
    {
      title: { en: "Drive the 5 V buzzer through a transistor", ru: "Подключите пищалку 5 В через транзистор", kk: "5 В зуммерді транзистор арқылы қосыңыз" },
      body: {
        en: "The active buzzer is loud at 5 V and needs about 30 mA, more than a GPIO pin should give. Put its long leg (+) on 5V (pin 2) and its short leg (−) on the collector of the 2N2222. The emitter goes to GND (pin 6), and the base goes through 1 kΩ to GPIO22 (pin 15). When GPIO22 goes high, the transistor connects the buzzer to ground and it sounds.",
        ru: "Активная пищалка громко звучит от 5 В и берёт около 30 мА, больше, чем стоит давать с пина GPIO. Длинную ножку (+) поставьте на 5V (пин 2), короткую (−) на коллектор 2N2222. Эмиттер идёт на GND (пин 6), а база через 1 кОм на GPIO22 (пин 15). Когда на GPIO22 высокий уровень, транзистор соединяет пищалку с землёй, и она звучит.",
        kk: "Белсенді зуммер 5 В-та қатты дыбыстайды және шамамен 30 мА алады, бұл GPIO пинінен беруге болатыннан көп. Оның ұзын аяғын (+) 5V-қа (2-пин), ал қысқа аяғын (−) 2N2222 коллекторына қойыңыз. Эмиттер GND-ге (6-пин), ал база 1 кОм арқылы GPIO22-ге (15-пин) барады. GPIO22-де жоғары деңгей болғанда транзистор зуммерді жерге жалғайды да, ол дыбыстайды.",
      },
      expect: { en: "The buzzer stays silent when the Pi boots.", ru: "При загрузке Pi пищалка молчит.", kk: "Pi жүктелгенде зуммер үнсіз тұрады." },
      mistake: { en: "Turning the transistor the wrong way round: check E-B-C against its datasheet, as the order differs between models.", ru: "Перевернуть транзистор: сверьте порядок E-B-C с даташитом, у разных моделей он отличается.", kk: "Транзисторды теріс қою: E-B-C ретін деректер парағымен салыстырыңыз, әр модельде ол әртүрлі." },
    },
    {
      title: { en: "Run a quick test cycle", ru: "Прогоните быстрый тестовый цикл", kk: "Жылдам сынақ циклін өткізіңіз" },
      body: {
        en: "Save pomodoro.py, set MINUTE = 1 and run python3 pomodoro.py: each minute now lasts one second, so a full round takes half a minute. Press the button to start, watch red, then three beeps and green. A short press skips to the next phase; holding the button for 2 seconds resets the timer. Set MINUTE back to 60 when it all works.",
        ru: "Сохраните pomodoro.py, задайте MINUTE = 1 и выполните python3 pomodoro.py: теперь каждая минута длится секунду, и полный раунд занимает полминуты. Нажмите кнопку для старта, дождитесь красного, затем трёх сигналов и зелёного. Короткое нажатие переходит к следующему этапу, удержание кнопки 2 секунды сбрасывает таймер. Когда всё работает, верните MINUTE = 60.",
        kk: "pomodoro.py файлын сақтап, MINUTE = 1 деп орнатыңыз да, python3 pomodoro.py орындаңыз: енді әр минут бір секундқа созылады, толық раунд жарты минут алады. Бастау үшін батырманы басып, қызылды, содан кейін үш дыбыс пен жасылды күтіңіз. Қысқа басу келесі кезеңге өтеді, батырманы 2 секунд ұстау таймерді қалпына келтіреді. Бәрі жұмыс істегенде MINUTE = 60 мәнін қайтарыңыз.",
      },
      expect: { en: "\"work 1: 25 min\", three beeps, then \"break: 5 min\" under the green LED.", ru: "«work 1: 25 min», три сигнала, затем «break: 5 min» под зелёным светодиодом.", kk: "«work 1: 25 min», үш дыбыс, содан кейін жасыл жарық диодымен «break: 5 min»." },
      mistake: { en: "Leaving MINUTE = 1 after testing: the next focus session is over in 25 seconds.", ru: "Оставить MINUTE = 1 после теста: следующая рабочая сессия закончится через 25 секунд.", kk: "Сынақтан кейін MINUTE = 1 қалдыру: келесі жұмыс сессиясы 25 секундта аяқталады." },
    },
    {
      title: { en: "Make it start with the Pi", ru: "Запускайте вместе с Pi", kk: "Pi-мен бірге іске қосыңыз" },
      body: {
        en: "Run crontab -e and add the line @reboot python3 /home/pi/pomodoro.py (with your own user name and path). After a reboot the timer waits for the button, so the Pi works as a desk timer without a screen.",
        ru: "Выполните crontab -e и добавьте строку @reboot python3 /home/pi/pomodoro.py (со своим именем пользователя и путём). После перезагрузки таймер ждёт кнопку, и Pi работает настольным таймером без экрана.",
        kk: "crontab -e орындап, @reboot python3 /home/pi/pomodoro.py жолын қосыңыз (өз пайдаланушы атыңыз бен жолыңызбен). Қайта жүктелгеннен кейін таймер батырманы күтеді, сондықтан Pi экрансыз үстел таймері ретінде жұмыс істейді.",
      },
      expect: { en: "After a reboot the button starts a work session without opening a terminal.", ru: "После перезагрузки кнопка запускает работу без открытия терминала.", kk: "Қайта жүктелгеннен кейін батырма терминалды ашпай-ақ жұмысты бастайды." },
      mistake: { en: "Writing a relative path in crontab: cron starts in another folder and cannot find the script.", ru: "Указать в crontab относительный путь: cron стартует в другой папке и не находит скрипт.", kk: "crontab-та салыстырмалы жолды көрсету: cron басқа қалтадан басталып, скриптті таппайды." },
    },
  ],
  code: [{
    filename: "pomodoro.py",
    language: "python",
    libraries: ["gpiozero"],
    source: `#!/usr/bin/env python3
"""Pomodoro timer on a Raspberry Pi 5: 25 minutes of work, 5 of break, a long break every fourth round."""
import sys
from signal import SIGTERM, signal
from threading import Event
from time import monotonic, sleep

from gpiozero import LED, Button, DigitalOutputDevice

BUTTON_PIN = 23   # physical pin 16, other leg to GND (pin 14)
WORK_PIN = 17     # physical pin 11, red LED through 220 ohm
BREAK_PIN = 27    # physical pin 13, green LED through 220 ohm
BUZZER_PIN = 22   # physical pin 15, through 1 kohm to the transistor base
WORK_MIN, BREAK_MIN, LONG_BREAK_MIN = 25, 5, 15
MINUTE = 60       # seconds in a minute; set it to 1 to try a whole round in half a minute

work_led = LED(WORK_PIN)
break_led = LED(BREAK_PIN)
buzzer = DigitalOutputDevice(BUZZER_PIN)
button = Button(BUTTON_PIN, bounce_time=0.05, hold_time=2)
pressed = Event()   # a short press: start, or skip to the next phase
reset = Event()     # the button held for 2 seconds
held = {"now": False}


def on_held():
    held["now"] = True
    reset.set()


def on_released():
    if held["now"]:
        held["now"] = False   # the end of a long press is not a short press
        return
    pressed.set()


def beep(times):
    for _ in range(times):
        buzzer.on()
        sleep(0.15)
        buzzer.off()
        sleep(0.15)


def phase(name, minutes, led):
    """Light one LED for the phase. Returns False if the timer was reset."""
    print(f"{name}: {minutes} min", flush=True)
    led.on()
    pressed.clear()
    end = monotonic() + minutes * MINUTE
    try:
        while monotonic() < end:
            if reset.is_set():
                return False
            if pressed.wait(0.2):
                print(f"{name} skipped", flush=True)
                break
        return True
    finally:
        led.off()


def main():
    signal(SIGTERM, lambda *_: sys.exit(0))
    button.when_held = on_held
    button.when_released = on_released
    try:
        while True:
            reset.clear()
            pressed.clear()
            print("press the button to start a pomodoro (hold it 2 s to reset)", flush=True)
            pressed.wait()
            rounds = 0
            while not reset.is_set():
                rounds += 1
                if not phase(f"work {rounds}", WORK_MIN, work_led):
                    break
                beep(3)
                long_break = rounds % 4 == 0
                if not phase("long break" if long_break else "break",
                             LONG_BREAK_MIN if long_break else BREAK_MIN, break_led):
                    break
                beep(1)
            print("reset", flush=True)
    except KeyboardInterrupt:
        pass
    finally:
        work_led.off()
        break_led.off()
        buzzer.off()


if __name__ == "__main__":
    main()
`,
  }],
  troubleshooting: [
    {
      symptom: { en: "The buzzer never sounds", ru: "Пищалка не звучит", kk: "Зуммер дыбыстамайды" },
      cause: { en: "The transistor is turned the wrong way round, or the buzzer's legs are swapped: an active buzzer only works one way.", ru: "Транзистор перевёрнут или ножки пищалки перепутаны: активная пищалка работает только в одну сторону.", kk: "Транзистор теріс қойылған немесе зуммердің аяқтары ауысқан: белсенді зуммер тек бір бағытта жұмыс істейді." },
      fix: { en: "Check E-B-C against the transistor's datasheet and put the buzzer's long leg on 5V.", ru: "Сверьте E-B-C с даташитом транзистора и поставьте длинную ножку пищалки на 5V.", kk: "E-B-C ретін транзистордың деректер парағымен салыстырып, зуммердің ұзын аяғын 5V-қа қойыңыз." },
    },
    {
      symptom: { en: "The buzzer sounds all the time", ru: "Пищалка звучит постоянно", kk: "Зуммер үнемі дыбыстайды" },
      cause: { en: "The buzzer's short leg goes straight to GND instead of through the transistor, or collector and emitter are swapped.", ru: "Короткая ножка пищалки идёт прямо на GND, а не через транзистор, или перепутаны коллектор и эмиттер.", kk: "Зуммердің қысқа аяғы транзистор арқылы емес, тікелей GND-ге барады немесе коллектор мен эмиттер ауысқан." },
      fix: { en: "The buzzer's short leg must go only to the collector; the emitter alone goes to GND.", ru: "Короткая ножка пищалки должна идти только на коллектор, а на GND идёт только эмиттер.", kk: "Зуммердің қысқа аяғы тек коллекторға, ал GND-ге тек эмиттер баруы керек." },
    },
    {
      symptom: { en: "A long press also skips a phase", ru: "Долгое нажатие ещё и пропускает этап", kk: "Ұзақ басу кезеңді де өткізіп жібереді" },
      cause: { en: "An edited copy of the script reacts to when_pressed instead of when_released.", ru: "Изменённая копия скрипта реагирует на when_pressed, а не на when_released.", kk: "Скрипттің өзгертілген көшірмесі when_released емес, when_pressed-ке жауап береді." },
      fix: { en: "Keep the short press on when_released: a hold sets the flag first, so its release is ignored.", ru: "Оставьте короткое нажатие на when_released: удержание сначала ставит флаг, и его отпускание пропускается.", kk: "Қысқа басуды when_released-те қалдырыңыз: ұстау алдымен жалаушаны қояды, сондықтан оны жіберу еленбейді." },
    },
  ],
  safety: [
    { en: "Wire with the Pi powered off. Only the buzzer touches 5V, through the transistor; the button and the LEDs stay on 3.3 V GPIO pins and GND, as the Pi 5's GPIO is 3.3 V only.", ru: "Собирайте схему при выключенном Pi. К 5V подключена только пищалка, через транзистор; кнопка и светодиоды остаются на пинах GPIO 3,3 В и GND, ведь GPIO у Pi 5 рассчитаны только на 3,3 В.", kk: "Схеманы Pi өшірулі кезде жинаңыз. 5V-қа транзистор арқылы тек зуммер қосылады; батырма мен жарық диодтары 3,3 В GPIO пиндері мен GND-де қалады, себебі Pi 5-тің GPIO-сы тек 3,3 В-қа арналған." },
  ],
  simulation: {
    baud: 115200,
    lines: [
      "press the button to start a pomodoro (hold it 2 s to reset)",
      "work 1: 25 min",
      "break: 5 min",
      "work 2: 25 min",
      "work 2 skipped",
      "break: 5 min",
      "work 3: 25 min",
      "break: 5 min",
      "work 4: 25 min",
      "long break: 15 min",
    ],
    leds: [{ label: "WORK", color: "#FF5A5F" }, { label: "BREAK", color: "#2EE6C9" }],
  },
} satisfies GuideContent;
