/**
 * Switch Lab basics: the board, the breadboard, the parts and the serial monitor. They come first on the skill
 * board. Same shape and rules as skills.ts (every wrong option carries its misconception, en/ru/kk).
 */
import type { L, LabOption, LabSkill } from "./skills.ts";

const l = (en: string, ru: string, kk: string): L => ({ en, ru, kk });
const ok = (text: L, why: L): LabOption => ({ text, ok: true, why });
const no = (text: L, why: L): LabOption => ({ text, why });

export const BASIC_SKILLS: readonly LabSkill[] = [
  {
    id: "arduino-uno", icon: "Cpu", basics: true,
    title: l("Meet the Arduino", "Знакомство с Arduino", "Arduino-мен танысу"),
    tagline: l("What's on the board, where things plug in, and how a sketch gets onto it.",
      "Что есть на плате, что куда подключать и как туда попадает скетч.",
      "Тақтада не бар, не қайда қосылады және скетч оған қалай жүктеледі."),
    lessons: [
      { id: "mcu", title: l("A tiny computer", "Маленький компьютер", "Кішкентай компьютер"),
        body: l("An Arduino Uno is a microcontroller board: a small computer that runs one program, called a sketch. setup() runs once when the board powers up or resets; then loop() repeats forever, thousands of times a second.",
          "Arduino Uno — плата с микроконтроллером: маленький компьютер, который выполняет одну программу — скетч. setup() выполняется один раз при включении или сбросе, затем loop() повторяется бесконечно, тысячи раз в секунду.",
          "Arduino Uno — микроконтроллері бар тақта: бір ғана бағдарламаны, яғни скетчті орындайтын кішкентай компьютер. setup() тақта қосылғанда не қайта іске қосылғанда бір рет орындалады, содан кейін loop() секундына мыңдаған рет шексіз қайталанады.") },
      { id: "tour", title: l("The board tour", "Экскурсия по плате", "Тақтаны аралау"), widget: "uno",
        body: l("Tap a part of the board to see what it does. The ones you'll use most: 5V and GND for power, D2–D13 for digital inputs and outputs, the ~ pins for PWM, and A0–A5 for analog readings.",
          "Нажмите на часть платы, чтобы узнать, что она делает. Чаще всего понадобятся: 5V и GND для питания, D2–D13 для цифровых входов и выходов, пины с ~ для ШИМ и A0–A5 для аналоговых измерений.",
          "Тақтаның бір бөлігін басып, оның не істейтінін көріңіз. Ең жиі керектері: қорек үшін 5V пен GND, цифрлық кіріс-шығыс үшін D2–D13, ШИМ үшін ~ белгісі бар пиндер және аналогтық өлшеу үшін A0–A5.") },
      { id: "upload", title: l("Upload a sketch", "Загрузка скетча", "Скетчті жүктеу"),
        body: l("Use a USB cable that carries data, not a charge-only one. In the Arduino IDE pick the board (Arduino Uno) and its port, press Verify to compile, then Upload. The TX and RX lights flicker and the IDE says \"Done uploading\".",
          "Нужен USB-кабель с передачей данных, а не только для зарядки. В Arduino IDE выберите плату (Arduino Uno) и её порт, нажмите «Проверить», чтобы скомпилировать, затем «Загрузить». Мигнут светодиоды TX и RX, а IDE сообщит, что загрузка завершена.",
          "Тек зарядтауға арналған емес, деректер беретін USB кабель керек. Arduino IDE-де тақтаны (Arduino Uno) және оның портын таңдап, компиляциялау үшін Verify, содан кейін Upload батырмасын басыңыз. TX пен RX шамдары жыпылықтап, IDE жүктеу аяқталғанын хабарлайды.") },
      { id: "power", title: l("Powering the board", "Питание платы", "Тақтаның қорегі"),
        body: l("Over USB the board gets 5 V from the computer. Away from it, use the barrel jack or Vin with 7–12 V; the board's regulator turns it into 5 V. The 5V pin can feed small sensors, but not motors.",
          "По USB плата получает 5 В от компьютера. Без него используйте разъём питания или пин Vin с 7–12 В: стабилизатор на плате сделает из них 5 В. От пина 5V можно питать небольшие датчики, но не моторы.",
          "USB арқылы тақта компьютерден 5 В алады. Онсыз қорек ұяшығын немесе 7–12 В-пен Vin пинін қолданыңыз: тақтадағы тұрақтандырғыш оны 5 В-қа айналдырады. 5V пинінен шағын датчиктерді қоректендіруге болады, бірақ моторларды емес.") },
    ],
    questions: [
      { id: "setup-loop", prompt: l("Which part of a sketch runs over and over?", "Какая часть скетча выполняется снова и снова?", "Скетчтің қай бөлігі қайта-қайта орындалады?"), options: [
        ok(l("loop()", "loop()", "loop()"), l("It repeats for as long as the board has power.", "Она повторяется, пока на плате есть питание.", "Тақтада қорек болғанша қайталана береді.")),
        no(l("setup()", "setup()", "setup()"), l("setup() runs only once, at start-up or after a reset.", "setup() выполняется только один раз — при включении или после сброса.", "setup() тек бір рет — қосылғанда не қайта іске қосылғаннан кейін орындалады.")),
        no(l("Both, taking turns", "Обе по очереди", "Екеуі кезекпен"), l("setup() runs once first; after that only loop() repeats.", "Сначала один раз выполняется setup(), потом повторяется только loop().", "Алдымен setup() бір рет орындалады, кейін тек loop() қайталанады.")),
      ] },
      { id: "pwm-mark", prompt: l("On an Uno, what does the ~ next to pins 3, 5, 6, 9, 10 and 11 mean?", "Что значит ~ рядом с пинами 3, 5, 6, 9, 10 и 11 на Uno?", "Uno-да 3, 5, 6, 9, 10 және 11 пиндерінің жанындағы ~ нені білдіреді?"), options: [
        ok(l("They can do PWM (analogWrite)", "Они умеют ШИМ (analogWrite)", "Олар ШИМ жасай алады (analogWrite)"), l("Those pins have hardware timers that make the PWM signal.", "У этих пинов есть аппаратные таймеры, которые формируют ШИМ.", "Бұл пиндерде ШИМ сигналын жасайтын аппараттық таймерлер бар.")),
        no(l("They are analog inputs", "Это аналоговые входы", "Олар аналогтық кірістер"), l("The analog inputs are A0–A5.", "Аналоговые входы — это A0–A5.", "Аналогтық кірістер — A0–A5.")),
        no(l("They are 3.3 V pins", "Это пины на 3,3 В", "Олар 3,3 В пиндер"), l("Every Uno digital pin works at 5 V.", "Все цифровые пины Uno работают на 5 В.", "Uno-ның барлық цифрлық пиндері 5 В-та жұмыс істейді.")),
      ] },
      { id: "d0-d1", prompt: l("Uploading fails while a module is wired to pins 0 and 1. Why?", "Загрузка не проходит, пока модуль подключён к пинам 0 и 1. Почему?", "Модуль 0 және 1 пиндерге қосулы тұрғанда жүктеу өтпейді. Неге?"), options: [
        ok(l("Pins 0 and 1 carry the USB serial line", "Пины 0 и 1 заняты последовательным портом USB", "0 және 1 пиндерді USB тізбекті порты пайдаланады"), l("The module talks on the same wires the upload uses. Unplug it while uploading, or use other pins.", "Модуль говорит по тем же проводам, что и загрузка. Отключите его на время загрузки или возьмите другие пины.", "Модуль жүктеу қолданатын сымдармен сөйлеседі. Жүктеу кезінде оны ажыратыңыз немесе басқа пиндерді алыңыз.")),
        no(l("Pins 0 and 1 don't work out of the box", "Пины 0 и 1 изначально не работают", "0 және 1 пиндер әуел бастан істемейді"), l("They work; they are just shared with USB.", "Они работают, просто общие с USB.", "Олар жұмыс істейді, тек USB-мен ортақ.")),
        no(l("The sketch is too long", "Скетч слишком длинный", "Скетч тым ұзын"), l("A sketch that's too big gives a size error, not this.", "Слишком большой скетч выдаёт ошибку размера, а не это.", "Тым үлкен скетч өлшем қатесін береді, мұны емес.")),
      ] },
      { id: "no-port", prompt: l("The IDE shows no port when you plug the board in. Most likely?", "IDE не видит порт при подключении платы. Скорее всего…", "Тақтаны қосқанда IDE порт көрсетпейді. Ең ықтимал себеп?"), options: [
        ok(l("A charge-only USB cable", "Кабель USB только для зарядки", "Тек зарядтауға арналған USB кабель"), l("It carries power, so the board lights up, but no data.", "Питание идёт, плата светится, но данных нет.", "Қорек келеді, тақта жанады, бірақ деректер жоқ.")),
        no(l("The sketch has a bug", "В скетче ошибка", "Скетчте қате бар"), l("Code doesn't decide whether the port appears.", "Код не влияет на то, появится ли порт.", "Кодтың порттың шығуына әсері жоқ.")),
        no(l("It needs a 9 V battery", "Нужна батарейка 9 В", "9 В батарея керек"), l("USB powers the board; the port is about data.", "Плату питает USB, а порт — это про данные.", "Тақтаны USB қоректендіреді, ал порт — деректер туралы.")),
      ] },
      { id: "analog-pins", prompt: l("Pins A0–A5 on an Uno are mainly for…", "Пины A0–A5 на Uno в основном для…", "Uno-дағы A0–A5 пиндері негізінен не үшін?"), options: [
        ok(l("Reading voltages (0–1023)", "Измерения напряжения (0–1023)", "Кернеуді өлшеу үшін (0–1023)"), l("They feed the analog-to-digital converter.", "Они подключены к АЦП — аналого-цифровому преобразователю.", "Олар АЦТ-ға, яғни аналог-цифрлық түрлендіргішке қосылған.")),
        no(l("Driving motors", "Управления моторами", "Моторларды басқару үшін"), l("No pin can drive a motor directly.", "Ни один пин не тянет мотор напрямую.", "Ешбір пин моторды тікелей тартпайды.")),
        no(l("Only I2C", "Только для I2C", "Тек I2C үшін"), l("A4 and A5 double as SDA and SCL, but all six read analog voltages.", "A4 и A5 ещё и SDA и SCL, но все шесть измеряют аналоговое напряжение.", "A4 пен A5 SDA және SCL ретінде де қызмет етеді, бірақ алтауы да аналогтық кернеуді өлшейді.")),
      ] },
      { id: "vin", prompt: l("You power the Uno from a 9 V battery. Where does it go?", "Вы питаете Uno от батарейки 9 В. Куда её подключить?", "Uno-ны 9 В батареядан қоректендіресіз. Оны қайда қосу керек?"), options: [
        ok(l("The barrel jack or Vin", "В разъём питания или на Vin", "Қорек ұяшығына немесе Vin-ге"), l("The regulator brings it down to 5 V.", "Стабилизатор снизит её до 5 В.", "Тұрақтандырғыш оны 5 В-қа дейін түсіреді.")),
        no(l("The 5V pin", "На пин 5V", "5V пиніне"), l("That skips the regulator; 9 V there can damage the board.", "Так вы минуете стабилизатор: 9 В на этом пине могут повредить плату.", "Бұлай тұрақтандырғыш айналып өтіледі: бұл пиндегі 9 В тақтаны бүлдіруі мүмкін.")),
        no(l("Any digital pin", "На любой цифровой пин", "Кез келген цифрлық пинге"), l("Pins are signals, not power inputs.", "Пины — это сигналы, а не вход питания.", "Пиндер — сигналдар, қорек кірісі емес.")),
      ] },
    ],
    unlocks: ["flame-detector-alarm", "water-tank-level-alarm"],
  },
  {
    id: "breadboard", icon: "LayoutGrid", basics: true,
    title: l("The breadboard", "Макетная плата", "Макет тақтасы"),
    tagline: l("Build circuits without solder: which holes are joined and where parts go.",
      "Схемы без пайки: какие отверстия соединены и куда ставить детали.",
      "Дәнекерсіз сызбалар: қай тесіктер жалғанған және бөлшектерді қайда қою керек."),
    lessons: [
      { id: "strips", title: l("Strips of five", "Полоски по пять", "Бестен тұратын жолақтар"), widget: "breadboard",
        body: l("Under the plastic, metal clips join the holes in short strips: the five holes a–e with the same number are one strip, f–j another. Tap a hole to see what it's connected to.",
          "Под пластиком металлические контакты соединяют отверстия короткими полосками: пять отверстий a–e с одним номером — одна полоска, f–j — другая. Нажмите на отверстие, чтобы увидеть, с чем оно соединено.",
          "Пластиктің астында металл қысқыштар тесіктерді қысқа жолақтармен жалғайды: нөмірі бірдей a–e бес тесігі — бір жолақ, f–j — екіншісі. Тесікті басып, оның немен жалғанғанын көріңіз.") },
      { id: "rails", title: l("Power rails", "Шины питания", "Қорек шиналары"),
        body: l("The long lines along the edges are power rails: red + and blue −, joined along the whole length. Wire 5V to + and GND to −, and every part can reach power. On some long boards the rails break in the middle; bridge them with a short wire.",
          "Длинные линии по краям — шины питания: красная + и синяя −, соединённые по всей длине. Подайте 5V на + и GND на −, и любая деталь дотянется до питания. На некоторых длинных платах шины разорваны посередине — соедините их коротким проводом.",
          "Шеттеріндегі ұзын сызықтар — қорек шиналары: қызыл + және көк −, бүкіл ұзындығы бойы жалғанған. 5V-ті +-ке, GND-ні −-ке қосыңыз, сонда әр бөлшек қорекке жетеді. Кейбір ұзын тақталарда шиналар ортасынан үзілген, оларды қысқа сыммен жалғаңыз.") },
      { id: "gap", title: l("Across the gap", "Через канавку", "Ойық арқылы"),
        body: l("The groove down the middle separates the two halves. Chips and 4-leg buttons sit across it, so each leg gets its own strip. A part with both legs in the same strip is shorted and does nothing.",
          "Канавка посередине разделяет две половины. Микросхемы и кнопки с четырьмя ножками ставят поперёк неё, чтобы у каждой ножки была своя полоска. Деталь, у которой обе ножки в одной полоске, замкнута и ничего не делает.",
          "Ортадағы ойық екі жартыны бөледі. Микросхемалар мен төрт аяқты батырмалар әр аяғы өз жолағына түсетіндей оның үстінен қойылады. Екі аяғы бір жолақта тұрған бөлшек тұйықталған және ештеңе істемейді.") },
    ],
    questions: [
      { id: "same-strip", prompt: l("An LED has its legs in holes 12a and 12c. It stays dark. Why?", "Ножки светодиода в отверстиях 12a и 12c. Он не горит. Почему?", "Жарықдиодтың аяқтары 12a және 12c тесіктерінде. Ол жанбайды. Неге?"), options: [
        ok(l("Both legs are in one strip, so it's shorted", "Обе ножки в одной полоске — он замкнут", "Екі аяғы бір жолақта, ол тұйықталған"), l("12a and 12c are joined; the current goes around the LED.", "12a и 12c соединены, ток идёт мимо светодиода.", "12a мен 12c жалғанған, ток жарықдиодты айналып өтеді.")),
        no(l("The LED is backwards", "Светодиод перевёрнут", "Жарықдиод кері қойылған"), l("Turning it round won't help: both legs are still joined.", "Переворот не поможет: обе ножки всё равно соединены.", "Аударғанмен көмектеспейді: екі аяғы бәрібір жалғанған.")),
        no(l("The breadboard needs its own power first", "Сначала нужно отдельно запитать макетку", "Алдымен макетке бөлек қорек беру керек"), l("Even with power, a shorted LED gets nothing.", "Даже с питанием замкнутый светодиод ничего не получит.", "Қорек болса да тұйықталған жарықдиод ештеңе алмайды.")),
      ] },
      { id: "joined", prompt: l("Which holes are connected to 7b?", "Какие отверстия соединены с 7b?", "7b-мен қай тесіктер жалғанған?"), options: [
        ok(l("7a, 7c, 7d and 7e", "7a, 7c, 7d и 7e", "7a, 7c, 7d және 7e"), l("The five holes a–e with the same number form one strip.", "Пять отверстий a–e с одним номером образуют одну полоску.", "Нөмірі бірдей a–e бес тесігі бір жолақ құрайды.")),
        no(l("6b and 8b", "6b и 8b", "6b және 8b"), l("Neighbouring numbers are separate strips.", "Соседние номера — разные полоски.", "Көрші нөмірлер — бөлек жолақтар.")),
        no(l("7f to 7j", "С 7f по 7j", "7f-тен 7j-ге дейін"), l("The middle groove splits a–e from f–j.", "Канавка отделяет a–e от f–j.", "Ойық a–e-ні f–j-ден бөледі.")),
      ] },
      { id: "button-gap", prompt: l("Where does a 4-leg tactile button go?", "Куда ставить кнопку с четырьмя ножками?", "Төрт аяқты батырманы қайда қою керек?"), options: [
        ok(l("Across the middle groove", "Поперёк центральной канавки", "Ортаңғы ойықтың үстінен"), l("Then each pair of legs lands in its own strip.", "Тогда каждая пара ножек попадает в свою полоску.", "Сонда әр жұп аяқ өз жолағына түседі.")),
        no(l("All four legs on one half", "Все четыре ножки на одну половину", "Төрт аяғы да бір жартыда"), l("Two legs may then share a strip and the button looks always pressed.", "Тогда две ножки могут попасть в одну полоску, и кнопка будет казаться всегда нажатой.", "Сонда екі аяқ бір жолаққа түсіп, батырма үнемі басылып тұрғандай көрінуі мүмкін.")),
        no(l("On the power rails", "На шины питания", "Қорек шиналарына"), l("That can short + to −.", "Так можно замкнуть + на −.", "Бұлай +-ті −-ке тұйықтауға болады.")),
      ] },
      { id: "half-rail", prompt: l("On a long breadboard the right half gets no power, the left half works. Likely cause?", "На правой половине длинной макетки нет питания, левая работает. Скорее всего…", "Ұзын макеттің оң жартысында қорек жоқ, сол жағы жұмыс істейді. Ең ықтимал себеп?"), options: [
        ok(l("The rails are split in the middle", "Шины разорваны посередине", "Шиналар ортасынан үзілген"), l("Bridge + and − across the break with short wires.", "Соедините + и − через разрыв короткими проводами.", "+ және − шиналарын үзілген жерде қысқа сымдармен жалғаңыз.")),
        no(l("The Arduino is too weak", "Arduino слишком слабая", "Arduino тым әлсіз"), l("Then the left half wouldn't work either.", "Тогда не работала бы и левая половина.", "Онда сол жартысы да істемес еді.")),
        no(l("The right half needs its own Arduino", "Правой половине нужна своя Arduino", "Оң жартысына жеке Arduino керек"), l("One board is enough; the rails just need joining.", "Одной платы хватит, шины нужно просто соединить.", "Бір тақта жеткілікті, шиналарды жалғау ғана керек.")),
      ] },
      { id: "rail-gnd", prompt: l("Why wire the Arduino's GND to the blue − rail first?", "Зачем сначала соединить GND Arduino с синей шиной −?", "Неге алдымен Arduino-ның GND-ін көк − шинасына қосу керек?"), options: [
        ok(l("So every part can reach the same ground", "Чтобы все детали дотянулись до общей земли", "Барлық бөлшек ортақ жерге жетуі үшін"), l("Current needs a way back; one shared GND rail gives it to every part.", "Току нужен обратный путь, общая шина GND даёт его всем деталям.", "Токқа қайту жолы керек, ортақ GND шинасы оны барлық бөлшекке береді.")),
        no(l("To make the board faster", "Чтобы плата работала быстрее", "Тақта жылдамырақ істеуі үшін"), l("GND has nothing to do with speed.", "GND не влияет на скорость.", "GND-нің жылдамдыққа қатысы жоқ.")),
        no(l("Blue means 3.3 V", "Синий — это 3,3 В", "Көк — 3,3 В дегенді білдіреді"), l("The colours are just a convention: red +, blue −.", "Цвета — просто договорённость: красный +, синий −.", "Түстер — жай келісім: қызыл +, көк −.")),
      ] },
      { id: "resistor-strip", prompt: l("A resistor has both legs in strip 20 (20a and 20e). What does it do?", "Резистор стоит обеими ножками в полоске 20 (20a и 20e). Что он делает?", "Резистордың екі аяғы да 20-жолақта (20a және 20e). Ол не істейді?"), options: [
        ok(l("Nothing, the current skips it", "Ничего, ток идёт мимо", "Ештеңе, ток оны айналып өтеді"), l("Both ends sit on the same metal strip.", "Оба конца на одной металлической полоске.", "Екі ұшы да бір металл жолақта.")),
        no(l("It limits the current", "Ограничивает ток", "Токты шектейді"), l("Only if its legs are in different strips.", "Только если ножки в разных полосках.", "Тек аяқтары әр жолақта болса ғана.")),
        no(l("It doubles the resistance", "Удваивает сопротивление", "Кедергіні екі есе арттырады"), l("It isn't in the current's path at all.", "Он вообще не на пути тока.", "Ол ток жолында мүлдем жоқ.")),
      ] },
    ],
    unlocks: ["eight-key-piano", "rain-alert-window-reminder"],
  },
  {
    id: "components", icon: "Boxes", basics: true,
    title: l("Know your parts", "Детали: что есть что", "Бөлшектерді тану"),
    tagline: l("Read a resistor's colours, find the + leg, and tell inputs from outputs.",
      "Читаем полоски резистора, находим плюс и отличаем входы от выходов.",
      "Резистор жолақтарын оқу, + аяқты табу және кірісті шығыстан ажырату."),
    lessons: [
      { id: "colours", title: l("Resistor colour code", "Цветовая маркировка резисторов", "Резисторлардың түс таңбасы"), widget: "colors",
        body: l("The first two bands are digits, the third says how many zeros to add, and a gold band means ±5%. Red, red, brown is 22 and one zero: 220 Ω. Try other bands.",
          "Первые две полоски — цифры, третья — сколько нулей дописать, золотая — допуск ±5%. Красный, красный, коричневый — это 22 и один ноль: 220 Ом. Попробуйте другие полоски.",
          "Алғашқы екі жолақ — цифрлар, үшіншісі — қанша нөл қосу керек, алтын жолақ — ±5% рұқсат. Қызыл, қызыл, қоңыр — 22 және бір нөл: 220 Ом. Басқа жолақтарды байқап көріңіз.") },
      { id: "polarity", title: l("Parts with a + and a −", "Детали с плюсом и минусом", "Плюсы мен минусы бар бөлшектер"),
        body: l("Some parts work only one way round. LED: the long leg is +. Electrolytic capacitor: the stripe marks −. Diode: the band marks the cathode, −. Active buzzer: the long leg or the + mark. Resistors and ceramic capacitors don't care.",
          "Некоторые детали работают только в одну сторону. Светодиод: длинная ножка — плюс. Электролитический конденсатор: полоска отмечает минус. Диод: кольцо отмечает катод, минус. Активная пищалка: длинная ножка или знак +. Резисторам и керамическим конденсаторам всё равно.",
          "Кейбір бөлшектер тек бір бағытта жұмыс істейді. Жарықдиод: ұзын аяғы — плюс. Электролиттік конденсатор: жолақ минусты белгілейді. Диод: сақина катодты, яғни минусты белгілейді. Белсенді зуммер: ұзын аяғы не + белгісі. Резисторлар мен керамикалық конденсаторларға бәрібір.") },
      { id: "in-out", title: l("Inputs and outputs", "Входы и выходы", "Кірістер мен шығыстар"),
        link: { href: "/components", label: l("Open the component library", "Открыть библиотеку компонентов", "Компоненттер кітапханасын ашу") },
        body: l("Inputs tell the board something: buttons, potentiometers, sensors. Outputs do something: LEDs, buzzers, motors, relays. Small outputs run straight from a pin; anything hungry, like a motor or a relay coil, needs a transistor or a driver module.",
          "Входы что-то сообщают плате: кнопки, потенциометры, датчики. Выходы что-то делают: светодиоды, пищалки, моторы, реле. Маленькие выходы работают прямо от пина, а всё «прожорливое» — мотор или катушка реле — требует транзистора или модуля-драйвера.",
          "Кірістер тақтаға бірдеңе хабарлайды: батырмалар, потенциометрлер, датчиктер. Шығыстар бірдеңе істейді: жарықдиодтар, зуммерлер, моторлар, релелер. Кішкентай шығыстар пиннен тікелей жұмыс істейді, ал мотор не реле орамы сияқты «тойымсыздарға» транзистор не драйвер модулі керек.") },
    ],
    questions: [
      { id: "brown-black-red", prompt: l("Bands: brown, black, red, gold. What's the value?", "Полоски: коричневый, чёрный, красный, золотой. Какой номинал?", "Жолақтар: қоңыр, қара, қызыл, алтын. Мәні қанша?"), options: [
        ok(l("1 kΩ", "1 кОм", "1 кОм"), l("1, 0, then two zeros: 1000 Ω.", "1, 0 и два нуля: 1000 Ом.", "1, 0 және екі нөл: 1000 Ом.")),
        no(l("102 Ω", "102 Ом", "102 Ом"), l("The third band is the number of zeros, not a digit.", "Третья полоска — число нулей, а не цифра.", "Үшінші жолақ — нөлдер саны, цифр емес.")),
        no(l("10 Ω", "10 Ом", "10 Ом"), l("Red means two zeros, not none.", "Красный — это два нуля, а не ни одного.", "Қызыл — екі нөл, нөлсіз емес.")),
      ] },
      { id: "find-220", prompt: l("Which bands make 220 Ω?", "Какие полоски дают 220 Ом?", "Қай жолақтар 220 Ом береді?"), options: [
        ok(l("Red, red, brown", "Красный, красный, коричневый", "Қызыл, қызыл, қоңыр"), l("2, 2 and one zero.", "2, 2 и один ноль.", "2, 2 және бір нөл.")),
        no(l("Red, red, red", "Красный, красный, красный", "Қызыл, қызыл, қызыл"), l("That's 22 with two zeros: 2.2 kΩ.", "Это 22 и два нуля: 2,2 кОм.", "Бұл 22 және екі нөл: 2,2 кОм.")),
        no(l("Brown, red, red", "Коричневый, красный, красный", "Қоңыр, қызыл, қызыл"), l("That's 12 with two zeros: 1.2 kΩ.", "Это 12 и два нуля: 1,2 кОм.", "Бұл 12 және екі нөл: 1,2 кОм.")),
      ] },
      { id: "cap-stripe", prompt: l("An electrolytic capacitor has a light stripe down one side. That leg goes to…", "У электролитического конденсатора светлая полоска сбоку. Эта ножка идёт к…", "Электролиттік конденсатордың бір бүйірінде ашық жолақ бар. Бұл аяқ қайда қосылады?"), options: [
        ok(l("− (the GND side)", "− (сторона GND)", "− (GND жағы)"), l("The stripe marks the negative leg.", "Полоска отмечает отрицательную ножку.", "Жолақ теріс аяқты белгілейді.")),
        no(l("+", "+", "+"), l("Put in backwards, an electrolytic capacitor can bulge or pop.", "Если перепутать, электролитический конденсатор может вздуться или лопнуть.", "Кері қойылса, электролиттік конденсатор ісіп не жарылуы мүмкін.")),
        no(l("Either, it doesn't matter", "Неважно, к любому", "Маңызды емес, кез келгеніне"), l("Ceramic ones don't care; electrolytic ones do.", "Керамическим всё равно, электролитическим — нет.", "Керамикалықтарға бәрібір, электролиттіктерге — жоқ.")),
      ] },
      { id: "pot-wiper", prompt: l("A potentiometer has three legs. Which one goes to A0?", "У потенциометра три ножки. Какую подключить к A0?", "Потенциометрдің үш аяғы бар. Қайсысын A0-ге қосу керек?"), options: [
        ok(l("The middle one", "Среднюю", "Ортаңғысын"), l("The middle leg is the wiper: its voltage moves as you turn the knob.", "Средняя ножка — ползунок: её напряжение меняется, когда крутите ручку.", "Ортаңғы аяқ — жүгірткі: тұтқаны бұрағанда оның кернеуі өзгереді.")),
        no(l("Either outer leg", "Любую крайнюю", "Шеткілердің кез келгенін"), l("The outer legs go to 5V and GND.", "Крайние ножки идут на 5V и GND.", "Шеткі аяқтар 5V пен GND-ге қосылады.")),
        no(l("None, it needs a library first", "Никакую, сначала нужна библиотека", "Ешқайсысын, алдымен кітапхана керек"), l("It's a plain voltage divider; analogRead() is enough.", "Это обычный делитель напряжения, хватит analogRead().", "Бұл қарапайым кернеу бөлгіш, analogRead() жеткілікті.")),
      ] },
      { id: "buzzer", prompt: l("One buzzer plays a melody with tone(); another only ever beeps one note. The second one is…", "Одна пищалка играет мелодию через tone(), другая всегда пищит одной нотой. Вторая — это…", "Бір зуммер tone() арқылы әуен ойнайды, екіншісі үнемі бір нотамен шиқылдайды. Екіншісі — бұл…"), options: [
        ok(l("An active buzzer", "Активная пищалка", "Белсенді зуммер"), l("It has its own oscillator and beeps one tone whenever it gets DC.", "У неё свой генератор: от постоянного напряжения она пищит одним тоном.", "Оның өз генераторы бар: тұрақты кернеуден бір тонмен шиқылдайды.")),
        no(l("Broken", "Сломана", "Бұзылған"), l("It beeps, so it works; it's just a different kind.", "Пищит — значит работает, просто другого типа.", "Шиқылдаса — жұмыс істейді, тек басқа түрі.")),
        no(l("On the wrong pin, tone() needs pin 13", "Не на том пине: tone() работает только на 13", "Қате пинде: tone() тек 13-те істейді"), l("tone() works on any digital pin.", "tone() работает на любом цифровом пине.", "tone() кез келген цифрлық пинде жұмыс істейді.")),
      ] },
      { id: "relay-pin", prompt: l("Can a bare relay coil run straight from an Arduino pin?", "Можно ли питать голую катушку реле прямо от пина Arduino?", "Жалаң реле орамын Arduino пинінен тікелей қоректендіруге бола ма?"), options: [
        ok(l("No: use a relay module, or a transistor and a diode", "Нет: нужен модуль реле или транзистор с диодом", "Жоқ: реле модулі не транзистор мен диод керек"), l("The coil draws more than a pin's ~20 mA and kicks back a voltage spike.", "Катушка берёт больше ~20 мА пина и даёт выброс напряжения.", "Орам пиннің ~20 мА-інен көп алады және кернеу секірісін береді.")),
        no(l("Yes, relays are tiny", "Да, реле же маленькое", "Иә, реле кішкентай ғой"), l("A small 5 V coil still draws about 70 mA or more.", "Даже маленькая катушка на 5 В берёт около 70 мА и больше.", "Тіпті кішкентай 5 В орамы шамамен 70 мА және одан көп алады.")),
        no(l("Yes, with analogWrite()", "Да, через analogWrite()", "Иә, analogWrite() арқылы"), l("PWM doesn't add current.", "ШИМ не добавляет тока.", "ШИМ ток қоспайды.")),
      ] },
    ],
    unlocks: ["haptic-reminder-band", "parking-distance-sensor"],
  },
  {
    id: "serial", icon: "Terminal", basics: true,
    title: l("The serial monitor", "Монитор порта", "Порт мониторы"),
    tagline: l("Make the board print what it's thinking, and find bugs fast.",
      "Пусть плата расскажет, что она «думает», — и ошибки найдутся быстро.",
      "Тақта не «ойлап» тұрғанын жазсын, сонда қателер тез табылады."),
    lessons: [
      { id: "begin", title: l("Serial.begin and println", "Serial.begin и println", "Serial.begin және println"),
        link: { href: "/serial", label: l("Open the serial monitor", "Открыть монитор порта", "Порт мониторын ашу") },
        body: l("Serial.begin(9600) in setup() opens a line to the computer at 9600 baud. Serial.println(x) sends a value and a new line. Read it in the Serial Monitor of the IDE, or in the ropros serial monitor right in your browser.",
          "Serial.begin(9600) в setup() открывает линию к компьютеру на скорости 9600 бод. Serial.println(x) отправляет значение и перевод строки. Читайте это в мониторе порта Arduino IDE или в мониторе порта ropros прямо в браузере.",
          "setup() ішіндегі Serial.begin(9600) компьютерге 9600 бод жылдамдықпен желі ашады. Serial.println(x) мәнді және жаңа жолды жібереді. Оны Arduino IDE-дегі порт мониторынан немесе браузердегі ropros порт мониторынан оқыңыз.") },
      { id: "baud", title: l("Match the speed", "Скорость должна совпадать", "Жылдамдық сәйкес болуы керек"),
        body: l("Both sides must use the same baud rate. If the sketch says 115200 and the monitor is set to 9600, you get garbage symbols instead of text. ESP32 sketches usually use 115200.",
          "Обе стороны должны работать на одной скорости. Если в скетче 115200, а в мониторе 9600, вместо текста будут непонятные символы. В скетчах для ESP32 обычно 115200.",
          "Екі жақ та бірдей жылдамдықты қолдануы керек. Скетчте 115200, ал мониторда 9600 болса, мәтіннің орнына түсініксіз таңбалар шығады. ESP32 скетчтерінде әдетте 115200 қолданылады.") },
      { id: "debug", title: l("Print to find bugs", "Ищем ошибки выводом", "Қатені шығару арқылы табу"),
        body: l("When something doesn't work, print it: the sensor reading, which branch of an if ran, a counter. Add a short delay so the monitor isn't flooded. The IDE's Serial Plotter turns printed numbers into a live graph.",
          "Если что-то не работает — выведите это: показание датчика, какая ветка if сработала, счётчик. Добавьте небольшую задержку, чтобы не завалить монитор. Serial Plotter в IDE рисует из выведенных чисел живой график.",
          "Бірдеңе істемесе — оны шығарыңыз: датчик көрсеткішін, if-тің қай тармағы орындалғанын, санауышты. Мониторды толтырып жібермеу үшін қысқа кідіріс қосыңыз. IDE-дегі Serial Plotter шығарылған сандардан тірі график салады.") },
    ],
    questions: [
      { id: "garbage", prompt: l("The monitor shows random symbols instead of text. Most likely?", "В мониторе непонятные символы вместо текста. Скорее всего…", "Мониторда мәтіннің орнына түсініксіз таңбалар. Ең ықтимал себеп?"), options: [
        ok(l("The baud rates don't match", "Не совпадает скорость", "Жылдамдықтар сәйкес емес"), l("Set the monitor to the number in Serial.begin().", "Выставьте в мониторе число из Serial.begin().", "Мониторда Serial.begin() ішіндегі санды қойыңыз.")),
        no(l("The board is broken", "Плата сломана", "Тақта бұзылған"), l("Garbage text almost always means a speed mismatch.", "Мусор вместо текста почти всегда значит несовпадение скорости.", "Мәтіннің орнындағы қоқыс әрдайым дерлік жылдамдық сәйкессіздігін білдіреді.")),
        no(l("The USB cable is too long", "Слишком длинный USB-кабель", "USB кабель тым ұзын"), l("At these speeds cable length rarely matters.", "На таких скоростях длина кабеля почти не важна.", "Мұндай жылдамдықта кабель ұзындығының маңызы аз.")),
      ] },
      { id: "no-begin", prompt: l("Serial.println() is in loop(), but nothing ever appears. What's missing?", "Serial.println() стоит в loop(), но ничего не появляется. Чего не хватает?", "Serial.println() loop() ішінде, бірақ ештеңе шықпайды. Не жетіспейді?"), options: [
        ok(l("Serial.begin() in setup()", "Serial.begin() в setup()", "setup() ішінде Serial.begin()"), l("Without it the serial port is never started.", "Без него последовательный порт не запускается.", "Онсыз тізбекті порт іске қосылмайды.")),
        no(l("A semicolon after loop()", "Точки с запятой после loop()", "loop()-тан кейін нүктелі үтір"), l("That would be a compile error, not silence.", "Это была бы ошибка компиляции, а не тишина.", "Бұл тыныштық емес, компиляция қатесі болар еді.")),
        no(l("Serial.end()", "Serial.end()", "Serial.end()"), l("That closes the port; it doesn't open it.", "Он закрывает порт, а не открывает.", "Ол портты ашпайды, жабады.")),
      ] },
      { id: "print-println", code: "Serial.print(1);\nSerial.print(2);", prompt: l("This runs once. The monitor shows…", "Это выполняется один раз. Монитор покажет…", "Бұл бір рет орындалады. Монитор не көрсетеді?"), options: [
        ok(l("12 on one line", "12 в одной строке", "Бір жолда 12"), l("print() adds no new line; println() does.", "print() не переводит строку, а println() переводит.", "print() жаңа жолға көшірмейді, ал println() көшіреді.")),
        no(l("1 and 2 on separate lines", "1 и 2 на разных строках", "1 мен 2 бөлек жолдарда"), l("That's what println() would do.", "Так сделал бы println().", "Бұлай println() істер еді.")),
        no(l("3", "3", "3"), l("It prints text; it doesn't add the numbers.", "Он печатает текст, а не складывает числа.", "Ол мәтін басады, сандарды қоспайды.")),
      ] },
      { id: "flood", prompt: l("loop() prints a reading with no delay at all. The monitor…", "loop() выводит показание вообще без задержки. Монитор…", "loop() көрсеткішті мүлдем кідіріссіз шығарады. Монитор…"), options: [
        ok(l("Scrolls too fast to read", "Листается так быстро, что не прочитать", "Оқи алмайтындай тез жылжиды"), l("Hundreds of lines a second; add delay(200) or print only when the value changes.", "Сотни строк в секунду: добавьте delay(200) или выводите только при изменении.", "Секундына жүздеген жол: delay(200) қосыңыз немесе мән өзгергенде ғана шығарыңыз.")),
        no(l("Shows nothing", "Ничего не показывает", "Ештеңе көрсетпейді"), l("It shows a lot, too much.", "Показывает много, даже слишком.", "Көп көрсетеді, тіпті тым көп.")),
        no(l("Crashes the board", "Ломает плату", "Тақтаны бұзады"), l("The board is fine; it's the reading that's hard.", "С платой всё в порядке, трудно только читать.", "Тақтада бәрі дұрыс, тек оқу қиын.")),
      ] },
      { id: "uno-pins", prompt: l("On an Uno, Serial uses which pins?", "Какие пины на Uno занимает Serial?", "Uno-да Serial қай пиндерді пайдаланады?"), options: [
        ok(l("D0 (RX) and D1 (TX)", "D0 (RX) и D1 (TX)", "D0 (RX) және D1 (TX)"), l("Keep other wiring off them while you use Serial.", "Пока пользуетесь Serial, не подключайте к ним ничего другого.", "Serial-ды пайдаланғанда оларға басқа ештеңе қоспаңыз.")),
        no(l("A4 and A5", "A4 и A5", "A4 және A5"), l("Those are I2C: SDA and SCL.", "Это I2C: SDA и SCL.", "Бұлар I2C: SDA және SCL.")),
        no(l("D13 and GND", "D13 и GND", "D13 және GND"), l("D13 drives the built-in LED.", "D13 — это встроенный светодиод.", "D13 — кірістірілген жарықдиод.")),
      ] },
      { id: "esp-baud", prompt: l("An ESP32 sketch starts with Serial.begin(115200). Set the monitor to…", "Скетч ESP32 начинается с Serial.begin(115200). В мониторе выставить…", "ESP32 скетчі Serial.begin(115200)-ден басталады. Мониторда не қою керек?"), options: [
        ok(l("115200", "115200", "115200"), l("Always match the number in Serial.begin().", "Всегда ставьте число из Serial.begin().", "Әрқашан Serial.begin() ішіндегі санды қойыңыз.")),
        no(l("9600, the usual default", "9600, как обычно", "Әдеттегідей 9600"), l("The sketch decides the speed, not habit.", "Скорость задаёт скетч, а не привычка.", "Жылдамдықты әдет емес, скетч анықтайды.")),
        no(l("Any speed works over USB", "По USB подойдёт любая", "USB арқылы кез келгені жарайды"), l("The ESP32's USB chip still sends at the sketch's speed.", "USB-чип ESP32 всё равно передаёт на скорости из скетча.", "ESP32-нің USB чипі бәрібір скетчтегі жылдамдықпен жібереді.")),
      ] },
    ],
    unlocks: ["ir-remote-decoder", "lcd-thermometer-ds18b20"],
  },
];
