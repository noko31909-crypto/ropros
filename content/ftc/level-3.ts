import type { FtcLesson, L } from "./types";

/** One string in all three site languages. */
const t = (en: string, ru: string, kk: string): L => ({ en, ru, kk });

const FTC_DOCS = { label: "FTC Docs (official)", href: "https://ftc-docs.firstinspires.org/", official: true };
const FTC_SDK = {
  label: "FtcRobotController / FTC SDK (GitHub, official)",
  href: "https://github.com/FIRST-Tech-Challenge/FtcRobotController",
  official: true,
};
const REV_DOCS = { label: "REV Robotics documentation", href: "https://docs.revrobotics.com/" };

/** Level 3: FTC programming in Java with the FTC SDK. */
export const LEVEL_3: FtcLesson[] = [
  // 1 ────────────────────────────────────────────────────────────────────────────
  {
    id: "l3-java-basics",
    level: 3,
    title: t("Java essentials for FTC", "Основы Java для FTC", "FTC үшін Java негіздері"),
    summary: t(
      "The parts of Java you meet in every FTC OpMode: classes, fields, methods, types, conditions and loops.",
      "Та часть Java, которая встречается в каждом FTC OpMode: классы, поля, методы, типы, условия и циклы.",
      "Әр FTC OpMode-та кездесетін Java бөлігі: кластар, өрістер, әдістер, типтер, шарттар және циклдер.",
    ),
    minutes: 45,
    objectives: [
      t(
        "Read a Java class and point out its fields and methods.",
        "Читать Java-класс и находить в нём поля и методы.",
        "Java класын оқып, ондағы өрістер мен әдістерді таба білу.",
      ),
      t(
        "Choose between int, double and boolean for a value.",
        "Выбирать между int, double и boolean для значения.",
        "Мән үшін int, double және boolean типтерінің бірін таңдай білу.",
      ),
      t(
        "Write if/else decisions and for/while loops.",
        "Писать условия if/else и циклы for/while.",
        "if/else шарттарын және for/while циклдерін жаза білу.",
      ),
      t(
        "Recognise the @Override public void runOpMode() shape used by every LinearOpMode.",
        "Узнавать форму @Override public void runOpMode(), которую использует каждый LinearOpMode.",
        "Әр LinearOpMode қолданатын @Override public void runOpMode() пішінін тани білу.",
      ),
    ],
    body: [
      t(
        "Java code lives in classes. A class is a blueprint: its fields hold data (for example the maximum motor power) and its methods are named blocks of code that do something (for example clip a power value). In FTC every program you can choose on the Driver Station, called an OpMode, is one class.",
        "Код на Java живёт в классах. Класс — это чертёж: поля хранят данные (например, максимальную мощность мотора), а методы — это именованные блоки кода, которые что-то делают (например, ограничивают мощность). В FTC каждая программа, которую можно выбрать на Driver Station (она называется OpMode), — это один класс.",
        "Java коды кластарда тұрады. Класс — сызба сияқты: өрістер деректерді сақтайды (мысалы, қозғалтқыштың ең үлкен қуатын), ал әдістер — бір әрекет орындайтын атаулы код блоктары (мысалы, қуат мәнін шектеу). FTC-де Driver Station-да таңдауға болатын әр бағдарлама, яғни OpMode, — бір класс.",
      ),
      t(
        "Every value has a type. Use int for whole numbers such as encoder ticks, double for decimals such as motor power from -1.0 to 1.0, and boolean for true/false such as whether a button is pressed. Java checks types before the program runs, so putting 0.5 into an int is a compile error, not a surprise on the field.",
        "У каждого значения есть тип. int — для целых чисел, например тиков энкодера; double — для дробных, например мощности мотора от -1.0 до 1.0; boolean — для true/false, например нажата ли кнопка. Java проверяет типы до запуска программы, поэтому попытка записать 0.5 в int — ошибка компиляции, а не сюрприз на поле.",
        "Әр мәннің типі бар. int — бүтін сандар үшін, мысалы энкодер тиктері; double — бөлшек сандар үшін, мысалы -1.0-ден 1.0-ге дейінгі қозғалтқыш қуаты; boolean — true/false үшін, мысалы батырма басылды ма. Java типтерді бағдарлама іске қосылмай тұрып тексереді, сондықтан int-ке 0.5 жазу — алаңдағы күтпеген жағдай емес, компиляция қатесі.",
      ),
      t(
        "Programs make decisions with if / else if / else and repeat work with loops. A for loop runs a known number of times; a while loop runs as long as its condition is true. Robot code is mostly one big while loop: read the gamepad and sensors, decide, set motor powers, repeat many times per second.",
        "Программа принимает решения через if / else if / else и повторяет работу в циклах. Цикл for выполняется известное число раз, цикл while — пока условие истинно. Код робота — это в основном один большой цикл while: прочитать геймпад и датчики, решить, задать мощность моторам и повторить много раз в секунду.",
        "Бағдарлама if / else if / else арқылы шешім қабылдайды және циклдер арқылы жұмысты қайталайды. for циклі белгілі рет орындалады, while циклі шарт ақиқат болғанша орындалады. Робот коды негізінен бір үлкен while циклі: геймпад пен датчиктерді оқу, шешу, қозғалтқыштарға қуат беру, мұны секундына көп рет қайталау.",
      ),
      t(
        "An FTC LinearOpMode is a class that extends LinearOpMode and overrides one method: @Override public void runOpMode(). Inside it you set up hardware, call waitForStart(), then loop while opModeIsActive(). The @Override annotation tells Java you mean to replace the parent class's method; if you misspell the name, the compiler warns you instead of silently creating a new method.",
        "LinearOpMode в FTC — это класс, который наследует (extends) LinearOpMode и переопределяет один метод: @Override public void runOpMode(). Внутри вы настраиваете оборудование, вызываете waitForStart(), а затем крутите цикл, пока opModeIsActive(). Аннотация @Override говорит Java, что вы заменяете метод родительского класса; если имя написано с ошибкой, компилятор предупредит, а не создаст молча новый метод.",
        "FTC-дегі LinearOpMode — LinearOpMode-ты кеңейтетін (extends) және бір әдісті қайта анықтайтын класс: @Override public void runOpMode(). Оның ішінде жабдықты баптайсыз, waitForStart() шақырасыз, содан кейін opModeIsActive() болғанша цикл жүргізесіз. @Override аннотациясы Java-ға ата-класс әдісін ауыстырып жатқаныңызды айтады; атауын қате жазсаңыз, компилятор жаңа әдісті үнсіз жасамай, ескертеді.",
      ),
    ],
    code: {
      lang: "java",
      status: "reviewed",
      sdk: "Java 17",
      source: `public class DriveMath {
    // Fields: data that each DriveMath object keeps
    private double maxPower = 0.8;
    private int loopCount = 0;

    // A method with an input (power) and an output (a double)
    public double clip(double power) {
        if (power > maxPower) {
            return maxPower;
        } else if (power < -maxPower) {
            return -maxPower;
        }
        return power;
    }

    public void countDown() {
        for (int i = 3; i > 0; i--) {
            System.out.println("Starting in " + i);
        }
        boolean running = true;
        while (running) {
            loopCount++;
            if (loopCount >= 5) {
                running = false;
            }
        }
        System.out.println("Loops: " + loopCount);
    }

    public static void main(String[] args) {
        DriveMath math = new DriveMath();
        System.out.println(math.clip(1.5));   // 0.8
        System.out.println(math.clip(-0.3));  // -0.3
        math.countDown();
    }
}`,
    },
    mistakes: [
      t(
        "Comparing with = instead of ==. In Java, = assigns a value; == compares two numbers or booleans.",
        "Сравнение через = вместо ==. В Java = присваивает значение, а == сравнивает числа или boolean.",
        "== орнына = арқылы салыстыру. Java-да = мән береді, ал == сандарды немесе boolean мәндерді салыстырады.",
      ),
      t(
        "Integer division: 3 / 2 is 1, not 1.5, because both numbers are int. Write 3.0 / 2 or use double variables.",
        "Целочисленное деление: 3 / 2 равно 1, а не 1.5, потому что оба числа int. Пишите 3.0 / 2 или используйте double.",
        "Бүтін санды бөлу: 3 / 2 нәтижесі 1.5 емес, 1, өйткені екі сан да int. 3.0 / 2 деп жазыңыз немесе double қолданыңыз.",
      ),
      t(
        "A missing or extra curly brace, which moves code outside the loop or method you meant. Let the editor auto-format and check the indentation.",
        "Пропущенная или лишняя фигурная скобка, из-за которой код оказывается вне нужного цикла или метода. Используйте автоформатирование редактора и проверяйте отступы.",
        "Жетіспейтін немесе артық жүйелі жақша, соның кесірінен код керекті циклден не әдістен тыс қалады. Редактордың автоформаттауын қолданып, шегіністерді тексеріңіз.",
      ),
    ],
    exercise: t(
      "Copy DriveMath into any Java environment (an online Java compiler is enough). Add a method double scale(double power, double factor) that multiplies the power by the factor and then passes the result through clip(). Call it from main with scale(0.6, 2) and scale(-0.2, 3).",
      "Скопируйте DriveMath в любую среду Java (хватит онлайн-компилятора). Добавьте метод double scale(double power, double factor), который умножает мощность на коэффициент и пропускает результат через clip(). Вызовите его из main: scale(0.6, 2) и scale(-0.2, 3).",
      "DriveMath класын кез келген Java ортасына көшіріңіз (онлайн компилятор да жеткілікті). double scale(double power, double factor) әдісін қосыңыз: ол қуатты коэффициентке көбейтіп, нәтижені clip() арқылы өткізсін. main ішінен scale(0.6, 2) және scale(-0.2, 3) шақырыңыз.",
    ),
    expected: t(
      "The program prints 0.8, -0.3, the countdown 3-2-1, Loops: 5, then 0.8 (1.2 clipped) and -0.6 (within limits). You can explain why each number appears.",
      "Программа печатает 0.8, -0.3, отсчёт 3-2-1, Loops: 5, затем 0.8 (1.2 ограничено) и -0.6 (в пределах). Вы можете объяснить, откуда каждое число.",
      "Бағдарлама 0.8, -0.3, 3-2-1 кері санауын, Loops: 5, содан кейін 0.8 (1.2 шектелген) және -0.6 (шекте) шығарады. Әр санның неге шыққанын түсіндіре аласыз.",
    ),
    questions: [
      {
        id: "l3-java-basics-q1",
        prompt: t(
          "Which type should hold a motor power like 0.35?",
          "Какой тип подходит для мощности мотора, например 0.35?",
          "0.35 сияқты қозғалтқыш қуатын қай тип сақтауы керек?",
        ),
        options: [
          {
            text: t("int", "int", "int"),
            why: t(
              "int holds only whole numbers; 0.35 would not fit and the code would not compile without a cast that drops the fraction.",
              "int хранит только целые числа; 0.35 туда не поместится, и без приведения типа, отбрасывающего дробь, код не скомпилируется.",
              "int тек бүтін сандарды сақтайды; 0.35 сыймайды, бөлшекті тастайтын түрлендірусіз код компиляцияланбайды.",
            ),
          },
          {
            text: t("double", "double", "double"),
            ok: true,
            why: t(
              "Right: double stores decimals, and DcMotor.setPower takes a double from -1.0 to 1.0.",
              "Верно: double хранит дробные числа, а DcMotor.setPower принимает double от -1.0 до 1.0.",
              "Дұрыс: double бөлшек сандарды сақтайды, ал DcMotor.setPower -1.0-ден 1.0-ге дейінгі double қабылдайды.",
            ),
          },
          {
            text: t("boolean", "boolean", "boolean"),
            why: t(
              "boolean is only true or false. It suits a button state, not an amount of power.",
              "boolean — только true или false. Он подходит для состояния кнопки, а не для величины мощности.",
              "boolean — тек true немесе false. Ол батырма күйіне жарайды, қуат шамасына емес.",
            ),
          },
        ],
      },
      {
        id: "l3-java-basics-q2",
        prompt: t(
          "What does 7 / 2 evaluate to in Java when both are int?",
          "Чему равно 7 / 2 в Java, если оба числа int?",
          "Екі сан да int болса, Java-да 7 / 2 неге тең?",
        ),
        options: [
          {
            text: t("3.5", "3.5", "3.5"),
            why: t(
              "That is the maths answer, but int / int in Java throws away the fractional part.",
              "Это математический ответ, но int / int в Java отбрасывает дробную часть.",
              "Бұл математикалық жауап, бірақ Java-да int / int бөлшек бөлігін тастайды.",
            ),
          },
          {
            text: t("4", "4", "4"),
            why: t(
              "Java does not round to the nearest whole number here; it truncates toward zero.",
              "Java здесь не округляет до ближайшего целого, а отбрасывает дробь в сторону нуля.",
              "Java мұнда жақын бүтінге дөңгелектемейді, бөлшекті нөлге қарай тастайды.",
            ),
          },
          {
            text: t("3", "3", "3"),
            ok: true,
            why: t(
              "Right: integer division truncates, so 7 / 2 is 3. Use 7.0 / 2 to get 3.5.",
              "Верно: целочисленное деление отбрасывает дробь, поэтому 7 / 2 = 3. Чтобы получить 3.5, пишите 7.0 / 2.",
              "Дұрыс: бүтін санды бөлу бөлшекті тастайды, сондықтан 7 / 2 = 3. 3.5 алу үшін 7.0 / 2 деп жазыңыз.",
            ),
          },
        ],
      },
      {
        id: "l3-java-basics-q3",
        prompt: t(
          "Why do FTC OpModes put @Override above public void runOpMode()?",
          "Зачем в FTC OpMode над public void runOpMode() пишут @Override?",
          "FTC OpMode-та public void runOpMode() үстіне неге @Override жазады?",
        ),
        options: [
          {
            text: t(
              "It makes the method run faster on the Control Hub.",
              "Чтобы метод быстрее работал на Control Hub.",
              "Әдіс Control Hub-та жылдамырақ жұмыс істеуі үшін.",
            ),
            why: t(
              "Annotations like @Override do not change speed; they are checks and labels for the compiler.",
              "Аннотации вроде @Override не влияют на скорость; это проверки и метки для компилятора.",
              "@Override сияқты аннотациялар жылдамдыққа әсер етпейді; олар компиляторға арналған тексеру мен белгі.",
            ),
          },
          {
            text: t(
              "It says the method replaces runOpMode from LinearOpMode, so a typo becomes a compile error.",
              "Он говорит, что метод заменяет runOpMode из LinearOpMode, и опечатка станет ошибкой компиляции.",
              "Ол әдіс LinearOpMode-тағы runOpMode-ты ауыстыратынын білдіреді, сондықтан қате жазу компиляция қатесіне айналады.",
            ),
            ok: true,
            why: t(
              "Right: without it, a misspelt runOpmode would compile as a new, never-called method and the robot would do nothing.",
              "Верно: без неё опечатка runOpmode скомпилировалась бы как новый метод, который никто не вызывает, и робот ничего бы не делал.",
              "Дұрыс: онсыз қате жазылған runOpmode ешкім шақырмайтын жаңа әдіс ретінде компиляцияланып, робот ештеңе істемес еді.",
            ),
          },
          {
            text: t(
              "It registers the OpMode so it appears on the Driver Station.",
              "Она регистрирует OpMode, чтобы он появился на Driver Station.",
              "Ол OpMode-ты Driver Station-да көрінетіндей тіркейді.",
            ),
            why: t(
              "Registration is done by the @TeleOp or @Autonomous annotation on the class, not by @Override.",
              "Регистрацию делает аннотация @TeleOp или @Autonomous на классе, а не @Override.",
              "Тіркеуді @Override емес, класстағы @TeleOp немесе @Autonomous аннотациясы жасайды.",
            ),
          },
        ],
      },
    ],
    docs: [
      { label: "The Java Tutorials (Oracle)", href: "https://docs.oracle.com/javase/tutorial/" },
      FTC_DOCS,
    ],
  },

  // 2 ────────────────────────────────────────────────────────────────────────────
  {
    id: "l3-setup",
    level: 3,
    season: "2026-2027",
    title: t("Tools and hardware setup", "Инструменты и настройка оборудования", "Құралдар және жабдықты баптау"),
    summary: t(
      "Android Studio or OnBot Java, the REV Control Hub and Driver Station, firmware updates and the hardware configuration.",
      "Android Studio или OnBot Java, REV Control Hub и Driver Station, обновление прошивки и конфигурация оборудования.",
      "Android Studio немесе OnBot Java, REV Control Hub пен Driver Station, микробағдарламаны жаңарту және жабдық конфигурациясы.",
    ),
    minutes: 60,
    objectives: [
      t(
        "Choose between Android Studio and OnBot Java for your team.",
        "Выбрать между Android Studio и OnBot Java для своей команды.",
        "Командаңыз үшін Android Studio мен OnBot Java арасынан таңдау жасау.",
      ),
      t(
        "Connect a Driver Station to a Control Hub and update both with REV Hardware Client.",
        "Подключить Driver Station к Control Hub и обновить оба через REV Hardware Client.",
        "Driver Station-ды Control Hub-қа қосып, екеуін де REV Hardware Client арқылы жаңарту.",
      ),
      t(
        "Create a hardware configuration whose device names match the code.",
        "Создать конфигурацию оборудования, в которой имена устройств совпадают с кодом.",
        "Құрылғы атаулары кодпен сәйкес келетін жабдық конфигурациясын жасау.",
      ),
      t(
        "Deploy and run a first OpMode that shows telemetry.",
        "Загрузить и запустить первый OpMode, который показывает телеметрию.",
        "Телеметрия көрсететін алғашқы OpMode-ты жүктеп, іске қосу.",
      ),
    ],
    body: [
      t(
        "There are two official ways to write FTC Java. Android Studio (for the FTC SDK 12.0 release this season that means Narwhal 3 Feature Drop or later) opens the FtcRobotController project from GitHub; you write code in the TeamCode module and install it over USB or Wi-Fi. OnBot Java runs in a web browser served by the Control Hub itself, so it needs no installation and suits school computers. A common approach is to start in OnBot Java and move to Android Studio when the team wants Git, libraries and better code completion.",
        "Есть два официальных способа писать Java для FTC. Android Studio (для FTC SDK 12.0 в этом сезоне нужна Narwhal 3 Feature Drop или новее) открывает проект FtcRobotController с GitHub; код пишется в модуле TeamCode и устанавливается по USB или Wi-Fi. OnBot Java работает в браузере, страницу отдаёт сам Control Hub, поэтому ничего ставить не нужно, и это удобно на школьных компьютерах. Распространённый подход — начать с OnBot Java и перейти на Android Studio, когда команде понадобятся Git, библиотеки и хорошее автодополнение.",
        "FTC үшін Java жазудың екі ресми жолы бар. Android Studio (осы маусымдағы FTC SDK 12.0 үшін Narwhal 3 Feature Drop немесе жаңасы керек) GitHub-тағы FtcRobotController жобасын ашады; код TeamCode модулінде жазылып, USB немесе Wi-Fi арқылы орнатылады. OnBot Java браузерде жұмыс істейді, бетті Control Hub-тың өзі береді, сондықтан ештеңе орнатудың қажеті жоқ, мектеп компьютерлеріне ыңғайлы. Жиі қолданылатын тәсіл — OnBot Java-дан бастап, команда Git, кітапханалар және жақсы автотолтыру қажет еткенде Android Studio-ға ауысу.",
      ),
      t(
        "The REV Control Hub is the robot's brain: it runs your OpModes and has motor, servo, digital, analog and I2C ports plus a built-in IMU. The Driver Station (a REV Driver Hub or an approved Android phone running the Driver Station app) connects to it over Wi-Fi, holds the gamepads and starts or stops OpModes. Which devices are legal in competition is set by the season's Competition Manual, so check it before buying anything.",
        "REV Control Hub — мозг робота: он выполняет ваши OpMode и имеет порты для моторов, сервоприводов, цифровых, аналоговых и I2C-датчиков, а также встроенный IMU. Driver Station (REV Driver Hub или разрешённый Android-телефон с приложением Driver Station) подключается к нему по Wi-Fi, к нему подключаются геймпады, и с него запускают и останавливают OpMode. Какие устройства разрешены на соревнованиях, определяет Competition Manual текущего сезона — проверяйте его перед покупкой.",
        "REV Control Hub — роботтың миы: ол OpMode-тарыңызды орындайды, қозғалтқыш, серво, цифрлық, аналогтық және I2C порттары мен кірістірілген IMU-ы бар. Driver Station (REV Driver Hub немесе Driver Station қосымшасы бар рұқсат етілген Android телефоны) оған Wi-Fi арқылы қосылады, геймпадтар соған жалғанады, OpMode-тар сол арқылы іске қосылып, тоқтатылады. Жарыста қай құрылғылар рұқсат етілгенін маусымның Competition Manual-ы анықтайды, сатып алмас бұрын тексеріңіз.",
      ),
      t(
        "Before the first programming session, update the Control Hub operating system, the Robot Controller app, the Driver Station app and the hub firmware with REV Hardware Client on a Windows PC. Mismatched versions between Robot Controller and Driver Station are a frequent cause of connection problems. Keep the Wi-Fi name and password written down for the team.",
        "Перед первым занятием по программированию обновите ОС Control Hub, приложение Robot Controller, приложение Driver Station и прошивку хаба через REV Hardware Client на компьютере с Windows. Несовпадение версий Robot Controller и Driver Station — частая причина проблем с подключением. Запишите имя и пароль Wi-Fi для всей команды.",
        "Бірінші бағдарламалау сабағына дейін Windows компьютеріндегі REV Hardware Client арқылы Control Hub операциялық жүйесін, Robot Controller қосымшасын, Driver Station қосымшасын және хаб микробағдарламасын жаңартыңыз. Robot Controller мен Driver Station нұсқаларының сәйкес келмеуі — байланыс мәселелерінің жиі себебі. Wi-Fi атауы мен құпиясөзін бүкіл командаға жазып қойыңыз.",
      ),
      t(
        "The hardware configuration tells the SDK what is plugged into each port and gives it a name. On the Driver Station open Configure Robot, scan, then name each device, for example left_drive on motor port 0 and claw on servo port 0, and save and activate the configuration. In code, hardwareMap.get(DcMotor.class, \"left_drive\") looks that name up. Names must match exactly, including capitals and underscores; a mismatch stops the OpMode with an error at init.",
        "Конфигурация оборудования сообщает SDK, что подключено к каждому порту, и даёт устройству имя. На Driver Station откройте Configure Robot, выполните сканирование, назовите каждое устройство, например left_drive на моторном порту 0 и claw на серво-порту 0, затем сохраните и активируйте конфигурацию. В коде hardwareMap.get(DcMotor.class, \"left_drive\") ищет устройство по этому имени. Имена должны совпадать точно, включая регистр и подчёркивания; при несовпадении OpMode остановится с ошибкой ещё на init.",
        "Жабдық конфигурациясы SDK-ға әр портқа не қосылғанын айтып, құрылғыға атау береді. Driver Station-да Configure Robot ашып, сканерлеңіз, әр құрылғыны атаңыз, мысалы 0-ші қозғалтқыш портында left_drive, 0-ші серво портында claw, сосын конфигурацияны сақтап, белсендіріңіз. Кодта hardwareMap.get(DcMotor.class, \"left_drive\") құрылғыны осы атау бойынша іздейді. Атаулар бас әріптер мен астын сызуларды қоса дәл сәйкес келуі тиіс; сәйкес келмесе, OpMode init кезінде қатемен тоқтайды.",
      ),
    ],
    code: {
      lang: "java",
      status: "reviewed",
      sdk: "FTC SDK 12.0",
      source: `package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

@TeleOp(name = "Hello Robot", group = "Academy")
public class HelloRobot extends LinearOpMode {
    @Override
    public void runOpMode() {
        telemetry.addData("Status", "Initialized, press START");
        telemetry.update();

        waitForStart();

        while (opModeIsActive()) {
            telemetry.addData("Status", "Running");
            telemetry.addData("Run time (s)", "%.1f", getRuntime());
            telemetry.update();
        }
    }
}`,
    },
    diagram: `  Gamepads --USB--> Driver Station (Driver Hub / phone)
                           |
                           | Wi-Fi
                           v
  12 V battery --> switch --> REV Control Hub (runs OpModes)
                           |        |          |
                motor 0-3  |  servo 0-5   I2C bus 0
                           v        v          v
                 DC motors +     servos    built-in IMU,
                 encoder cables            sensors`,
    mistakes: [
      t(
        "Naming a device Left_Drive in the configuration but left_drive in code. The lookup is exact, so init fails.",
        "Назвать устройство в конфигурации Left_Drive, а в коде left_drive. Поиск точный, поэтому init падает.",
        "Конфигурацияда құрылғыны Left_Drive, ал кодта left_drive деп атау. Іздеу дәл, сондықтан init сәтсіз аяқталады.",
      ),
      t(
        "Saving a configuration but forgetting to activate it, so the robot still uses an old one.",
        "Сохранить конфигурацию, но забыть её активировать, из-за чего робот работает со старой.",
        "Конфигурацияны сақтап, бірақ белсендіруді ұмыту, сондықтан робот ескісін қолданады.",
      ),
      t(
        "Running different software versions on the Robot Controller and Driver Station.",
        "Разные версии ПО на Robot Controller и Driver Station.",
        "Robot Controller мен Driver Station-да әртүрлі бағдарламалық нұсқалар.",
      ),
    ],
    exercise: t(
      "Update the Control Hub and Driver Station with REV Hardware Client. Create a configuration named academy with one motor called left_drive. Add HelloRobot in OnBot Java or Android Studio, build it, select it on the Driver Station and run it.",
      "Обновите Control Hub и Driver Station через REV Hardware Client. Создайте конфигурацию academy с одним мотором left_drive. Добавьте HelloRobot в OnBot Java или Android Studio, соберите, выберите на Driver Station и запустите.",
      "Control Hub пен Driver Station-ды REV Hardware Client арқылы жаңартыңыз. Бір left_drive қозғалтқышы бар academy атты конфигурация жасаңыз. HelloRobot-ты OnBot Java немесе Android Studio-ға қосып, жинаңыз, Driver Station-да таңдап, іске қосыңыз.",
    ),
    expected: t(
      "Hello Robot appears in the TeleOp list. After INIT the screen shows Initialized; after START it shows Running and a run time that counts up.",
      "Hello Robot появляется в списке TeleOp. После INIT на экране Initialized, после START — Running и растущее время работы.",
      "Hello Robot TeleOp тізімінде пайда болады. INIT-тен кейін экранда Initialized, START-тан кейін Running және өсіп отыратын жұмыс уақыты көрінеді.",
    ),
    questions: [
      {
        id: "l3-setup-q1",
        prompt: t(
          "Your OpMode stops at init with a message that no device named arm_motor was found. What is the first thing to check?",
          "OpMode останавливается на init с сообщением, что устройство arm_motor не найдено. Что проверить первым делом?",
          "OpMode init кезінде arm_motor атты құрылғы табылмады деген хабармен тоқтайды. Алдымен нені тексеру керек?",
        ),
        options: [
          {
            text: t(
              "The motor's wiring and the battery voltage.",
              "Проводку мотора и напряжение аккумулятора.",
              "Қозғалтқыш сымдарын және аккумулятор кернеуін.",
            ),
            why: t(
              "A hardware map lookup does not test wiring; it only checks the name in the active configuration.",
              "Поиск в hardwareMap не проверяет проводку, он только ищет имя в активной конфигурации.",
              "hardwareMap іздеуі сымдарды тексермейді, тек белсенді конфигурациядағы атауды іздейді.",
            ),
          },
          {
            text: t(
              "That the active configuration has a device with exactly that name and type.",
              "Что в активной конфигурации есть устройство с точно таким именем и типом.",
              "Белсенді конфигурацияда дәл сондай атауы мен типі бар құрылғының бар екенін.",
            ),
            ok: true,
            why: t(
              "Right: spelling, capitals and the active configuration are the usual causes.",
              "Верно: обычно причина в написании, регистре или не той активной конфигурации.",
              "Дұрыс: әдетте себеп жазылуда, бас әріптерде немесе белсенді конфигурацияда.",
            ),
          },
          {
            text: t(
              "Whether Android Studio is up to date.",
              "Обновлена ли Android Studio.",
              "Android Studio жаңартылған ба.",
            ),
            why: t(
              "The code compiled and installed, so the editor is not the problem; the name lookup is.",
              "Код скомпилировался и установился, значит дело не в редакторе, а в поиске имени.",
              "Код компиляцияланып, орнатылды, демек мәселе редакторда емес, атау іздеуде.",
            ),
          },
        ],
      },
      {
        id: "l3-setup-q2",
        prompt: t(
          "What does OnBot Java need on the team's computer?",
          "Что нужно OnBot Java на компьютере команды?",
          "OnBot Java-ға команда компьютерінде не керек?",
        ),
        options: [
          {
            text: t(
              "Only a web browser connected to the Control Hub's Wi-Fi.",
              "Только браузер, подключённый к Wi-Fi Control Hub.",
              "Тек Control Hub Wi-Fi-ына қосылған браузер.",
            ),
            ok: true,
            why: t(
              "Right: the editor and compiler run on the Control Hub and are served as a web page.",
              "Верно: редактор и компилятор работают на Control Hub и открываются как веб-страница.",
              "Дұрыс: редактор мен компилятор Control Hub-та жұмыс істеп, веб-бет ретінде ашылады.",
            ),
          },
          {
            text: t(
              "Android Studio and the FtcRobotController project.",
              "Android Studio и проект FtcRobotController.",
              "Android Studio және FtcRobotController жобасы.",
            ),
            why: t(
              "That is the other workflow. OnBot Java exists precisely so you do not need Android Studio.",
              "Это другой способ работы. OnBot Java и существует для того, чтобы обойтись без Android Studio.",
              "Бұл басқа жұмыс тәсілі. OnBot Java дәл Android Studio-сыз жұмыс істеу үшін бар.",
            ),
          },
          {
            text: t(
              "The Arduino IDE.",
              "Arduino IDE.",
              "Arduino IDE.",
            ),
            why: t(
              "The Arduino IDE programs Arduino boards, which are not robot controllers in FTC. FTC code runs on the Control Hub.",
              "Arduino IDE программирует платы Arduino, которые не являются контроллерами робота в FTC. Код FTC работает на Control Hub.",
              "Arduino IDE FTC-де робот контроллері болып саналмайтын Arduino тақталарын бағдарламалайды. FTC коды Control Hub-та жұмыс істейді.",
            ),
          },
        ],
      },
      {
        id: "l3-setup-q3",
        prompt: t(
          "Where are the gamepads plugged in during a match?",
          "Куда подключаются геймпады во время матча?",
          "Матч кезінде геймпадтар қайда қосылады?",
        ),
        options: [
          {
            text: t("Into the Control Hub on the robot.", "В Control Hub на роботе.", "Роботтағы Control Hub-қа."),
            why: t(
              "The Control Hub is on the robot; gamepads stay with the drivers and reach the robot through the Driver Station.",
              "Control Hub стоит на роботе; геймпады остаются у пилотов и передают данные через Driver Station.",
              "Control Hub роботта тұрады; геймпадтар жүргізушілерде қалып, деректі Driver Station арқылы жібереді.",
            ),
          },
          {
            text: t("Into the Driver Station.", "В Driver Station.", "Driver Station-ға."),
            ok: true,
            why: t(
              "Right: the Driver Station reads the gamepads and sends their state to the robot over Wi-Fi.",
              "Верно: Driver Station читает геймпады и передаёт их состояние роботу по Wi-Fi.",
              "Дұрыс: Driver Station геймпадтарды оқып, күйін роботқа Wi-Fi арқылы жібереді.",
            ),
          },
          {
            text: t("Into a laptop running Android Studio.", "В ноутбук с Android Studio.", "Android Studio орнатылған ноутбукқа."),
            why: t(
              "Android Studio is for writing and installing code, not for driving the robot in a match.",
              "Android Studio нужна для написания и установки кода, а не для управления роботом в матче.",
              "Android Studio код жазу және орнату үшін, матчта робот басқару үшін емес.",
            ),
          },
        ],
      },
    ],
    docs: [
      FTC_DOCS,
      FTC_SDK,
      REV_DOCS,
      { label: "Android Studio (download)", href: "https://developer.android.com/studio" },
    ],
  },

  // 3 ────────────────────────────────────────────────────────────────────────────
  {
    id: "l3-teleop",
    level: 3,
    title: t("Your first TeleOp", "Первый TeleOp", "Алғашқы TeleOp"),
    summary: t(
      "Map motors, set their direction, drive with the gamepad sticks, move a servo with buttons and report with telemetry.",
      "Подключить моторы, задать направление, ездить стиками геймпада, управлять сервоприводом кнопками и выводить телеметрию.",
      "Қозғалтқыштарды байланыстыру, бағытын орнату, геймпад таяқшаларымен жүру, батырмалармен сервоны басқару және телеметрия шығару.",
    ),
    minutes: 60,
    objectives: [
      t(
        "Get motors and a servo from hardwareMap and set motor direction.",
        "Получить моторы и сервопривод из hardwareMap и задать направление моторов.",
        "hardwareMap-тан қозғалтқыштар мен сервоны алып, қозғалтқыш бағытын орнату.",
      ),
      t(
        "Read gamepad sticks correctly, including the inverted Y axis.",
        "Правильно читать стики геймпада, учитывая инвертированную ось Y.",
        "Геймпад таяқшаларын, оның ішінде кері Y осін ескеріп, дұрыс оқу.",
      ),
      t(
        "Mix stick values into tank or arcade drive and keep powers within -1..1.",
        "Смешивать значения стиков в танковое или аркадное управление и держать мощность в пределах -1..1.",
        "Таяқша мәндерін танктік немесе аркадалық басқаруға біріктіріп, қуатты -1..1 аралығында ұстау.",
      ),
      t(
        "Move a servo to set positions with buttons.",
        "Перемещать сервопривод в заданные положения кнопками.",
        "Батырмалармен сервоны белгіленген күйлерге бұру.",
      ),
    ],
    body: [
      t(
        "TeleOp is the driver-controlled part of a match. The OpMode gets each motor and servo by its configured name, sets things that do not change (direction, zero-power behaviour), waits for START, then loops: read the gamepad, compute powers, set them, show telemetry. Everything inside the loop should be fast; never put a long sleep there, or the robot stops responding to the sticks.",
        "TeleOp — часть матча, где роботом управляют пилоты. OpMode получает каждый мотор и сервопривод по имени из конфигурации, задаёт то, что не меняется (направление, поведение при нулевой мощности), ждёт START и крутит цикл: прочитать геймпад, вычислить мощности, задать их, показать телеметрию. Всё в цикле должно выполняться быстро; не ставьте туда долгий sleep, иначе робот перестанет слушаться стиков.",
        "TeleOp — матчтың жүргізушілер басқаратын бөлігі. OpMode әр қозғалтқыш пен сервоны конфигурациядағы атауы бойынша алады, өзгермейтін нәрселерді (бағыт, нөлдік қуаттағы мінез-құлық) орнатады, START-ты күтеді, содан кейін цикл жүргізеді: геймпадты оқу, қуаттарды есептеу, оларды беру, телеметрия көрсету. Цикл ішіндегінің бәрі тез орындалуы тиіс; онда ұзақ sleep қоймаңыз, әйтпесе робот таяқшаларға жауап бермей қалады.",
      ),
      t(
        "On most drivetrains the motors on the left and right sides face opposite ways, so the same power spins them in opposite directions. Reverse one side with setDirection(DcMotorSimple.Direction.REVERSE). Which side depends on your gearbox and mounting, so test: push forward gently and see whether both wheels roll forward.",
        "На большинстве шасси моторы левой и правой стороны смотрят в разные стороны, поэтому одинаковая мощность крутит их в противоположных направлениях. Разверните одну сторону через setDirection(DcMotorSimple.Direction.REVERSE). Какую именно — зависит от редуктора и крепления, поэтому проверьте: аккуратно дайте вперёд и посмотрите, едут ли оба колеса вперёд.",
        "Шассилердің көбінде сол және оң жақ қозғалтқыштары қарама-қарсы қарайды, сондықтан бірдей қуат оларды қарама-қарсы бағытта айналдырады. Бір жағын setDirection(DcMotorSimple.Direction.REVERSE) арқылы кері бұрыңыз. Қай жағы екені редуктор мен бекітуге байланысты, сондықтан тексеріңіз: абайлап алға беріп, екі дөңгелектің де алға жүретінін қараңыз.",
      ),
      t(
        "Gamepad sticks return values from -1.0 to 1.0, but the Y axis is inverted: pushing a stick forward gives a negative left_stick_y. That is why drive code uses -gamepad1.left_stick_y. Tank drive uses one stick per side. Arcade drive uses one stick for forward/back and another for turning: left = drive + turn, right = drive - turn. When the sum goes above 1.0, divide both sides by the largest value so turning still works at full speed.",
        "Стики геймпада выдают значения от -1.0 до 1.0, но ось Y инвертирована: стик вперёд даёт отрицательный left_stick_y. Поэтому в коде езды пишут -gamepad1.left_stick_y. Танковое управление — по стику на каждую сторону. Аркадное — один стик вперёд/назад, другой поворот: left = drive + turn, right = drive - turn. Если сумма больше 1.0, поделите обе стороны на наибольшее значение, чтобы поворот работал и на полной скорости.",
        "Геймпад таяқшалары -1.0-ден 1.0-ге дейін мән береді, бірақ Y осі кері: таяқшаны алға итерсеңіз, left_stick_y теріс болады. Сондықтан жүру кодында -gamepad1.left_stick_y жазылады. Танктік басқаруда әр жаққа бір таяқша. Аркадалық басқаруда бір таяқша алға/артқа, екіншісі бұрылыс: left = drive + turn, right = drive - turn. Қосынды 1.0-ден асса, бұрылыс толық жылдамдықта да жұмыс істеуі үшін екі жақты ең үлкен мәнге бөліңіз.",
      ),
      t(
        "A standard servo is commanded with setPosition from 0.0 to 1.0 across its range. It moves there and holds; it does not report its real position, and getPosition only returns the last command. Start with positions near the middle and move them in small steps, because driving a claw into a hard stop can strip gears or overload the servo. RoPros servo projects on Arduino teach the same idea, but remember Arduino boards are educational prototypes, not legal FTC robot controllers.",
        "Обычный сервопривод управляется через setPosition от 0.0 до 1.0 по его диапазону. Он поворачивается и удерживает положение; реальную позицию он не сообщает, и getPosition возвращает лишь последнюю команду. Начинайте с положений около середины и меняйте их малыми шагами: если упереть клешню в жёсткий упор, можно сорвать шестерни или перегрузить серво. Проекты RoPros с серво на Arduino учат той же идее, но платы Arduino — учебные прототипы, а не разрешённые контроллеры робота в FTC.",
        "Қарапайым серво setPosition арқылы өз ауқымында 0.0-ден 1.0-ге дейін басқарылады. Ол сол күйге бұрылып, ұстап тұрады; нақты күйін хабарламайды, getPosition тек соңғы команданы қайтарады. Ортаға жақын күйлерден бастап, оларды кішкене қадаммен өзгертіңіз: қысқышты қатты тірекке тіресеңіз, тісті дөңгелектерді бүлдіріп немесе сервоны шамадан тыс жүктеуге болады. RoPros-тың Arduino-дағы серво жобалары дәл осы идеяны үйретеді, бірақ Arduino тақталары — FTC-де рұқсат етілген робот контроллері емес, оқу прототиптері.",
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
import com.qualcomm.robotcore.hardware.DcMotorSimple;
import com.qualcomm.robotcore.hardware.Servo;

@TeleOp(name = "Arcade Drive", group = "Academy")
public class ArcadeDrive extends LinearOpMode {
    @Override
    public void runOpMode() {
        DcMotor left = hardwareMap.get(DcMotor.class, "left_drive");
        DcMotor right = hardwareMap.get(DcMotor.class, "right_drive");
        Servo claw = hardwareMap.get(Servo.class, "claw");

        // One side is mounted mirrored: test on your robot which side to reverse
        left.setDirection(DcMotorSimple.Direction.REVERSE);
        left.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        right.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);

        waitForStart();

        while (opModeIsActive()) {
            double drive = -gamepad1.left_stick_y; // forward on the stick is negative
            double turn = gamepad1.right_stick_x;
            double l = drive + turn;
            double r = drive - turn;
            double max = Math.max(1.0, Math.max(Math.abs(l), Math.abs(r)));
            left.setPower(l / max);
            right.setPower(r / max);

            if (gamepad1.a) claw.setPosition(0.3); // open: tune on your claw
            if (gamepad1.b) claw.setPosition(0.7); // close

            telemetry.addData("Left / Right", "%.2f / %.2f", l / max, r / max);
            telemetry.addData("Claw command", claw.getPosition());
            telemetry.update();
        }
    }
}`,
    },
    mistakes: [
      t(
        "Using gamepad1.left_stick_y without the minus sign, so pushing forward drives backwards.",
        "Использовать gamepad1.left_stick_y без минуса, и робот едет назад, когда стик вперёд.",
        "gamepad1.left_stick_y-ты минуссыз қолдану, сонда таяқша алға итерілгенде робот артқа жүреді.",
      ),
      t(
        "Forgetting to reverse one side, so the robot spins on the spot when it should drive straight.",
        "Забыть развернуть одну сторону, и робот крутится на месте вместо езды прямо.",
        "Бір жағын кері бұруды ұмыту, сонда робот тура жүрудің орнына бір орнында айналады.",
      ),
      t(
        "Sending powers above 1.0 without scaling. The SDK clips them, so turning disappears at full throttle.",
        "Подавать мощность больше 1.0 без масштабирования. SDK её обрежет, и на полном газу пропадёт поворот.",
        "1.0-ден асатын қуатты масштабтаусыз беру. SDK оны кеседі де, толық жылдамдықта бұрылыс жоғалады.",
      ),
    ],
    exercise: t(
      "Build a two-motor test chassis or use your team's robot on blocks with the wheels off the ground. Run ArcadeDrive, confirm forward is forward, then add a slow mode: while gamepad1.left_bumper is held, multiply both powers by 0.4.",
      "Соберите тестовое шасси с двумя моторами или поставьте робот команды на подставку колёсами в воздухе. Запустите ArcadeDrive, убедитесь, что вперёд — это вперёд, затем добавьте медленный режим: пока зажат gamepad1.left_bumper, умножайте обе мощности на 0.4.",
      "Екі қозғалтқышы бар сынақ шассиін жинаңыз немесе команда роботын дөңгелектері ауада тұратындай тірекке қойыңыз. ArcadeDrive-ты іске қосып, алға дегені алға екенін тексеріңіз, содан кейін баяу режим қосыңыз: gamepad1.left_bumper басулы тұрғанда екі қуатты да 0.4-ке көбейтіңіз.",
    ),
    expected: t(
      "Stick forward drives forward, stick right turns right, both wheels stop when released. Holding the left bumper makes everything slower, and telemetry shows powers no larger than 0.4.",
      "Стик вперёд — робот едет вперёд, стик вправо — поворачивает вправо, при отпускании колёса останавливаются. С зажатым левым бампером всё медленнее, а телеметрия показывает мощности не больше 0.4.",
      "Таяқша алға — робот алға жүреді, оңға — оңға бұрылады, жібергенде дөңгелектер тоқтайды. Сол бампер басулы болса, бәрі баяу, ал телеметрия 0.4-тен аспайтын қуатты көрсетеді.",
    ),
    questions: [
      {
        id: "l3-teleop-q1",
        prompt: t(
          "A driver pushes the left stick fully forward. What is gamepad1.left_stick_y?",
          "Пилот толкает левый стик полностью вперёд. Чему равен gamepad1.left_stick_y?",
          "Жүргізуші сол таяқшаны толығымен алға итереді. gamepad1.left_stick_y неге тең?",
        ),
        options: [
          {
            text: t("About 1.0", "Около 1.0", "Шамамен 1.0"),
            why: t(
              "It feels natural, but the FTC gamepad Y axis is inverted: forward is negative.",
              "Так кажется логичным, но ось Y геймпада в FTC инвертирована: вперёд — отрицательное значение.",
              "Солай көрінеді, бірақ FTC геймпадының Y осі кері: алға — теріс мән.",
            ),
          },
          {
            text: t("About -1.0", "Около -1.0", "Шамамен -1.0"),
            ok: true,
            why: t(
              "Right: that is why drive code negates it with -gamepad1.left_stick_y.",
              "Верно: поэтому в коде езды его инвертируют: -gamepad1.left_stick_y.",
              "Дұрыс: сондықтан жүру кодында оны -gamepad1.left_stick_y деп кері алады.",
            ),
          },
          {
            text: t("0, because it measures left and right", "0, потому что он измеряет лево-право", "0, өйткені ол солға-оңға өлшейді"),
            why: t(
              "Left and right are left_stick_x. The _y value measures forward and back.",
              "Лево-право — это left_stick_x. Значение _y измеряет вперёд-назад.",
              "Солға-оңға — left_stick_x. _y мәні алға-артқа өлшейді.",
            ),
          },
        ],
      },
      {
        id: "l3-teleop-q2",
        prompt: t(
          "In arcade drive drive = 1.0 and turn = 0.5. What should the left and right powers be after scaling?",
          "В аркадном управлении drive = 1.0 и turn = 0.5. Какими должны быть мощности слева и справа после масштабирования?",
          "Аркадалық басқаруда drive = 1.0, turn = 0.5. Масштабтаудан кейін сол және оң қуаттары қандай болуы керек?",
        ),
        options: [
          {
            text: t("1.5 and 0.5", "1.5 и 0.5", "1.5 және 0.5"),
            why: t(
              "1.5 is outside -1..1. The SDK would clip it to 1.0, and the turn would be weaker than intended.",
              "1.5 выходит за -1..1. SDK обрежет её до 1.0, и поворот окажется слабее задуманного.",
              "1.5 -1..1 аралығынан тыс. SDK оны 1.0-ге дейін кеседі, бұрылыс ойлағаннан әлсіз болады.",
            ),
          },
          {
            text: t("1.0 and 1.0", "1.0 и 1.0", "1.0 және 1.0"),
            why: t(
              "Equal powers drive straight, so the turn command would be lost entirely.",
              "Одинаковая мощность — это езда прямо, команда поворота полностью потеряется.",
              "Бірдей қуат — тура жүру, бұрылыс командасы толық жоғалады.",
            ),
          },
          {
            text: t("1.0 and about 0.33", "1.0 и около 0.33", "1.0 және шамамен 0.33"),
            ok: true,
            why: t(
              "Right: 1.5 and 0.5 are both divided by 1.5, so the ratio between sides, and therefore the turn, is kept.",
              "Верно: 1.5 и 0.5 делятся на 1.5, сохраняется соотношение сторон, а значит и поворот.",
              "Дұрыс: 1.5 пен 0.5 екеуі де 1.5-ке бөлінеді, жақтар арасындағы қатынас, демек бұрылыс та сақталады.",
            ),
          },
        ],
      },
      {
        id: "l3-teleop-q3",
        prompt: t(
          "What does servo.getPosition() return on a standard servo?",
          "Что возвращает servo.getPosition() у обычного сервопривода?",
          "Қарапайым сервода servo.getPosition() нені қайтарады?",
        ),
        options: [
          {
            text: t(
              "The angle measured by a sensor inside the servo.",
              "Угол, измеренный датчиком внутри серво.",
              "Серво ішіндегі датчик өлшеген бұрышты.",
            ),
            why: t(
              "A standard servo has no position feedback wire to the hub, so the SDK cannot know the real angle.",
              "У обычного серво нет провода обратной связи к хабу, поэтому SDK не знает реальный угол.",
              "Қарапайым сервода хабқа кері байланыс сымы жоқ, сондықтан SDK нақты бұрышты білмейді.",
            ),
          },
          {
            text: t(
              "The last position you commanded with setPosition.",
              "Последнее положение, заданное через setPosition.",
              "setPosition арқылы берілген соңғы күйді.",
            ),
            ok: true,
            why: t(
              "Right: if the servo is blocked, getPosition still reports the command, not where it really is.",
              "Верно: если серво заблокирован, getPosition всё равно вернёт команду, а не реальное положение.",
              "Дұрыс: серво бөгеліп қалса да, getPosition нақты күйін емес, команданы қайтарады.",
            ),
          },
          {
            text: t("The servo's speed in degrees per second.", "Скорость серво в градусах в секунду.", "Сервоның секундына градуспен жылдамдығын."),
            why: t(
              "Position and speed are different things; the Servo interface does not report speed.",
              "Положение и скорость — разные вещи; интерфейс Servo скорость не сообщает.",
              "Күй мен жылдамдық әртүрлі нәрсе; Servo интерфейсі жылдамдықты хабарламайды.",
            ),
          },
        ],
      },
    ],
    docs: [FTC_DOCS, FTC_SDK, { label: "goBILDA (motors, servos, structure)", href: "https://www.gobilda.com/" }],
    related: { lab: ["motors", "pwm"], guides: ["four-wheel-drive-rover", "servo-knob-control", "dc-motor-speed-controller"] },
  },

  // 4 ────────────────────────────────────────────────────────────────────────────
  {
    id: "l3-encoders",
    level: 3,
    title: t("Encoders and driving a set distance", "Энкодеры и езда на заданное расстояние", "Энкодерлер және белгілі қашықтыққа жүру"),
    summary: t(
      "Count motor rotations in ticks, convert them to distance and use RUN_TO_POSITION to stop at a target.",
      "Считать обороты мотора в тиках, переводить их в расстояние и останавливаться у цели через RUN_TO_POSITION.",
      "Қозғалтқыш айналымдарын тикпен санау, оларды қашықтыққа айналдыру және RUN_TO_POSITION арқылы мақсатта тоқтау.",
    ),
    minutes: 60,
    objectives: [
      t(
        "Find the ticks per revolution (TPR) for your motor from its specification.",
        "Найти число тиков на оборот (TPR) своего мотора по его спецификации.",
        "Қозғалтқышыңыздың бір айналымдағы тик санын (TPR) оның сипаттамасынан табу.",
      ),
      t(
        "Convert a distance into encoder ticks: ticks = distance / circumference x TPR.",
        "Переводить расстояние в тики энкодера: тики = расстояние / длина окружности x TPR.",
        "Қашықтықты энкодер тиктеріне айналдыру: тиктер = қашықтық / шеңбер ұзындығы x TPR.",
      ),
      t(
        "Use STOP_AND_RESET_ENCODER, RUN_USING_ENCODER and RUN_TO_POSITION correctly.",
        "Правильно использовать STOP_AND_RESET_ENCODER, RUN_USING_ENCODER и RUN_TO_POSITION.",
        "STOP_AND_RESET_ENCODER, RUN_USING_ENCODER және RUN_TO_POSITION режимдерін дұрыс қолдану.",
      ),
    ],
    body: [
      t(
        "An encoder counts small steps of rotation called ticks. FTC motors such as the REV HD Hex or goBILDA Yellow Jacket have an encoder on the motor; you plug its cable into the encoder port next to the motor's power port on the hub. The number of ticks per output-shaft revolution (TPR) depends on the encoder and the gearbox ratio, so there is no universal number: look it up on the motor's product page or datasheet. For example, goBILDA lists 537.7 for its 19.2:1 Yellow Jacket, while other ratios give very different values.",
        "Энкодер считает маленькие шаги вращения — тики. У моторов FTC, например REV HD Hex или goBILDA Yellow Jacket, энкодер стоит на моторе; его кабель подключается в энкодерный порт рядом с силовым портом мотора на хабе. Число тиков на оборот выходного вала (TPR) зависит от энкодера и передаточного числа редуктора, поэтому универсального числа нет: смотрите страницу товара или даташит мотора. Например, goBILDA указывает 537.7 для Yellow Jacket 19.2:1, а при других передаточных числах значения совсем другие.",
        "Энкодер айналымның кішкене қадамдарын — тиктерді санайды. REV HD Hex немесе goBILDA Yellow Jacket сияқты FTC қозғалтқыштарында энкодер қозғалтқыштың өзінде тұрады; оның кабелі хабтағы қозғалтқыштың қуат портының жанындағы энкодер портына қосылады. Шығыс біліктің бір айналымындағы тик саны (TPR) энкодер мен редуктордың беріліс санына байланысты, сондықтан әмбебап сан жоқ: қозғалтқыштың тауар бетін немесе датащитін қараңыз. Мысалы, goBILDA 19.2:1 Yellow Jacket үшін 537.7 көрсетеді, ал басқа беріліс сандарында мән мүлде басқа.",
      ),
      t(
        "To turn ticks into distance, use the wheel's circumference, which is pi x diameter. One output revolution moves the robot one circumference (if the wheel does not slip and there is no extra gearing after the motor). So distance = ticks / TPR x circumference, and ticks for a target = distance / circumference x TPR. Measure the real wheel diameter: tread wear and mecanum rollers make the printed size slightly wrong.",
        "Чтобы перевести тики в расстояние, нужна длина окружности колеса: pi x диаметр. Один оборот выходного вала перемещает робота на одну окружность (если колесо не проскальзывает и после мотора нет дополнительной передачи). Значит, расстояние = тики / TPR x окружность, а тики для цели = расстояние / окружность x TPR. Измерьте реальный диаметр колеса: износ протектора и ролики меканум-колёс делают паспортный размер немного неточным.",
        "Тиктерді қашықтыққа айналдыру үшін дөңгелектің шеңбер ұзындығы керек: pi x диаметр. Шығыс біліктің бір айналымы роботты бір шеңбер ұзындығына жылжытады (дөңгелек тайғанамаса және қозғалтқыштан кейін қосымша беріліс болмаса). Демек, қашықтық = тиктер / TPR x шеңбер ұзындығы, ал мақсатқа керек тиктер = қашықтық / шеңбер ұзындығы x TPR. Дөңгелектің нақты диаметрін өлшеңіз: протектордың тозуы мен меканум роликтері паспорттағы өлшемді сәл дәлсіз етеді.",
      ),
      t(
        "DcMotor has run modes. STOP_AND_RESET_ENCODER stops the motor and sets the count to 0. RUN_USING_ENCODER makes setPower a velocity request that the hub holds with its own speed control, which keeps both sides more even. RUN_TO_POSITION drives the motor to a target and holds it there; the order matters: setTargetPosition first, then setMode(RUN_TO_POSITION), then setPower. Switching to RUN_TO_POSITION before setting a target causes an error.",
        "У DcMotor есть режимы работы. STOP_AND_RESET_ENCODER останавливает мотор и обнуляет счёт. RUN_USING_ENCODER превращает setPower в запрос скорости, который хаб удерживает своим регулятором, поэтому стороны едут ровнее. RUN_TO_POSITION ведёт мотор к цели и удерживает его там; порядок важен: сначала setTargetPosition, потом setMode(RUN_TO_POSITION), потом setPower. Переключение в RUN_TO_POSITION до задания цели вызывает ошибку.",
        "DcMotor-дың жұмыс режимдері бар. STOP_AND_RESET_ENCODER қозғалтқышты тоқтатып, санауды нөлдейді. RUN_USING_ENCODER setPower-ді хаб өз реттегішімен ұстайтын жылдамдық сұранысына айналдырады, сондықтан екі жағы теңірек жүреді. RUN_TO_POSITION қозғалтқышты мақсатқа апарып, сонда ұстайды; рет маңызды: алдымен setTargetPosition, сосын setMode(RUN_TO_POSITION), сосын setPower. Мақсатты бермей тұрып RUN_TO_POSITION-ға ауысу қате тудырады.",
      ),
      t(
        "While the motors move, loop on opModeIsActive() and isBusy() so the OpMode can still be stopped. The FTC samples stop when either side finishes, which avoids waiting forever if one wheel cannot quite reach its target. Use the calculator on this page to check your numbers before you test on the floor.",
        "Пока моторы едут, крутите цикл по opModeIsActive() и isBusy(), чтобы OpMode всё ещё можно было остановить. Примеры FTC выходят из цикла, когда закончит любая из сторон: так программа не зависнет навсегда, если одно колесо не может точно дойти до цели. Проверьте числа калькулятором на этой странице до испытания на полу.",
        "Қозғалтқыштар жүріп тұрғанда OpMode-ты әлі де тоқтатуға болатындай opModeIsActive() және isBusy() бойынша цикл жүргізіңіз. FTC мысалдары кез келген жағы аяқтағанда циклден шығады: бір дөңгелек мақсатқа дәл жете алмаса, бағдарлама мәңгі қатып қалмайды. Еденде сынамас бұрын сандарды осы беттегі калькулятормен тексеріңіз.",
      ),
    ],
    code: {
      lang: "java",
      status: "reviewed",
      sdk: "FTC SDK 12.0",
      source: `package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorSimple;

@Autonomous(name = "Drive 60 cm", group = "Academy")
public class EncoderDrive extends LinearOpMode {
    // Example only: goBILDA 19.2:1 Yellow Jacket (537.7 ticks/rev) with a 96 mm wheel.
    // Use YOUR motor's spec sheet and YOUR measured wheel diameter.
    static final double TICKS_PER_REV = 537.7;
    static final double WHEEL_DIAMETER_CM = 9.6;
    static final double TICKS_PER_CM = TICKS_PER_REV / (Math.PI * WHEEL_DIAMETER_CM);

    @Override
    public void runOpMode() {
        DcMotor left = hardwareMap.get(DcMotor.class, "left_drive");
        DcMotor right = hardwareMap.get(DcMotor.class, "right_drive");
        left.setDirection(DcMotorSimple.Direction.REVERSE);
        DcMotor[] motors = {left, right};
        for (DcMotor m : motors) {
            m.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
            m.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        }
        waitForStart();

        int target = (int) Math.round(60 * TICKS_PER_CM);
        for (DcMotor m : motors) {
            m.setTargetPosition(target);                // 1. target
            m.setMode(DcMotor.RunMode.RUN_TO_POSITION); // 2. mode
            m.setPower(0.4);                            // 3. power
        }
        while (opModeIsActive() && left.isBusy() && right.isBusy()) {
            telemetry.addData("Target", target);
            telemetry.addData("Left / Right", "%d / %d", left.getCurrentPosition(), right.getCurrentPosition());
            telemetry.update();
        }
        for (DcMotor m : motors) m.setPower(0);
    }
}`,
    },
    tool: "encoder-distance",
    mistakes: [
      t(
        "Copying a TPR value from another team or website without checking which motor and gearbox it belongs to.",
        "Брать значение TPR у другой команды или с сайта, не проверив, к какому мотору и редуктору оно относится.",
        "TPR мәнін басқа командадан не сайттан оның қай қозғалтқыш пен редукторға тиесілі екенін тексермей алу.",
      ),
      t(
        "Calling setMode(RUN_TO_POSITION) before setTargetPosition, which throws an error at runtime.",
        "Вызывать setMode(RUN_TO_POSITION) до setTargetPosition: это вызывает ошибку во время работы.",
        "setTargetPosition-ға дейін setMode(RUN_TO_POSITION) шақыру: бұл жұмыс кезінде қате береді.",
      ),
      t(
        "Plugging the encoder cable into a different port number than the motor, so the code reads the wrong encoder.",
        "Подключить кабель энкодера в порт с другим номером, чем у мотора, и код читает чужой энкодер.",
        "Энкодер кабелін қозғалтқыштан басқа нөмірлі портқа қосу, сонда код басқа энкодерді оқиды.",
      ),
    ],
    exercise: t(
      "Find the TPR for your drive motors on the manufacturer's page and measure your wheel diameter. Put both into EncoderDrive, mark a start line, run it, and measure how far the robot really went. Adjust the measured diameter (not the TPR) until three runs land within 1 cm of 60 cm.",
      "Найдите TPR своих ходовых моторов на сайте производителя и измерьте диаметр колеса. Подставьте оба значения в EncoderDrive, отметьте линию старта, запустите и измерьте, сколько робот реально проехал. Подправьте измеренный диаметр (а не TPR), пока три заезда подряд не окажутся в пределах 1 см от 60 см.",
      "Жүріс қозғалтқыштарыңыздың TPR мәнін өндіруші сайтынан тауып, дөңгелек диаметрін өлшеңіз. Екеуін де EncoderDrive-қа қойып, бастау сызығын белгілеп, іске қосыңыз да, роботтың шын мәнінде қанша жүргенін өлшеңіз. Қатарынан үш жүріс 60 см-ден 1 см ауытқу шегінде болғанша өлшенген диаметрді (TPR-ды емес) түзетіңіз.",
    ),
    expected: t(
      "The robot drives about 60 cm and stops with brakes on. Telemetry shows both encoder counts rising toward the target; after tuning, repeated runs agree within about 1 cm on the same surface.",
      "Робот проезжает около 60 см и останавливается с торможением. Телеметрия показывает, как оба счётчика растут к цели; после подстройки повторные заезды совпадают примерно в пределах 1 см на одной поверхности.",
      "Робот шамамен 60 см жүріп, тежеумен тоқтайды. Телеметрия екі санауыштың да мақсатқа қарай өскенін көрсетеді; түзетуден кейін бір беттегі қайталама жүрістер шамамен 1 см шегінде сәйкес келеді.",
    ),
    questions: [
      {
        id: "l3-encoders-q1",
        prompt: t(
          "A motor has 537.7 ticks per output revolution and drives a 9.6 cm wheel directly. About how many ticks are 30 cm?",
          "У мотора 537.7 тиков на оборот выходного вала, он напрямую крутит колесо 9.6 см. Сколько примерно тиков в 30 см?",
          "Қозғалтқыштың шығыс білігінің бір айналымында 537.7 тик бар, ол 9.6 см дөңгелекті тікелей айналдырады. 30 см шамамен қанша тик?",
        ),
        options: [
          {
            text: t("About 535", "Около 535", "Шамамен 535"),
            ok: true,
            why: t(
              "Right: circumference is about 30.2 cm, so 30 cm is just under one revolution: 30 / 30.16 x 537.7, about 535.",
              "Верно: окружность около 30.2 см, значит 30 см — чуть меньше одного оборота: 30 / 30.16 x 537.7, около 535.",
              "Дұрыс: шеңбер ұзындығы шамамен 30.2 см, демек 30 см бір айналымнан сәл аз: 30 / 30.16 x 537.7, шамамен 535.",
            ),
          },
          {
            text: t("About 1680", "Около 1680", "Шамамен 1680"),
            why: t(
              "That uses the diameter (9.6) instead of the circumference (pi x 9.6), which overshoots by about three times.",
              "Здесь взят диаметр (9.6) вместо окружности (pi x 9.6), и результат завышен примерно втрое.",
              "Мұнда шеңбер ұзындығының (pi x 9.6) орнына диаметр (9.6) алынған, нәтиже шамамен үш есе асып кетеді.",
            ),
          },
          {
            text: t("About 16000", "Около 16000", "Шамамен 16000"),
            why: t(
              "That multiplies distance by TPR instead of dividing by the circumference first.",
              "Здесь расстояние умножено на TPR без деления на длину окружности.",
              "Мұнда қашықтық шеңбер ұзындығына бөлінбей, TPR-ға көбейтілген.",
            ),
          },
        ],
      },
      {
        id: "l3-encoders-q2",
        prompt: t(
          "What is the correct order to start a RUN_TO_POSITION move?",
          "Каков правильный порядок для движения в RUN_TO_POSITION?",
          "RUN_TO_POSITION қозғалысын бастаудың дұрыс реті қандай?",
        ),
        options: [
          {
            text: t(
              "setMode(RUN_TO_POSITION), setTargetPosition, setPower",
              "setMode(RUN_TO_POSITION), setTargetPosition, setPower",
              "setMode(RUN_TO_POSITION), setTargetPosition, setPower",
            ),
            why: t(
              "The SDK refuses to enter RUN_TO_POSITION without a target, so this order throws an error.",
              "SDK не переходит в RUN_TO_POSITION без цели, поэтому такой порядок вызывает ошибку.",
              "SDK мақсатсыз RUN_TO_POSITION-ға өтпейді, сондықтан бұл рет қате береді.",
            ),
          },
          {
            text: t(
              "setTargetPosition, setMode(RUN_TO_POSITION), setPower",
              "setTargetPosition, setMode(RUN_TO_POSITION), setPower",
              "setTargetPosition, setMode(RUN_TO_POSITION), setPower",
            ),
            ok: true,
            why: t(
              "Right: target first, then the mode, then a positive power to let it move.",
              "Верно: сначала цель, затем режим, затем положительная мощность, чтобы мотор поехал.",
              "Дұрыс: алдымен мақсат, сосын режим, сосын қозғалуы үшін оң қуат.",
            ),
          },
          {
            text: t(
              "setPower, setTargetPosition, setMode(RUN_TO_POSITION)",
              "setPower, setTargetPosition, setMode(RUN_TO_POSITION)",
              "setPower, setTargetPosition, setMode(RUN_TO_POSITION)",
            ),
            why: t(
              "Setting power first starts the motor in the old mode, so it moves before it knows where to stop.",
              "Если сначала задать мощность, мотор поедет в старом режиме, ещё не зная, где остановиться.",
              "Алдымен қуат берсеңіз, қозғалтқыш қай жерде тоқтайтынын білмей, ескі режимде жүріп кетеді.",
            ),
          },
        ],
      },
      {
        id: "l3-encoders-q3",
        prompt: t(
          "Your robot always drives 3 cm short of the target. What is the best first fix?",
          "Робот всегда недоезжает до цели 3 см. Что лучше всего исправить сначала?",
          "Робот мақсатқа әрдайым 3 см жетпейді. Алдымен нені түзеткен дұрыс?",
        ),
        options: [
          {
            text: t(
              "Measure the real wheel diameter and correct it in the code.",
              "Измерить реальный диаметр колеса и исправить его в коде.",
              "Дөңгелектің нақты диаметрін өлшеп, кодта түзету.",
            ),
            ok: true,
            why: t(
              "Right: a consistent percentage error usually comes from the wheel size used in the conversion.",
              "Верно: постоянная ошибка в процентах обычно идёт от размера колеса в формуле.",
              "Дұрыс: тұрақты пайыздық қате әдетте формуладағы дөңгелек өлшемінен болады.",
            ),
          },
          {
            text: t("Add 3 cm to every distance.", "Прибавлять 3 см к каждому расстоянию.", "Әр қашықтыққа 3 см қосу."),
            why: t(
              "That hides the cause. If the error scales with distance, a fixed +3 cm will be wrong for longer moves.",
              "Это прячет причину. Если ошибка растёт с расстоянием, фиксированные +3 см будут неверны на длинных отрезках.",
              "Бұл себепті жасырады. Қате қашықтықпен бірге өссе, тұрақты +3 см ұзын жүрістерде қате болады.",
            ),
          },
          {
            text: t(
              "Change TPR to a round number like 500.",
              "Поменять TPR на круглое число, например 500.",
              "TPR-ды 500 сияқты дөңгелек санға ауыстыру.",
            ),
            why: t(
              "TPR is a property of the motor, not a tuning knob. Changing it makes the code lie about the hardware.",
              "TPR — свойство мотора, а не ручка настройки. Если его менять, код будет врать о железе.",
              "TPR — қозғалтқыштың қасиеті, баптау тетігі емес. Оны өзгертсеңіз, код жабдық туралы жалған мәлімет береді.",
            ),
          },
        ],
      },
    ],
    docs: [
      FTC_DOCS,
      REV_DOCS,
      { label: "goBILDA motor specifications", href: "https://www.gobilda.com/" },
    ],
    related: { lab: ["motors", "digital-in"], guides: ["encoder-led-dimmer", "dc-motor-speed-controller"] },
  },

  // 5 ────────────────────────────────────────────────────────────────────────────
  {
    id: "l3-imu",
    level: 3,
    title: t("The IMU and robot heading", "IMU и курс робота", "IMU және робот бағыты"),
    summary: t(
      "Initialise the Control Hub's IMU for how it is mounted, read yaw, handle angle wrap-around and turn to a heading.",
      "Инициализировать IMU в Control Hub с учётом его крепления, читать yaw, учитывать переход угла через 180 и поворачивать на заданный курс.",
      "Control Hub IMU-ын бекітілуін ескеріп инициализациялау, yaw оқу, бұрыштың 180 арқылы өтуін ескеру және берілген бағытқа бұрылу.",
    ),
    minutes: 50,
    objectives: [
      t(
        "Describe the hub's mounting with RevHubOrientationOnRobot (logo and USB directions).",
        "Описать крепление хаба через RevHubOrientationOnRobot (направления логотипа и USB).",
        "Хабтың бекітілуін RevHubOrientationOnRobot арқылы сипаттау (логотип пен USB бағыттары).",
      ),
      t(
        "Read yaw in degrees with getRobotYawPitchRollAngles() and reset it with resetYaw().",
        "Читать yaw в градусах через getRobotYawPitchRollAngles() и обнулять его через resetYaw().",
        "getRobotYawPitchRollAngles() арқылы yaw-ды градуспен оқу және resetYaw() арқылы нөлдеу.",
      ),
      t(
        "Wrap an angle error into -180..180 so the robot turns the short way.",
        "Приводить ошибку угла к -180..180, чтобы робот поворачивал коротким путём.",
        "Робот қысқа жолмен бұрылуы үшін бұрыш қатесін -180..180 аралығына келтіру.",
      ),
    ],
    body: [
      t(
        "An IMU (inertial measurement unit) combines a gyroscope and an accelerometer. The Control Hub has one built in, normally configured with the name imu. For driving, the useful value is yaw: the robot's heading as it turns on the floor. In the FTC SDK, yaw is positive when the robot turns counter-clockwise seen from above.",
        "IMU (инерциальный измерительный блок) объединяет гироскоп и акселерометр. В Control Hub он встроен и обычно называется в конфигурации imu. Для езды полезнее всего yaw — курс робота при повороте на полу. В FTC SDK yaw положителен, когда робот поворачивает против часовой стрелки, если смотреть сверху.",
        "IMU (инерциялық өлшеу блогы) гироскоп пен акселерометрді біріктіреді. Ол Control Hub-қа кірістірілген, конфигурацияда әдетте imu деп аталады. Жүру үшін ең пайдалысы — yaw: робот еденде бұрылғандағы бағыты. FTC SDK-да робот үстінен қарағанда сағат тіліне қарсы бұрылғанда yaw оң болады.",
      ),
      t(
        "The SDK has to know how the hub is mounted, or yaw will be measured around the wrong axis. RevHubOrientationOnRobot takes two directions: which way the REV logo on the hub faces, and which way its USB ports face, relative to the robot (UP, DOWN, FORWARD, BACKWARD, LEFT, RIGHT). Look at your robot, pick the two directions, and pass them to imu.initialize(new IMU.Parameters(orientation)). Then tilt the robot by hand and check that pitch and roll change while yaw stays still.",
        "SDK должен знать, как закреплён хаб, иначе yaw будет измеряться не вокруг той оси. RevHubOrientationOnRobot принимает два направления относительно робота: куда смотрит логотип REV на хабе и куда смотрят его USB-порты (UP, DOWN, FORWARD, BACKWARD, LEFT, RIGHT). Посмотрите на робота, выберите оба направления и передайте их в imu.initialize(new IMU.Parameters(orientation)). Затем наклоните робота рукой и проверьте, что меняются pitch и roll, а yaw стоит на месте.",
        "SDK хабтың қалай бекітілгенін білуі керек, әйтпесе yaw басқа ось бойынша өлшенеді. RevHubOrientationOnRobot роботқа қатысты екі бағытты қабылдайды: хабтағы REV логотипі қайда қарайды және оның USB порттары қайда қарайды (UP, DOWN, FORWARD, BACKWARD, LEFT, RIGHT). Роботқа қарап, екі бағытты таңдаңыз да, оларды imu.initialize(new IMU.Parameters(orientation)) ішіне беріңіз. Содан кейін роботты қолмен еңкейтіп, pitch пен roll өзгергенін, ал yaw орнында тұрғанын тексеріңіз.",
      ),
      t(
        "Yaw runs from -180 to +180 degrees. Crossing 180 makes it jump to -180, which breaks naive maths: if the robot is at 170 and the target is -170, target minus heading is -340, and the robot would turn almost a full circle the wrong way. Wrap the error by adding or subtracting 360 until it is between -180 and 180; then -340 becomes +20, the short way.",
        "Yaw меняется от -180 до +180 градусов. При переходе через 180 он прыгает на -180, и наивная математика ломается: если робот на 170, а цель -170, то цель минус курс = -340, и робот повернёт почти на полный круг не в ту сторону. Приведите ошибку, прибавляя или вычитая 360, пока она не окажется между -180 и 180; тогда -340 станет +20 — коротким путём.",
        "Yaw -180-ден +180 градусқа дейін өзгереді. 180-нен өткенде ол -180-ге секіреді де, қарапайым есеп бұзылады: робот 170-те, мақсат -170 болса, мақсат минус бағыт = -340, робот теріс жаққа толық шеңберге жуық бұрылады. Қате -180 мен 180 аралығына түскенше оған 360 қосыңыз не азайтыңыз; сонда -340 қысқа жол +20-ға айналады.",
      ),
      t(
        "To turn to a heading, repeat: read yaw, compute the wrapped error, turn the left and right sides in opposite directions, stop when the error is small. A fixed slow turn speed works but tends to overshoot or stop early; the PID lesson shows how to make the power shrink as the robot gets closer. Reset yaw at the start of the OpMode so 0 means the direction the robot faced when it started.",
        "Чтобы повернуть на курс, повторяйте: прочитать yaw, вычислить приведённую ошибку, крутить левую и правую стороны в разные стороны, остановиться, когда ошибка мала. Постоянная малая скорость поворота работает, но часто перелетает или останавливается раньше; в уроке о PID показано, как уменьшать мощность по мере приближения. Обнуляйте yaw в начале OpMode, чтобы 0 означал направление робота на старте.",
        "Бағытқа бұрылу үшін қайталаңыз: yaw оқу, келтірілген қатені есептеу, сол және оң жақтарды қарама-қарсы айналдыру, қате аз болғанда тоқтау. Тұрақты баяу бұрылу жұмыс істейді, бірақ жиі асып кетеді не ертерек тоқтайды; PID сабағында жақындаған сайын қуатты азайту көрсетілген. Yaw-ды OpMode басында нөлдеңіз, сонда 0 роботтың бастағы бағытын білдіреді.",
      ),
    ],
    code: {
      lang: "java",
      status: "reviewed",
      sdk: "FTC SDK 12.0",
      source: `package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.rev.RevHubOrientationOnRobot;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorSimple;
import com.qualcomm.robotcore.hardware.IMU;
import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;
import org.firstinspires.ftc.robotcore.external.navigation.YawPitchRollAngles;

@Autonomous(name = "Turn to 90", group = "Academy")
public class TurnTo90 extends LinearOpMode {
    @Override
    public void runOpMode() {
        DcMotor left = hardwareMap.get(DcMotor.class, "left_drive");
        DcMotor right = hardwareMap.get(DcMotor.class, "right_drive");
        left.setDirection(DcMotorSimple.Direction.REVERSE);
        IMU imu = hardwareMap.get(IMU.class, "imu");
        // Match how YOUR hub is mounted: where the REV logo and the USB ports face
        imu.initialize(new IMU.Parameters(new RevHubOrientationOnRobot(
                RevHubOrientationOnRobot.LogoFacingDirection.UP,
                RevHubOrientationOnRobot.UsbFacingDirection.FORWARD)));
        waitForStart();
        imu.resetYaw();
        double target = 90; // counter-clockwise is positive
        while (opModeIsActive()) {
            YawPitchRollAngles angles = imu.getRobotYawPitchRollAngles();
            double error = wrap(target - angles.getYaw(AngleUnit.DEGREES));
            if (Math.abs(error) < 2) break;
            double turn = Math.signum(error) * 0.25; // slow fixed-speed turn
            left.setPower(-turn);
            right.setPower(turn);
            telemetry.addData("Yaw / error", "%.1f / %.1f", angles.getYaw(AngleUnit.DEGREES), error);
            telemetry.update();
        }
        left.setPower(0); right.setPower(0);
    }

    static double wrap(double deg) {
        while (deg > 180) deg -= 360;
        while (deg <= -180) deg += 360;
        return deg;
    }
}`,
    },
    mistakes: [
      t(
        "Leaving the default orientation when the hub is mounted on its side, so yaw barely changes when the robot turns.",
        "Оставить ориентацию по умолчанию, когда хаб закреплён боком, и yaw почти не меняется при повороте.",
        "Хаб бүйірінен бекітілгенде әдепкі бағдарды қалдыру, сонда робот бұрылғанда yaw әрең өзгереді.",
      ),
      t(
        "Subtracting angles without wrapping, so the robot spins the long way around near 180 degrees.",
        "Вычитать углы без приведения, и около 180 градусов робот крутится длинным путём.",
        "Бұрыштарды келтірусіз азайту, сонда 180 градус маңында робот ұзын жолмен айналады.",
      ),
      t(
        "Assuming clockwise is positive. In the FTC SDK counter-clockwise yaw is positive, so the turn signs end up reversed.",
        "Считать, что по часовой — плюс. В FTC SDK положителен поворот против часовой, и знаки поворота оказываются перепутаны.",
        "Сағат тілімен бұрылу оң деп есептеу. FTC SDK-да сағат тіліне қарсы yaw оң, сондықтан бұрылыс таңбалары ауысып кетеді.",
      ),
    ],
    exercise: t(
      "Set the orientation for your hub's real mounting. Show yaw, pitch and roll on telemetry, rotate the robot by hand to check the signs, then run TurnTo90 and change the target to -90 and 180.",
      "Укажите ориентацию для реального крепления хаба. Выведите yaw, pitch и roll в телеметрию, поверните робота рукой и проверьте знаки, затем запустите TurnTo90 и поменяйте цель на -90 и 180.",
      "Хабтың нақты бекітілуіне сай бағдарды көрсетіңіз. Yaw, pitch және roll мәндерін телеметрияға шығарып, роботты қолмен бұрап, таңбаларын тексеріңіз, содан кейін TurnTo90-ды іске қосып, мақсатты -90 және 180-ге өзгертіңіз.",
    ),
    expected: t(
      "Turning the robot left by hand increases yaw; tilting it changes only pitch or roll. TurnTo90 ends within a few degrees of each target and always turns the shorter way.",
      "При повороте робота рукой влево yaw растёт; при наклоне меняются только pitch или roll. TurnTo90 останавливается в пределах нескольких градусов от каждой цели и всегда поворачивает коротким путём.",
      "Роботты қолмен солға бұрағанда yaw өседі; еңкейткенде тек pitch не roll өзгереді. TurnTo90 әр мақсаттан бірнеше градус шегінде тоқтап, әрдайым қысқа жолмен бұрылады.",
    ),
    questions: [
      {
        id: "l3-imu-q1",
        prompt: t(
          "The robot is at yaw 170 and the target is -170. What wrapped error should the code use?",
          "Робот на yaw 170, цель -170. Какую приведённую ошибку должен использовать код?",
          "Робот yaw 170-те, мақсат -170. Код қандай келтірілген қатені қолдануы керек?",
        ),
        options: [
          {
            text: t("-340", "-340", "-340"),
            why: t(
              "That is the raw difference. The robot would turn almost a full circle clockwise.",
              "Это сырая разность. Робот повернёт почти на полный круг по часовой стрелке.",
              "Бұл өңделмеген айырма. Робот сағат тілімен толық шеңберге жуық бұрылады.",
            ),
          },
          {
            text: t("+20", "+20", "+20"),
            ok: true,
            why: t(
              "Right: adding 360 to -340 gives 20, a short counter-clockwise turn across 180.",
              "Верно: -340 + 360 = 20, короткий поворот против часовой через 180.",
              "Дұрыс: -340 + 360 = 20, 180 арқылы сағат тіліне қарсы қысқа бұрылыс.",
            ),
          },
          {
            text: t("0, because both are 170 degrees from zero", "0, ведь оба на 170 градусов от нуля", "0, өйткені екеуі де нөлден 170 градус"),
            why: t(
              "The sizes match but the directions differ: 170 and -170 are 20 degrees apart, not the same heading.",
              "Модули совпадают, но направления разные: между 170 и -170 20 градусов, это не один курс.",
              "Шамалары бірдей, бірақ бағыттары әртүрлі: 170 мен -170 арасы 20 градус, бір бағыт емес.",
            ),
          },
        ],
      },
      {
        id: "l3-imu-q2",
        prompt: t(
          "Why does RevHubOrientationOnRobot need the logo and USB directions?",
          "Зачем RevHubOrientationOnRobot нужны направления логотипа и USB?",
          "RevHubOrientationOnRobot-қа логотип пен USB бағыттары не үшін керек?",
        ),
        options: [
          {
            text: t(
              "So the SDK can turn the hub's own axes into the robot's yaw, pitch and roll.",
              "Чтобы SDK мог пересчитать собственные оси хаба в yaw, pitch и roll робота.",
              "SDK хабтың өз осьтерін роботтың yaw, pitch және roll мәндеріне айналдыруы үшін.",
            ),
            ok: true,
            why: t(
              "Right: two faces fully describe how the hub sits, so the SDK knows which axis is vertical for the robot.",
              "Верно: две грани полностью описывают положение хаба, и SDK знает, какая ось вертикальна для робота.",
              "Дұрыс: екі бет хабтың орналасуын толық сипаттайды, SDK робот үшін қай ось тік екенін біледі.",
            ),
          },
          {
            text: t(
              "To check that the hub's cables are plugged in.",
              "Чтобы проверить, подключены ли кабели хаба.",
              "Хаб кабельдерінің қосылғанын тексеру үшін.",
            ),
            why: t(
              "The orientation is a description you give in code; it does not test any connection.",
              "Ориентация — это описание, которое вы задаёте в коде; она не проверяет подключения.",
              "Бағдар — кодта беретін сипаттама; ол ешбір қосылымды тексермейді.",
            ),
          },
          {
            text: t(
              "It calibrates the gyroscope's drift.",
              "Она калибрует дрейф гироскопа.",
              "Ол гироскоптың дрейфін калибрлейді.",
            ),
            why: t(
              "Drift is a separate effect. A correct orientation fixes the axes, not slow drift over time.",
              "Дрейф — отдельный эффект. Правильная ориентация исправляет оси, а не медленный уход со временем.",
              "Дрейф — бөлек құбылыс. Дұрыс бағдар осьтерді түзейді, уақыт өте баяу ауытқуды емес.",
            ),
          },
        ],
      },
      {
        id: "l3-imu-q3",
        prompt: t(
          "In the FTC SDK, which way does yaw increase?",
          "В какую сторону растёт yaw в FTC SDK?",
          "FTC SDK-да yaw қай бағытта өседі?",
        ),
        options: [
          {
            text: t("Clockwise seen from above", "По часовой стрелке, если смотреть сверху", "Үстінен қарағанда сағат тілімен"),
            why: t(
              "That is the compass convention, but the SDK follows the maths convention.",
              "Это соглашение компаса, а SDK использует математическое соглашение.",
              "Бұл компас келісімі, ал SDK математикалық келісімді қолданады.",
            ),
          },
          {
            text: t("When the robot tilts forward", "Когда робот наклоняется вперёд", "Робот алға еңкейгенде"),
            why: t(
              "Tilting forward or back is pitch, not yaw.",
              "Наклон вперёд-назад — это pitch, а не yaw.",
              "Алға-артқа еңкею — pitch, yaw емес.",
            ),
          },
          {
            text: t("Counter-clockwise seen from above", "Против часовой стрелки, если смотреть сверху", "Үстінен қарағанда сағат тіліне қарсы"),
            ok: true,
            why: t(
              "Right: a left turn raises yaw, so in TurnTo90 a positive error drives the right side forward.",
              "Верно: поворот влево увеличивает yaw, поэтому в TurnTo90 положительная ошибка крутит правую сторону вперёд.",
              "Дұрыс: солға бұрылу yaw-ды арттырады, сондықтан TurnTo90-да оң қате оң жақты алға айналдырады.",
            ),
          },
        ],
      },
    ],
    docs: [FTC_DOCS, FTC_SDK, REV_DOCS],
    related: { lab: ["i2c"], guides: ["tilt-alarm-mpu6050", "self-balancing-robot"] },
  },

  // 6 ────────────────────────────────────────────────────────────────────────────
  {
    id: "l3-autonomous",
    level: 3,
    season: "2026-2027",
    title: t("Autonomous OpModes", "Autonomous OpMode", "Autonomous OpMode"),
    summary: t(
      "Structure a pre-programmed routine: wait for start, run steps in order, use ElapsedTime, stop safely, and prefer sensors over timing.",
      "Строить заранее запрограммированную программу: ждать старта, выполнять шаги по порядку, использовать ElapsedTime, безопасно останавливаться и предпочитать датчики таймингу.",
      "Алдын ала бағдарламаланған әрекетті құру: стартты күту, қадамдарды ретімен орындау, ElapsedTime қолдану, қауіпсіз тоқтау және уақыттан гөрі датчиктерді таңдау.",
    ),
    minutes: 60,
    objectives: [
      t(
        "Write an @Autonomous OpMode as a sequence of small helper methods.",
        "Писать @Autonomous OpMode как последовательность небольших вспомогательных методов.",
        "@Autonomous OpMode-ты шағын көмекші әдістер тізбегі ретінде жазу.",
      ),
      t(
        "Time a step with ElapsedTime while still checking opModeIsActive().",
        "Отмерять шаг через ElapsedTime, продолжая проверять opModeIsActive().",
        "opModeIsActive() тексеруін жалғастыра отырып, қадамды ElapsedTime арқылы өлшеу.",
      ),
      t(
        "Explain why encoder and IMU moves repeat better than timed moves.",
        "Объяснить, почему движения по энкодерам и IMU повторяются лучше, чем по времени.",
        "Энкодер мен IMU бойынша қозғалыстар уақыт бойынша қозғалыстардан неге жақсы қайталанатынын түсіндіру.",
      ),
    ],
    body: [
      t(
        "In the autonomous period the robot runs with no driver input. The length of the period, what scores and any rules about starting positions are set in the current season's Competition Manual, so read it rather than relying on last year's numbers. In code, an autonomous routine is a LinearOpMode marked @Autonomous: set up hardware and show a Ready message during init, call waitForStart(), then run your steps in order.",
        "В автономный период робот работает без участия пилотов. Длительность периода, что приносит очки и правила стартовых позиций задаются Competition Manual текущего сезона, поэтому читайте его, а не полагайтесь на прошлогодние числа. В коде автономная программа — это LinearOpMode с аннотацией @Autonomous: во время init настройте оборудование и покажите сообщение Ready, вызовите waitForStart(), затем выполняйте шаги по порядку.",
        "Автономды кезеңде робот жүргізушілердің қатысуынсыз жұмыс істейді. Кезеңнің ұзақтығы, не ұпай әкелетіні және бастапқы орын ережелері ағымдағы маусымның Competition Manual-ында белгіленеді, сондықтан өткен жылдың сандарына сенбей, соны оқыңыз. Кодта автономды бағдарлама — @Autonomous белгісі бар LinearOpMode: init кезінде жабдықты баптап, Ready хабарын көрсетіңіз, waitForStart() шақырыңыз, содан кейін қадамдарды ретімен орындаңыз.",
      ),
      t(
        "Keep each step in its own method, such as drive(power, seconds) or turnTo(heading), so the main routine reads like a plan. Every waiting loop inside a step must check opModeIsActive(); otherwise pressing STOP, or the end of the period, cannot interrupt it and the robot keeps moving. End each step by setting power to 0, and end the routine with all motors stopped.",
        "Выносите каждый шаг в отдельный метод, например drive(power, seconds) или turnTo(heading), чтобы основная программа читалась как план. Каждый цикл ожидания внутри шага должен проверять opModeIsActive(); иначе нажатие STOP или конец периода не прервут его, и робот продолжит ехать. Завершайте каждый шаг установкой мощности 0, а всю программу — остановкой всех моторов.",
        "Әр қадамды drive(power, seconds) немесе turnTo(heading) сияқты жеке әдіске шығарыңыз, сонда негізгі бағдарлама жоспар сияқты оқылады. Қадам ішіндегі әр күту циклі opModeIsActive() тексеруі керек; әйтпесе STOP басу немесе кезеңнің аяқталуы оны тоқтата алмайды да, робот жүре береді. Әр қадамды қуатты 0-ге қоюмен, ал бүкіл бағдарламаны барлық қозғалтқыштарды тоқтатумен аяқтаңыз.",
      ),
      t(
        "ElapsedTime is a stopwatch: reset() starts it from zero and seconds() reads it. A timed move (power on, wait 1.5 s, power off) is the quickest thing to write and fine for a first test. Its distance changes with battery charge, wheel grip and robot weight, so a routine tuned on a full battery can fall short on a tired one.",
        "ElapsedTime — это секундомер: reset() запускает его с нуля, seconds() читает время. Движение по времени (включить мощность, ждать 1.5 с, выключить) пишется быстрее всего и годится для первого теста. Но его расстояние меняется с зарядом аккумулятора, сцеплением колёс и весом робота, поэтому программа, настроенная на полном аккумуляторе, на подсевшем может недоехать.",
        "ElapsedTime — секундомер: reset() оны нөлден бастайды, seconds() уақытты оқиды. Уақыт бойынша қозғалыс (қуатты қосу, 1.5 с күту, өшіру) ең тез жазылады және алғашқы сынаққа жарайды. Бірақ оның қашықтығы аккумулятор зарядына, дөңгелектердің ілінісуіне және робот салмағына қарай өзгереді, сондықтан толық аккумуляторда бапталған бағдарлама отырған аккумуляторда жетпей қалуы мүмкін.",
      ),
      t(
        "Encoder moves measure how far the wheels actually turned, and IMU turns measure the real heading, so they repeat far better. We suggest a progression: get a timed routine working to learn the structure, replace each drive with an encoder move from the encoders lesson, then replace each turn with an IMU turn. Keep ElapsedTime as a safety timeout on every step, so a stuck robot gives up instead of pushing forever.",
        "Движения по энкодерам измеряют, насколько реально повернулись колёса, а повороты по IMU — реальный курс, поэтому они повторяются гораздо лучше. Мы предлагаем такой путь: сначала добиться работы программы по времени, чтобы понять структуру, затем заменить каждый проезд движением по энкодерам из урока об энкодерах, а каждый поворот — поворотом по IMU. Оставьте ElapsedTime как защитный тайм-аут на каждом шаге, чтобы застрявший робот сдавался, а не толкал бесконечно.",
        "Энкодер бойынша қозғалыстар дөңгелектердің шын мәнінде қанша айналғанын, ал IMU бойынша бұрылыстар нақты бағытты өлшейді, сондықтан олар әлдеқайда жақсы қайталанады. Біз мына жолды ұсынамыз: алдымен құрылымды түсіну үшін уақыт бойынша бағдарламаны жұмыс істету, содан кейін әр жүрісті энкодерлер сабағындағы қозғалысқа, әр бұрылысты IMU бұрылысына ауыстыру. Тұрып қалған робот шексіз итермей, бас тартуы үшін әр қадамда ElapsedTime-ды қорғаныш тайм-ауты ретінде қалдырыңыз.",
      ),
    ],
    code: {
      lang: "java",
      status: "reviewed",
      sdk: "FTC SDK 12.0",
      source: `package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorSimple;
import com.qualcomm.robotcore.util.ElapsedTime;

@Autonomous(name = "Simple Timed Auto", group = "Academy")
public class SimpleTimedAuto extends LinearOpMode {
    private DcMotor left, right;
    private final ElapsedTime timer = new ElapsedTime();

    @Override
    public void runOpMode() {
        left = hardwareMap.get(DcMotor.class, "left_drive");
        right = hardwareMap.get(DcMotor.class, "right_drive");
        left.setDirection(DcMotorSimple.Direction.REVERSE);
        left.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        right.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        telemetry.addData("Status", "Ready");
        telemetry.update();

        waitForStart();

        drive(0.4, 0.4, 1.5);  // forward
        drive(0.3, -0.3, 0.6); // turn right (roughly)
        drive(0.4, 0.4, 1.0);  // forward again
    }

    /** Timed step: easy to write, but distance changes with battery and grip. */
    private void drive(double leftPower, double rightPower, double seconds) {
        timer.reset();
        left.setPower(leftPower);
        right.setPower(rightPower);
        while (opModeIsActive() && timer.seconds() < seconds) {
            telemetry.addData("Step", "%.2f / %.2f s", timer.seconds(), seconds);
            telemetry.update();
        }
        left.setPower(0);
        right.setPower(0);
        sleep(200); // let the robot settle
    }
}`,
    },
    mistakes: [
      t(
        "A waiting loop without opModeIsActive(), so STOP does not stop the robot until the loop ends.",
        "Цикл ожидания без opModeIsActive(), и STOP не останавливает робота, пока цикл не закончится.",
        "opModeIsActive()-сіз күту циклі, сонда цикл аяқталмайынша STOP роботты тоқтатпайды.",
      ),
      t(
        "Tuning a timed routine on a freshly charged battery and being surprised when it falls short later in the day.",
        "Настроить программу по времени на свежезаряженном аккумуляторе и удивляться, что к вечеру робот недоезжает.",
        "Уақыт бойынша бағдарламаны жаңа зарядталған аккумуляторда баптап, кешке қарай робот жетпей қалғанына таңдану.",
      ),
      t(
        "Moving motors before waitForStart(). What a robot may do during init is limited by the Competition Manual; a safe habit is to keep init to setup and telemetry and check the current rules before moving anything.",
        "Двигать моторы до waitForStart(). Что роботу можно делать во время init, ограничивает Competition Manual; безопасная привычка — оставлять в init только настройку и телеметрию и сверяться с текущими правилами, прежде чем что-то двигать.",
        "waitForStart()-қа дейін қозғалтқыштарды қозғау. Init кезінде роботқа не істеуге болатынын Competition Manual шектейді; қауіпсіз әдет — init-те тек баптау мен телеметрияны қалдырып, бірдеңені қозғамас бұрын ағымдағы ережелерді тексеру.",
      ),
    ],
    exercise: t(
      "Run SimpleTimedAuto five times and mark where the robot stops each time. Then replace the two forward steps with the encoder move from the encoders lesson and the turn with the IMU turn from the IMU lesson, run five more times and compare the spread.",
      "Запустите SimpleTimedAuto пять раз и отмечайте, где робот останавливается. Затем замените два проезда вперёд движением по энкодерам из урока об энкодерах, а поворот — поворотом по IMU из урока об IMU, запустите ещё пять раз и сравните разброс.",
      "SimpleTimedAuto-ны бес рет іске қосып, роботтың әр жолы қай жерде тоқтағанын белгілеңіз. Содан кейін алға жүрген екі қадамды энкодерлер сабағындағы қозғалысқа, бұрылысты IMU сабағындағы бұрылысқа ауыстырыңыз да, тағы бес рет іске қосып, шашырауды салыстырыңыз.",
    ),
    expected: t(
      "The timed version ends in noticeably different places from run to run. The encoder and IMU version ends in a much tighter group. You can explain the difference using battery voltage and wheel slip.",
      "Версия по времени каждый раз останавливается в заметно разных местах. Версия с энкодерами и IMU даёт гораздо более кучную группу. Вы можете объяснить разницу напряжением аккумулятора и проскальзыванием колёс.",
      "Уақыт бойынша нұсқа әр жолы әртүрлі жерде тоқтайды. Энкодер мен IMU нұсқасы әлдеқайда тығыз топ береді. Айырмашылықты аккумулятор кернеуі мен дөңгелектің тайғанауымен түсіндіре аласыз.",
    ),
    questions: [
      {
        id: "l3-autonomous-q1",
        prompt: t(
          "Why should every waiting loop in an Autonomous check opModeIsActive()?",
          "Почему каждый цикл ожидания в Autonomous должен проверять opModeIsActive()?",
          "Autonomous-тағы әр күту циклі неге opModeIsActive() тексеруі керек?",
        ),
        options: [
          {
            text: t(
              "So STOP or the end of the period can end the loop and the robot stops.",
              "Чтобы STOP или конец периода могли завершить цикл, и робот остановился.",
              "STOP немесе кезеңнің аяқталуы циклді тоқтатып, робот тоқтауы үшін.",
            ),
            ok: true,
            why: t(
              "Right: a loop that ignores it keeps setting power after the OpMode should have ended.",
              "Верно: цикл без этой проверки продолжает подавать мощность, когда OpMode уже должен был закончиться.",
              "Дұрыс: бұл тексерусіз цикл OpMode аяқталуы тиіс кезде де қуат бере береді.",
            ),
          },
          {
            text: t(
              "It makes the loop run faster.",
              "Это ускоряет цикл.",
              "Бұл циклді жылдамдатады.",
            ),
            why: t(
              "It is a safety check, not a speed-up; it adds a tiny amount of work.",
              "Это проверка безопасности, а не ускорение; она даже добавляет немного работы.",
              "Бұл жылдамдату емес, қауіпсіздік тексерісі; ол тіпті аздап жұмыс қосады.",
            ),
          },
          {
            text: t(
              "It is needed to read the encoders.",
              "Без неё нельзя читать энкодеры.",
              "Онсыз энкодерлерді оқу мүмкін емес.",
            ),
            why: t(
              "Encoders can be read at any time; opModeIsActive() only tells you whether the OpMode is still running.",
              "Энкодеры можно читать когда угодно; opModeIsActive() лишь сообщает, работает ли ещё OpMode.",
              "Энкодерлерді кез келген уақытта оқуға болады; opModeIsActive() тек OpMode әлі жұмыс істеп тұрғанын хабарлайды.",
            ),
          },
        ],
      },
      {
        id: "l3-autonomous-q2",
        prompt: t(
          "A timed move goes 80 cm at the start of the day and 70 cm later. What is the most likely cause?",
          "Движение по времени утром проезжает 80 см, а позже 70 см. Какая причина наиболее вероятна?",
          "Уақыт бойынша қозғалыс таңертең 80 см, кейін 70 см жүреді. Ең ықтимал себеп қандай?",
        ),
        options: [
          {
            text: t("The code changed by itself.", "Код изменился сам.", "Код өздігінен өзгерді."),
            why: t(
              "The same code ran both times; what changed is the physical robot.",
              "Оба раза работал один и тот же код; изменился сам робот.",
              "Екі жолы да бір код жұмыс істеді; өзгерген — роботтың өзі.",
            ),
          },
          {
            text: t(
              "Lower battery voltage, so the same power gives less speed.",
              "Напряжение аккумулятора упало, и та же мощность даёт меньшую скорость.",
              "Аккумулятор кернеуі төмендеді, сондықтан бірдей қуат азырақ жылдамдық береді.",
            ),
            ok: true,
            why: t(
              "Right: setPower sets a fraction of the available voltage, so a tired battery means a slower robot for the same time.",
              "Верно: setPower задаёт долю доступного напряжения, поэтому на подсевшем аккумуляторе робот за то же время едет медленнее.",
              "Дұрыс: setPower қолжетімді кернеудің үлесін береді, сондықтан отырған аккумуляторда робот сол уақытта баяу жүреді.",
            ),
          },
          {
            text: t("ElapsedTime counts slower later in the day.", "ElapsedTime к вечеру считает медленнее.", "ElapsedTime кешке қарай баяу санайды."),
            why: t(
              "ElapsedTime uses the system clock; it does not drift by seconds over a day.",
              "ElapsedTime использует системные часы и не уходит на секунды за день.",
              "ElapsedTime жүйелік сағатты қолданады, бір күнде секундтап ауытқымайды.",
            ),
          },
        ],
      },
      {
        id: "l3-autonomous-q3",
        prompt: t(
          "Where should you look up how long the autonomous period lasts this season?",
          "Где узнать, сколько длится автономный период в этом сезоне?",
          "Осы маусымда автономды кезең қанша уақытқа созылатынын қайдан білуге болады?",
        ),
        options: [
          {
            text: t("In last season's robot code.", "В коде робота прошлого сезона.", "Өткен маусымдағы робот кодынан."),
            why: t(
              "Old code reflects old rules. Rules are published per season and can change.",
              "Старый код отражает старые правила. Правила публикуются на каждый сезон и могут меняться.",
              "Ескі код ескі ережелерді көрсетеді. Ережелер әр маусымға жарияланады және өзгеруі мүмкін.",
            ),
          },
          {
            text: t("In the FTC SDK documentation.", "В документации FTC SDK.", "FTC SDK құжаттамасынан."),
            why: t(
              "The SDK documents the software, not match rules. Match timing is in the Competition Manual.",
              "SDK описывает программы, а не правила матча. Время периодов — в Competition Manual.",
              "SDK бағдарламаны сипаттайды, матч ережелерін емес. Кезең уақыты Competition Manual-да.",
            ),
          },
          {
            text: t(
              "In the current season's official Competition Manual.",
              "В официальном Competition Manual текущего сезона.",
              "Ағымдағы маусымның ресми Competition Manual-ынан.",
            ),
            ok: true,
            why: t(
              "Right: match structure and timing are defined there, along with any updates published during the season.",
              "Верно: структура и время матча определены там, вместе с обновлениями, выходящими в течение сезона.",
              "Дұрыс: матч құрылымы мен уақыты сонда, маусым ішінде шығатын жаңартулармен бірге анықталған.",
            ),
          },
        ],
      },
    ],
    docs: [
      { label: "FTC Competition Manual (official)", href: "https://ftc-resources.firstinspires.org/ftc/game/manual", official: true },
      FTC_DOCS,
      FTC_SDK,
    ],
    related: { guides: ["obstacle-avoiding-robot", "line-follower"] },
  },

  // 7 ────────────────────────────────────────────────────────────────────────────
  {
    id: "l3-pid",
    level: 3,
    title: t("PID control", "PID-регулирование", "PID реттеу"),
    summary: t(
      "What P, I and D each do, how to tune them in order, why integral windup happens, and a hand-written PD heading controller.",
      "Что делают P, I и D, в каком порядке их настраивать, откуда берётся насыщение интеграла и PD-регулятор курса, написанный вручную.",
      "P, I және D әрқайсысы не істейді, оларды қандай ретпен баптау керек, интегралдың қанығуы неден болады және қолмен жазылған PD бағыт реттегіші.",
    ),
    minutes: 70,
    objectives: [
      t(
        "Explain the job of the P, I and D terms in plain words.",
        "Объяснить простыми словами роль слагаемых P, I и D.",
        "P, I және D қосылғыштарының рөлін қарапайым сөзбен түсіндіру.",
      ),
      t(
        "Tune a controller in a safe order: P first, then D, then I only if needed.",
        "Настраивать регулятор в безопасном порядке: сначала P, потом D, потом I, только если нужно.",
        "Реттегішті қауіпсіз ретпен баптау: алдымен P, сосын D, сосын қажет болса ғана I.",
      ),
      t(
        "Recognise and prevent integral windup.",
        "Распознавать и предотвращать насыщение интеграла (windup).",
        "Интегралдың қанығуын (windup) тани білу және алдын алу.",
      ),
      t(
        "Write a PD heading turn with the IMU and ElapsedTime.",
        "Написать PD-поворот по курсу с IMU и ElapsedTime.",
        "IMU және ElapsedTime көмегімен курс бойынша PD бұрылысын жазу.",
      ),
    ],
    body: [
      t(
        "A controller compares where you are with where you want to be. The difference is the error. A fixed-power turn, like the one in the IMU lesson, either crawls or overshoots, because it pushes just as hard when it is 1 degree away as when it is 90 away. PID computes the output from the error itself, so the push shrinks as the robot gets close.",
        "Регулятор сравнивает, где вы находитесь, с тем, где хотите быть. Разница — это ошибка. Поворот с постоянной мощностью, как в уроке об IMU, либо ползёт, либо перелетает, потому что толкает одинаково и за 1 градус до цели, и за 90. PID вычисляет управление из самой ошибки, поэтому усилие уменьшается по мере приближения робота.",
        "Реттегіш қазіргі орныңызды қалаған орныңызбен салыстырады. Айырма — қате. IMU сабағындағыдай тұрақты қуатпен бұрылу не баяу жылжиды, не асып кетеді, өйткені мақсатқа 1 градус қалғанда да, 90 градус қалғанда да бірдей итереді. PID басқару әсерін қатенің өзінен есептейді, сондықтан робот жақындаған сайын итеру күші азаяды.",
      ),
      t(
        "P (proportional) is error x kP: far away means a strong push, close means a gentle one. Too much kP oscillates around the target; too little stops short because friction beats the small output. D (derivative) is the rate of change of the error x kD: it acts like a brake that resists fast approach, reducing overshoot. I (integral) adds up error over time x kI: it slowly builds output to remove a steady leftover error, such as an arm that sags under gravity.",
        "P (пропорциональная часть) — это ошибка x kP: далеко — сильный толчок, близко — мягкий. Слишком большой kP даёт колебания вокруг цели, слишком малый — недоезд, потому что трение побеждает маленькое управление. D (дифференциальная часть) — скорость изменения ошибки x kD: она работает как тормоз против слишком быстрого подхода и уменьшает перелёт. I (интегральная часть) копит ошибку во времени x kI: она медленно наращивает управление, чтобы убрать постоянную остаточную ошибку, например у руки, которая проседает под весом.",
        "P (пропорционал бөлік) — қате x kP: алыс болса қатты итеру, жақын болса жұмсақ. kP тым үлкен болса, мақсат маңында тербеліс болады, тым кіші болса, үйкеліс кішкене басқару әсерін жеңіп, робот жетпей қалады. D (дифференциал бөлік) — қатенің өзгеру жылдамдығы x kD: ол тым жылдам жақындауға қарсы тежегіш сияқты әрекет етіп, асып кетуді азайтады. I (интеграл бөлік) уақыт бойы қатені жинайды x kI: ол салмақтан төмен түсетін иін сияқты тұрақты қалдық қатені жою үшін басқару әсерін баяу арттырады.",
      ),
      t(
        "A common tuning order is: set kI and kD to zero, raise kP until the robot reaches the target quickly and just starts to oscillate, then back it off a little. Add kD until the overshoot settles. Add a small kI only if a steady error remains. Change one gain at a time, write down each value and what happened, and test with the robot's real weight and battery.",
        "Распространённый порядок настройки: обнулить kI и kD, увеличивать kP, пока робот не будет быстро доходить до цели и не начнёт чуть колебаться, затем немного уменьшить. Добавлять kD, пока перелёт не успокоится. Добавлять небольшой kI, только если осталась постоянная ошибка. Меняйте один коэффициент за раз, записывайте каждое значение и результат и проверяйте с реальным весом робота и реальным аккумулятором.",
        "Баптаудың жиі қолданылатын реті: kI мен kD-ны нөлдеп, робот мақсатқа тез жетіп, сәл тербеле бастағанша kP-ны арттырып, сосын сәл азайту. Асып кету басылғанша kD қосу. Тұрақты қате қалса ғана шағын kI қосу. Бір уақытта бір коэффициентті өзгертіп, әр мәнді және нәтижесін жазып отырыңыз, роботтың нақты салмағымен және нақты аккумуляторымен тексеріңіз.",
      ),
      t(
        "Integral windup happens when the output is already at its limit (for example a blocked arm) but the integral keeps growing. When the block is removed, the stored integral drives far past the target. Prevent it by clamping the integral to a maximum, resetting it when the target changes, or only integrating when the error is small. For motor velocity you do not have to write your own loop: in RUN_USING_ENCODER the hub runs a built-in velocity PIDF, and DcMotorEx lets you request a velocity with setVelocity and adjust those coefficients.",
        "Насыщение интеграла (windup) возникает, когда управление уже на пределе (например, рука во что-то упёрлась), а интеграл продолжает расти. Когда препятствие убрали, накопленный интеграл гонит далеко за цель. Защита: ограничивать интеграл максимумом, сбрасывать его при смене цели или копить только при малой ошибке. Для скорости мотора свой цикл писать не обязательно: в RUN_USING_ENCODER хаб выполняет встроенный PIDF по скорости, а DcMotorEx позволяет задавать скорость через setVelocity и менять эти коэффициенты.",
        "Интегралдың қанығуы (windup) басқару әсері шегіне жеткенде (мысалы, иін бірдеңеге тіреліп қалғанда), ал интеграл өсе бергенде болады. Кедергі алынғанда жиналған интеграл мақсаттан әлдеқайда асырып жібереді. Қорғаныс: интегралды максимуммен шектеу, мақсат өзгергенде оны нөлдеу немесе тек қате аз болғанда жинау. Қозғалтқыш жылдамдығы үшін өз циклыңызды жазу міндетті емес: RUN_USING_ENCODER режимінде хаб кірістірілген жылдамдық PIDF-ын орындайды, ал DcMotorEx setVelocity арқылы жылдамдық беруге және сол коэффициенттерді өзгертуге мүмкіндік береді.",
      ),
    ],
    code: {
      lang: "java",
      status: "reviewed",
      sdk: "FTC SDK 12.0",
      source: `package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.rev.RevHubOrientationOnRobot;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorSimple;
import com.qualcomm.robotcore.hardware.IMU;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;
import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;

@Autonomous(name = "PD Turn", group = "Academy")
public class PdTurn extends LinearOpMode {
    static final double KP = 0.02, KD = 0.002; // starting guesses: tune on YOUR robot
    @Override
    public void runOpMode() {
        DcMotor left = hardwareMap.get(DcMotor.class, "left_drive");
        DcMotor right = hardwareMap.get(DcMotor.class, "right_drive");
        left.setDirection(DcMotorSimple.Direction.REVERSE);
        IMU imu = hardwareMap.get(IMU.class, "imu");
        imu.initialize(new IMU.Parameters(new RevHubOrientationOnRobot(
                RevHubOrientationOnRobot.LogoFacingDirection.UP,
                RevHubOrientationOnRobot.UsbFacingDirection.FORWARD)));
        waitForStart();
        imu.resetYaw();
        double target = 90, lastError = target; // yaw is 0 right after resetYaw
        ElapsedTime loop = new ElapsedTime(), settled = new ElapsedTime();
        while (opModeIsActive()) {
            double error = target - imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES);
            while (error > 180) error -= 360; while (error <= -180) error += 360; // wrap
            double dt = Math.max(loop.seconds(), 0.001);
            loop.reset();
            double derivative = (error - lastError) / dt; lastError = error;
            double turn = Range.clip(KP * error + KD * derivative, -0.6, 0.6);
            left.setPower(-turn);
            right.setPower(turn);
            if (Math.abs(error) > 1.5) settled.reset(); // not close yet
            if (settled.seconds() > 0.3) break;         // close for 0.3 s: done
            telemetry.addData("Error / turn", "%.1f / %.2f", error, turn);
            telemetry.update();
        }
        left.setPower(0); right.setPower(0);
    }
}`,
    },
    mistakes: [
      t(
        "Changing several gains at once, so you cannot tell which change helped or hurt.",
        "Менять несколько коэффициентов сразу, и уже не понять, какое изменение помогло или навредило.",
        "Бірнеше коэффициентті бірден өзгерту, сонда қай өзгеріс көмектескенін не зиян келтіргенін білу мүмкін емес.",
      ),
      t(
        "Adding kI first to fix overshoot. I makes overshoot worse; D is the term that damps it.",
        "Добавлять kI первым, чтобы убрать перелёт. I усиливает перелёт; гасит его как раз D.",
        "Асып кетуді жою үшін алдымен kI қосу. I асып кетуді күшейтеді; оны D басады.",
      ),
      t(
        "Stopping as soon as the error is small once, instead of waiting until it stays small, so the robot ends while still swinging.",
        "Останавливаться при первом же попадании в малую ошибку, а не ждать, пока она останется малой, и робот заканчивает ещё в раскачке.",
        "Қате бір рет аз болған бойда тоқтау, оның аз күйде қалуын күтпеу, сонда робот әлі тербеліп тұрып аяқтайды.",
      ),
    ],
    exercise: t(
      "Run PdTurn with KD = 0 and raise KP in steps (0.01, 0.02, 0.04) until the robot oscillates around 90. Then add KD in small steps until it settles without swinging. Record every KP and KD pair with the final heading and the time to settle in a table in your engineering notes.",
      "Запустите PdTurn с KD = 0 и увеличивайте KP шагами (0.01, 0.02, 0.04), пока робот не начнёт колебаться около 90. Затем добавляйте KD малыми шагами, пока он не будет останавливаться без раскачки. Записывайте каждую пару KP и KD с итоговым курсом и временем успокоения в таблицу в инженерных заметках.",
      "PdTurn-ды KD = 0 мәнімен іске қосып, робот 90 маңында тербеле бастағанша KP-ны қадаммен арттырыңыз (0.01, 0.02, 0.04). Содан кейін ол тербелмей тоқтағанша KD-ны кішкене қадаммен қосыңыз. Әр KP мен KD жұбын соңғы бағытпен және тыныштану уақытымен инженерлік жазбаларыңыздағы кестеге жазыңыз.",
    ),
    expected: t(
      "A table showing that larger KP turns faster but overshoots, and that adding KD reduces the overshoot. The final pair turns to 90 within about 1.5 degrees without visible swinging on your robot.",
      "Таблица, по которой видно, что больший KP поворачивает быстрее, но перелетает, а добавление KD уменьшает перелёт. Итоговая пара поворачивает на 90 с точностью около 1.5 градуса без заметной раскачки на вашем роботе.",
      "Үлкен KP тезірек бұратынын, бірақ асып кететінін, ал KD қосу асып кетуді азайтатынын көрсететін кесте. Соңғы жұп сіздің роботыңызда көрінетін тербеліссіз шамамен 1.5 градус дәлдікпен 90-ға бұрады.",
    ),
    questions: [
      {
        id: "l3-pid-q1",
        prompt: t(
          "Your turn overshoots the target and swings back and forth. Which change should you try first?",
          "Поворот перелетает цель и раскачивается туда-сюда. Что попробовать первым делом?",
          "Бұрылыс мақсаттан асып, әрі-бері тербеледі. Алдымен нені байқап көру керек?",
        ),
        options: [
          {
            text: t("Increase kI", "Увеличить kI", "kI-ды арттыру"),
            why: t(
              "The integral keeps pushing in the same direction after passing the target, which adds overshoot.",
              "Интеграл продолжает толкать в ту же сторону и после прохода цели, что добавляет перелёт.",
              "Интеграл мақсаттан өткеннен кейін де сол жаққа итере береді, бұл асып кетуді арттырады.",
            ),
          },
          {
            text: t("Add or increase kD, or lower kP a little", "Добавить или увеличить kD или немного уменьшить kP", "kD қосу не арттыру немесе kP-ны сәл азайту"),
            ok: true,
            why: t(
              "Right: D resists fast approach and damps the swing; a smaller kP also pushes less hard near the target.",
              "Верно: D противодействует быстрому подходу и гасит раскачку; меньший kP тоже мягче толкает у цели.",
              "Дұрыс: D жылдам жақындауға қарсы тұрып, тербелісті басады; кішірек kP да мақсат маңында жұмсағырақ итереді.",
            ),
          },
          {
            text: t("Increase kP", "Увеличить kP", "kP-ны арттыру"),
            why: t(
              "More kP pushes harder for the same error, which makes oscillation worse.",
              "Больший kP сильнее толкает при той же ошибке, и колебания усиливаются.",
              "Үлкен kP сол қатеде қаттырақ итереді, тербеліс күшейеді.",
            ),
          },
        ],
      },
      {
        id: "l3-pid-q2",
        prompt: t(
          "What is integral windup?",
          "Что такое насыщение интеграла (windup)?",
          "Интегралдың қанығуы (windup) дегеніміз не?",
        ),
        options: [
          {
            text: t(
              "The integral grows large while the output is stuck at its limit, then causes a big overshoot.",
              "Интеграл сильно растёт, пока управление упёрлось в предел, а потом вызывает большой перелёт.",
              "Басқару әсері шегінде тұрып қалғанда интеграл қатты өседі, кейін үлкен асып кетуге әкеледі.",
            ),
            ok: true,
            why: t(
              "Right: clamp or reset the integral to stop it from storing more than the system can use.",
              "Верно: ограничивайте или сбрасывайте интеграл, чтобы он не копил больше, чем система может использовать.",
              "Дұрыс: интеграл жүйе пайдалана алатыннан көп жинамауы үшін оны шектеңіз не нөлдеңіз.",
            ),
          },
          {
            text: t(
              "The motor cable winding around the arm.",
              "Кабель мотора наматывается на руку.",
              "Қозғалтқыш кабелі иінге оралып қалуы.",
            ),
            why: t(
              "That is a real wiring problem, but windup is about the controller's stored sum, not cables.",
              "Это настоящая проблема с проводами, но windup — про накопленную сумму в регуляторе, а не про кабели.",
              "Бұл шынайы сым мәселесі, бірақ windup кабель туралы емес, реттегіштегі жиналған қосынды туралы.",
            ),
          },
          {
            text: t(
              "The derivative becoming noisy at high speed.",
              "Шумная производная на высокой скорости.",
              "Жоғары жылдамдықта туындының шуылды болуы.",
            ),
            why: t(
              "Derivative noise is a separate problem, usually handled by filtering, not the same as windup.",
              "Шум производной — отдельная проблема, её обычно решают фильтрацией; это не windup.",
              "Туынды шуы — бөлек мәселе, әдетте сүзгілеу арқылы шешіледі; бұл windup емес.",
            ),
          },
        ],
      },
      {
        id: "l3-pid-q3",
        prompt: t(
          "You only need a flywheel motor to hold a steady speed. What is a sensible first option?",
          "Нужно лишь, чтобы мотор маховика держал постоянную скорость. Какой разумный первый вариант?",
          "Тек маховик қозғалтқышы тұрақты жылдамдықты ұстауы керек. Қандай ақылға қонымды бірінші нұсқа бар?",
        ),
        options: [
          {
            text: t(
              "Write a full PID loop from scratch before trying anything else.",
              "Сразу написать полный PID с нуля.",
              "Басқа нәрсені байқамай, толық PID-ты нөлден жазу.",
            ),
            why: t(
              "Possible, but the hub already runs a velocity PIDF; writing your own adds work and new bugs.",
              "Можно, но хаб уже выполняет PIDF по скорости; свой регулятор — лишняя работа и новые ошибки.",
              "Болады, бірақ хаб жылдамдық PIDF-ын онсыз да орындайды; өз реттегішіңіз — артық жұмыс пен жаңа қателер.",
            ),
          },
          {
            text: t(
              "Use DcMotorEx.setVelocity, which uses the hub's built-in velocity PIDF.",
              "Использовать DcMotorEx.setVelocity, который опирается на встроенный PIDF хаба.",
              "Хабтың кірістірілген PIDF-ына сүйенетін DcMotorEx.setVelocity қолдану.",
            ),
            ok: true,
            why: t(
              "Right: start with the built-in controller and tune its coefficients only if the default is not good enough.",
              "Верно: начните со встроенного регулятора и меняйте его коэффициенты, только если стандартных не хватает.",
              "Дұрыс: кірістірілген реттегіштен бастап, әдепкісі жетпесе ғана коэффициенттерін өзгертіңіз.",
            ),
          },
          {
            text: t(
              "Set a fixed power and hope the battery stays full.",
              "Задать постоянную мощность и надеяться, что аккумулятор не сядет.",
              "Тұрақты қуат беріп, аккумулятор отырмайды деп үміттену.",
            ),
            why: t(
              "Fixed power gives a speed that drops with battery voltage and load, the exact problem a controller solves.",
              "Постоянная мощность даёт скорость, которая падает с напряжением и нагрузкой; именно эту проблему решает регулятор.",
              "Тұрақты қуат кернеу мен жүктемеге қарай төмендейтін жылдамдық береді; реттегіш дәл осы мәселені шешеді.",
            ),
          },
        ],
      },
    ],
    docs: [
      FTC_DOCS,
      FTC_SDK,
      { label: "Game Manual 0 (community guide, control loops)", href: "https://gm0.org/" },
    ],
    related: { guides: ["self-balancing-robot", "line-follower", "wall-follower-maze-robot"] },
  },

  // 8 ────────────────────────────────────────────────────────────────────────────
  {
    id: "l3-telemetry-debug",
    level: 3,
    title: t("Telemetry and debugging", "Телеметрия и отладка", "Телеметрия және жөндеу"),
    summary: t(
      "Show the right numbers on the Driver Station, read the robot controller logs and fix the errors every new team meets.",
      "Выводить нужные числа на Driver Station, читать логи Robot Controller и исправлять ошибки, с которыми сталкивается каждая новая команда.",
      "Driver Station-ға керекті сандарды шығару, Robot Controller журналдарын оқу және әр жаңа команда кездесетін қателерді түзету.",
    ),
    minutes: 45,
    objectives: [
      t(
        "Use telemetry to show inputs, outputs and sensor values side by side.",
        "Использовать телеметрию, чтобы показывать входы, выходы и показания датчиков рядом.",
        "Кірістерді, шығыстарды және датчик көрсеткіштерін қатар көрсету үшін телеметрияны қолдану.",
      ),
      t(
        "Find and read the Robot Controller log after an error.",
        "Находить и читать лог Robot Controller после ошибки.",
        "Қатеден кейін Robot Controller журналын тауып, оқу.",
      ),
      t(
        "Diagnose the common errors: name mismatch, null pointers, wrong direction and a missing telemetry.update().",
        "Диагностировать частые ошибки: несовпадение имени, null-указатели, неверное направление и пропущенный telemetry.update().",
        "Жиі кездесетін қателерді анықтау: атаудың сәйкес келмеуі, null сілтемелер, қате бағыт және жоқ telemetry.update().",
      ),
    ],
    body: [
      t(
        "Telemetry is your window into the robot while it runs. telemetry.addData(caption, value) queues a line, and telemetry.update() sends the whole screen to the Driver Station; without update() nothing new appears. A useful pattern is to show what went in (stick values), what you decided (computed powers) and what the hardware reports (encoder counts, yaw) together, so you can see which link in the chain is wrong.",
        "Телеметрия — ваше окно в работающего робота. telemetry.addData(caption, value) добавляет строку в очередь, а telemetry.update() отправляет весь экран на Driver Station; без update() ничего нового не появится. Полезный приём — показывать вместе, что пришло на вход (значения стиков), что вы решили (вычисленные мощности) и что сообщает железо (счётчики энкодеров, yaw), чтобы увидеть, какое звено цепочки ошибается.",
        "Телеметрия — жұмыс істеп тұрған роботқа ашылған терезеңіз. telemetry.addData(caption, value) жолды кезекке қосады, ал telemetry.update() бүкіл экранды Driver Station-ға жібереді; update()-сыз жаңа ештеңе шықпайды. Пайдалы тәсіл — кіріске не келгенін (таяқша мәндері), не шешкеніңізді (есептелген қуаттар) және жабдық не хабарлайтынын (энкодер санауыштары, yaw) бірге көрсету, сонда тізбектің қай буыны қателескенін көресіз.",
      ),
      t(
        "When an OpMode crashes, the Driver Station shows a short message, and the full details go to the Robot Controller log. You can view or download logs from the Control Hub's web interface (the same one that serves OnBot Java) or with REV Hardware Client. Look for the first error and the line in your file it points to, not the last line of the log. RobotLog.dd(tag, message) writes your own lines into that log, which helps when telemetry scrolls by too fast.",
        "Когда OpMode падает, Driver Station показывает короткое сообщение, а подробности попадают в лог Robot Controller. Логи можно смотреть или скачивать через веб-интерфейс Control Hub (тот же, что открывает OnBot Java) или через REV Hardware Client. Ищите первую ошибку и строку вашего файла, на которую она указывает, а не последнюю строку лога. RobotLog.dd(tag, message) пишет ваши собственные строки в этот лог — это помогает, когда телеметрия пролетает слишком быстро.",
        "OpMode құлағанда Driver Station қысқа хабар көрсетеді, ал толық мәлімет Robot Controller журналына түседі. Журналдарды Control Hub веб-интерфейсі (OnBot Java ашатын сол интерфейс) немесе REV Hardware Client арқылы қарауға не жүктеп алуға болады. Журналдың соңғы жолын емес, бірінші қатені және ол көрсететін файлыңыздағы жолды іздеңіз. RobotLog.dd(tag, message) өз жолдарыңызды сол журналға жазады — телеметрия тым тез өтіп кеткенде көмектеседі.",
      ),
      t(
        "Four errors cover most first-season problems. A hardware map error at init means a name or type in code does not match the active configuration. A NullPointerException usually means you used a hardware variable before assigning it, for example a field declared at the top but never set with hardwareMap.get. A robot that spins instead of driving straight has a motor direction wrong. A telemetry screen frozen on old values usually means telemetry.update() is missing or the loop is stuck somewhere else.",
        "Четыре ошибки покрывают большинство проблем первого сезона. Ошибка hardware map на init означает, что имя или тип в коде не совпадает с активной конфигурацией. NullPointerException обычно значит, что вы использовали переменную устройства до присваивания, например поле объявлено вверху класса, но так и не получило значение через hardwareMap.get. Робот, который крутится вместо езды прямо, — неверное направление мотора. Телеметрия, застывшая на старых значениях, обычно значит, что нет telemetry.update() или цикл застрял в другом месте.",
        "Бірінші маусымдағы мәселелердің көбін төрт қате қамтиды. Init кезіндегі hardware map қатесі кодтағы атау не тип белсенді конфигурациямен сәйкес келмейтінін білдіреді. NullPointerException әдетте құрылғы айнымалысын мән бермей тұрып қолданғаныңызды білдіреді, мысалы өріс класс басында жарияланған, бірақ hardwareMap.get арқылы мән алмаған. Тура жүрудің орнына айналатын робот — қозғалтқыш бағыты қате. Ескі мәндерде қатып қалған телеметрия әдетте telemetry.update() жоқ екенін немесе цикл басқа жерде тұрып қалғанын білдіреді.",
      ),
      t(
        "Beyond the Driver Station screen, many teams use a browser-based dashboard to plot values over time and change constants without rebuilding. These are community tools, not part of the SDK, and each has its own setup; we suggest learning plain telemetry and logs first, because they are always available at competitions.",
        "Кроме экрана Driver Station, многие команды используют браузерную панель (dashboard), чтобы строить графики значений во времени и менять константы без пересборки. Это инструменты сообщества, а не часть SDK, и у каждого своя настройка; мы советуем сначала освоить обычную телеметрию и логи, потому что они всегда доступны на соревнованиях.",
        "Driver Station экранынан бөлек, көп командалар мәндерді уақыт бойынша графикке салып, тұрақтыларды қайта жинамай өзгерту үшін браузерлік тақтаны (dashboard) қолданады. Бұлар SDK бөлігі емес, қауымдастық құралдары, әрқайсысының өз баптауы бар; біз алдымен қарапайым телеметрия мен журналдарды меңгеруді ұсынамыз, өйткені олар жарыстарда әрдайым қолжетімді.",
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
import com.qualcomm.robotcore.util.RobotLog;

@TeleOp(name = "Debug Checks", group = "Academy")
public class DebugChecks extends LinearOpMode {
    @Override
    public void runOpMode() {
        // tryGet returns null instead of throwing, so we can explain the problem
        DcMotor arm = hardwareMap.tryGet(DcMotor.class, "arm");
        if (arm == null) {
            telemetry.addLine("No motor named arm in the active configuration.");
            telemetry.addLine("Check spelling and capitals in Configure Robot.");
            telemetry.update();
            waitForStart();
            return;
        }
        arm.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
        arm.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
        telemetry.addData("Status", "arm found, press START");
        telemetry.update();
        waitForStart();

        int loops = 0;
        while (opModeIsActive()) {
            loops++;
            double stick = -gamepad1.left_stick_y;
            double power = stick * 0.5;
            arm.setPower(power);
            telemetry.addData("Input (stick)", "%.2f", stick);
            telemetry.addData("Output (power)", "%.2f", power);
            telemetry.addData("Encoder", arm.getCurrentPosition());
            telemetry.addData("Loops", loops);
            telemetry.update(); // without this the screen never changes
            if (gamepad1.x) RobotLog.dd("Academy", "arm=%d power=%.2f", arm.getCurrentPosition(), power);
        }
    }
}`,
    },
    mistakes: [
      t(
        "Reading only the last line of a crash log. The first error, and the line of your own file it names, is usually the cause.",
        "Читать только последнюю строку лога падения. Причина обычно в первой ошибке и строке вашего файла, на которую она указывает.",
        "Құлау журналының тек соңғы жолын оқу. Себеп әдетте бірінші қатеде және ол көрсететін өз файлыңыздағы жолда.",
      ),
      t(
        "Printing so many telemetry lines that the important ones scroll off the Driver Station screen.",
        "Выводить столько строк телеметрии, что важные уходят за пределы экрана Driver Station.",
        "Телеметрия жолдарын тым көп шығару, сонда маңыздылары Driver Station экранынан тыс кетеді.",
      ),
      t(
        "Changing several things before re-testing, so you never learn what the real fix was.",
        "Менять сразу несколько вещей перед повторной проверкой и так и не узнать, что на самом деле помогло.",
        "Қайта тексерер алдында бірнеше нәрсені өзгертіп, шын мәнінде не көмектескенін ешқашан білмеу.",
      ),
    ],
    exercise: t(
      "Break things on purpose, one at a time: rename arm in the configuration, remove telemetry.update(), reverse the motor direction, and declare a DcMotor field without assigning it then call setPower on it. For each, write down the symptom you saw and where you found the explanation (screen, log or telemetry).",
      "Ломайте нарочно, по одному: переименуйте arm в конфигурации, уберите telemetry.update(), разверните направление мотора и объявите поле DcMotor без присваивания, а потом вызовите у него setPower. Для каждого случая запишите симптом и где вы нашли объяснение (экран, лог или телеметрия).",
      "Әдейі бұзыңыз, бір-бірден: конфигурацияда arm атауын өзгертіңіз, telemetry.update()-ті алып тастаңыз, қозғалтқыш бағытын кері бұрыңыз және DcMotor өрісін мән бермей жариялап, оған setPower шақырыңыз. Әр жағдай үшін көрген белгіңізді және түсіндірмені қайдан тапқаныңызды (экран, журнал немесе телеметрия) жазыңыз.",
    ),
    expected: t(
      "A short debugging sheet with four rows: symptom, where it showed up, cause and fix. The renamed device shows the friendly message from DebugChecks, the missing update freezes the screen, the reversed motor runs backwards, and the unassigned field gives a NullPointerException in the log.",
      "Короткая шпаргалка по отладке из четырёх строк: симптом, где проявился, причина, исправление. Переименованное устройство даёт понятное сообщение из DebugChecks, без update экран застывает, развёрнутый мотор крутится назад, а неприсвоенное поле даёт NullPointerException в логе.",
      "Төрт жолдан тұратын қысқа жөндеу парағы: белгі, қай жерде көрінді, себеп, түзету. Атауы өзгертілген құрылғы DebugChecks-тен түсінікті хабар береді, update жоқта экран қатады, кері бұрылған қозғалтқыш артқа айналады, ал мән берілмеген өріс журналда NullPointerException береді.",
    ),
    questions: [
      {
        id: "l3-telemetry-debug-q1",
        prompt: t(
          "Your loop calls telemetry.addData but the Driver Station never shows new values. What is the most likely cause?",
          "Цикл вызывает telemetry.addData, но на Driver Station не появляются новые значения. Какая причина вероятнее всего?",
          "Цикл telemetry.addData шақырады, бірақ Driver Station-да жаңа мәндер шықпайды. Ең ықтимал себеп қандай?",
        ),
        options: [
          {
            text: t("telemetry.update() is never called.", "telemetry.update() нигде не вызывается.", "telemetry.update() еш жерде шақырылмайды."),
            ok: true,
            why: t(
              "Right: addData only queues lines; update() sends them.",
              "Верно: addData только ставит строки в очередь, отправляет их update().",
              "Дұрыс: addData жолдарды тек кезекке қояды, оларды update() жібереді.",
            ),
          },
          {
            text: t("The Wi-Fi is too slow for numbers.", "Wi-Fi слишком медленный для чисел.", "Wi-Fi сандар үшін тым баяу."),
            why: t(
              "Telemetry is tiny; if Wi-Fi were the problem, driving would fail too.",
              "Телеметрия очень мала; если бы дело было в Wi-Fi, отказало бы и управление.",
              "Телеметрия өте шағын; мәселе Wi-Fi-да болса, басқару да істен шығар еді.",
            ),
          },
          {
            text: t("Telemetry only works in Autonomous.", "Телеметрия работает только в Autonomous.", "Телеметрия тек Autonomous-та жұмыс істейді."),
            why: t(
              "Telemetry works the same in TeleOp and Autonomous.",
              "Телеметрия одинаково работает и в TeleOp, и в Autonomous.",
              "Телеметрия TeleOp пен Autonomous-та бірдей жұмыс істейді.",
            ),
          },
        ],
      },
      {
        id: "l3-telemetry-debug-q2",
        prompt: t(
          "The OpMode crashes with a NullPointerException on the line arm.setPower(power). What is the usual cause?",
          "OpMode падает с NullPointerException на строке arm.setPower(power). В чём обычно причина?",
          "OpMode arm.setPower(power) жолында NullPointerException-мен құлайды. Әдетте себеп неде?",
        ),
        options: [
          {
            text: t("The power value is too large.", "Слишком большое значение мощности.", "Қуат мәні тым үлкен."),
            why: t(
              "Large powers are clipped by the SDK; they do not cause null pointers.",
              "Большие мощности SDK обрезает; null-указателей они не вызывают.",
              "Үлкен қуатты SDK кеседі; олар null сілтемені тудырмайды.",
            ),
          },
          {
            text: t(
              "arm was declared but never assigned with hardwareMap.get.",
              "arm объявлен, но ему так и не присвоили значение через hardwareMap.get.",
              "arm жарияланған, бірақ hardwareMap.get арқылы мән берілмеген.",
            ),
            ok: true,
            why: t(
              "Right: an unassigned object field is null, and calling a method on null throws this exception.",
              "Верно: неприсвоенное поле-объект равно null, а вызов метода у null бросает это исключение.",
              "Дұрыс: мән берілмеген объект өрісі null болады, ал null-дан әдіс шақыру осы ерекшелікті тастайды.",
            ),
          },
          {
            text: t("The motor is unplugged.", "Мотор не подключён.", "Қозғалтқыш қосылмаған."),
            why: t(
              "An unplugged motor simply does not move; the Java object still exists, so there is no null pointer.",
              "Неподключённый мотор просто не крутится; Java-объект всё равно существует, null-указателя нет.",
              "Қосылмаған қозғалтқыш жай айналмайды; Java объектісі бәрібір бар, null сілтеме жоқ.",
            ),
          },
        ],
      },
      {
        id: "l3-telemetry-debug-q3",
        prompt: t(
          "Telemetry shows both drive powers at +0.5, but the robot spins on the spot. Where is the bug?",
          "Телеметрия показывает +0.5 на обеих сторонах, а робот крутится на месте. Где ошибка?",
          "Телеметрия екі жақта да +0.5 көрсетеді, ал робот бір орнында айналады. Қате қайда?",
        ),
        options: [
          {
            text: t(
              "In the drive maths, because the powers are wrong.",
              "В формуле езды, потому что мощности неверны.",
              "Жүру формуласында, өйткені қуаттар қате.",
            ),
            why: t(
              "Telemetry shows the computed powers are equal, which is right for driving straight; the maths is fine.",
              "Телеметрия показывает, что вычисленные мощности равны, как и должно быть при езде прямо; формула в порядке.",
              "Телеметрия есептелген қуаттардың тең екенін көрсетеді, тура жүру үшін солай болуы керек; формула дұрыс.",
            ),
          },
          {
            text: t(
              "In the gamepad, because it is sending the wrong values.",
              "В геймпаде, потому что он шлёт неверные значения.",
              "Геймпадта, өйткені ол қате мәндер жібереді.",
            ),
            why: t(
              "The inputs led to equal outputs, so the gamepad is not the broken link.",
              "Входы дали равные выходы, значит, геймпад не сломанное звено.",
              "Кірістер тең шығыстар берді, демек геймпад бұзылған буын емес.",
            ),
          },
          {
            text: t(
              "In the motor direction: one side needs to be reversed.",
              "В направлении мотора: одну сторону нужно развернуть.",
              "Қозғалтқыш бағытында: бір жағын кері бұру керек.",
            ),
            ok: true,
            why: t(
              "Right: equal commands with opposite spin means a direction setting, which is why logging inputs and outputs together is so useful.",
              "Верно: одинаковые команды и вращение в разные стороны — это настройка направления; вот почему полезно выводить входы и выходы вместе.",
              "Дұрыс: бірдей команда мен қарама-қарсы айналу — бағыт баптауы; кірістер мен шығыстарды бірге шығарудың пайдасы да осында.",
            ),
          },
        ],
      },
    ],
    docs: [FTC_DOCS, FTC_SDK, REV_DOCS],
    related: { lab: ["digital-in", "analog-in"] },
  },

  // 9 ────────────────────────────────────────────────────────────────────────────
  {
    id: "l3-advanced-roadmap",
    level: 3,
    title: t("What comes next: vision, odometry and path planning", "Что дальше: зрение, одометрия и планирование пути", "Ары қарай: көру, одометрия және жол жоспарлау"),
    summary: t(
      "A map of advanced topics, how they build on each other and where to learn them: VisionPortal and AprilTags, odometry, localization and Road Runner.",
      "Карта продвинутых тем, как они связаны и где их изучать: VisionPortal и AprilTag, одометрия, локализация и Road Runner.",
      "Күрделі тақырыптардың картасы, олардың байланысы және қайда үйренуге болатыны: VisionPortal мен AprilTag, одометрия, локализация және Road Runner.",
    ),
    minutes: 25,
    objectives: [
      t(
        "Name the main advanced programming topics in FTC and what each one is for.",
        "Назвать основные продвинутые темы программирования в FTC и зачем нужна каждая.",
        "FTC-дегі негізгі күрделі бағдарламалау тақырыптарын және әрқайсысы не үшін керек екенін атау.",
      ),
      t(
        "Explain how odometry, localization and path planning depend on each other.",
        "Объяснить, как одометрия, локализация и планирование пути зависят друг от друга.",
        "Одометрия, локализация және жол жоспарлаудың бір-біріне қалай тәуелді екенін түсіндіру.",
      ),
      t(
        "Tell apart what ships in the FTC SDK and what comes from community libraries.",
        "Отличать то, что входит в FTC SDK, от того, что дают библиотеки сообщества.",
        "FTC SDK-ға кіретінді қауымдастық кітапханалары беретіннен ажырату.",
      ),
    ],
    body: [
      t(
        "Computer vision lets the robot see. The FTC SDK includes VisionPortal, which manages a camera, and an AprilTag processor that detects AprilTag markers and estimates where they are relative to the camera. Whether AprilTags are on the field, and what they mean, depends on the season's game, so check the Competition Manual. The SDK ships sample OpModes for AprilTag detection; running one of those is the best first step.",
        "Компьютерное зрение позволяет роботу видеть. В FTC SDK есть VisionPortal, который управляет камерой, и процессор AprilTag, который находит метки AprilTag и оценивает их положение относительно камеры. Есть ли AprilTag на поле и что они означают, зависит от игры сезона, поэтому смотрите Competition Manual. В SDK есть примеры OpMode для распознавания AprilTag; запустить один из них — лучший первый шаг.",
        "Компьютерлік көру роботқа көруге мүмкіндік береді. FTC SDK-да камераны басқаратын VisionPortal және AprilTag белгілерін тауып, олардың камераға қатысты орнын бағалайтын AprilTag процессоры бар. Алаңда AprilTag бар-жоғы және олардың мағынасы маусым ойынына байланысты, сондықтан Competition Manual-ды қараңыз. SDK-да AprilTag тануға арналған OpMode мысалдары бар; солардың бірін іске қосу — ең жақсы бірінші қадам.",
      ),
      t(
        "Odometry estimates how far and in which direction the robot has moved. The simple version uses the drive motor encoders plus the IMU heading. Many teams add dead-wheel pods: small unpowered wheels with encoders that touch the floor and do not slip the way driven wheels do. Localization combines odometry with other information, such as an AprilTag sighting, into a best estimate of the robot's position (x, y and heading) on the field.",
        "Одометрия оценивает, насколько и в какую сторону переместился робот. Простой вариант использует энкодеры ходовых моторов и курс с IMU. Многие команды добавляют одометрические модули (dead wheels): небольшие неприводные колёса с энкодерами, которые касаются пола и не проскальзывают так, как ведущие. Локализация объединяет одометрию с другой информацией, например с увиденной меткой AprilTag, в лучшую оценку положения робота (x, y и курс) на поле.",
        "Одометрия роботтың қанша және қай бағытта жылжығанын бағалайды. Қарапайым нұсқа жүріс қозғалтқыштарының энкодерлері мен IMU бағытын қолданады. Көп командалар одометриялық модульдер (dead wheels) қосады: еденге тиіп тұратын, жетекші дөңгелектер сияқты тайғанамайтын, энкодері бар шағын жетексіз дөңгелектер. Локализация одометрияны басқа ақпаратпен, мысалы көрінген AprilTag белгісімен біріктіріп, роботтың алаңдағы орнының (x, y және бағыт) ең жақсы бағасын береді.",
      ),
      t(
        "Path planning uses that position estimate to follow smooth curves instead of separate drive-then-turn steps. Road Runner is a widely used community library for this: it is not part of the FTC SDK and not made by FIRST, it has its own installation and tuning process, and its documentation lives at learnroadrunner.com and on GitHub. Tuning it well takes time and needs working odometry, so we suggest it once the earlier lessons feel easy.",
        "Планирование пути использует эту оценку положения, чтобы ехать по плавным кривым вместо отдельных шагов «проехать, потом повернуть». Road Runner — широко используемая библиотека сообщества для этого: она не входит в FTC SDK и не сделана FIRST, у неё своя установка и настройка, а документация находится на learnroadrunner.com и на GitHub. Её хорошая настройка требует времени и работающей одометрии, поэтому мы советуем браться за неё, когда предыдущие уроки уже даются легко.",
        "Жол жоспарлау осы орын бағасын «жүру, сосын бұрылу» деген бөлек қадамдардың орнына тегіс қисықтармен жүру үшін қолданады. Road Runner — бұл үшін кең қолданылатын қауымдастық кітапханасы: ол FTC SDK-ға кірмейді және FIRST жасамаған, оның өз орнатуы мен баптауы бар, құжаттамасы learnroadrunner.com мен GitHub-та. Оны жақсы баптау уақыт пен жұмыс істейтін одометрияны талап етеді, сондықтан алдыңғы сабақтар оңай болғанда қолға алуды ұсынамыз.",
      ),
      t(
        "These topics stack: encoders and the IMU (this level) feed odometry, odometry feeds localization, and localization feeds path following, while PID sits inside almost every layer. Before a season, a team can practise each layer on an old robot or a test chassis and keep notes on what worked; that record is also the honest kind of evidence that judges can ask about in interviews.",
        "Эти темы складываются слоями: энкодеры и IMU (этот уровень) питают одометрию, одометрия — локализацию, локализация — следование по пути, а PID работает почти в каждом слое. До начала сезона команда может отработать каждый слой на старом роботе или тестовом шасси и записывать, что получилось; такие записи — это и честные свидетельства, о которых судьи могут спросить на интервью.",
        "Бұл тақырыптар қабат-қабат жиналады: энкодерлер мен IMU (осы деңгей) одометрияны, одометрия локализацияны, локализация жол бойымен жүруді қамтамасыз етеді, ал PID әр қабатта дерлік жұмыс істейді. Маусым басталмай тұрып команда әр қабатты ескі роботта не сынақ шассиінде жаттықтырып, нәтижесін жазып отыра алады; мұндай жазбалар төрешілер сұхбатта сұрауы мүмкін шынайы дәлел де болып табылады.",
      ),
    ],
    diagram: `  encoders + IMU ---> odometry ---> localization ---> path following
                                         ^                (e.g. Road Runner)
  camera + VisionPortal --> AprilTag ----+
                                                PID inside each layer`,
    mistakes: [
      t(
        "Starting with Road Runner before the team can drive a reliable distance with encoders and the IMU.",
        "Начинать с Road Runner, пока команда не умеет надёжно проезжать заданное расстояние по энкодерам и IMU.",
        "Команда энкодерлер мен IMU арқылы белгілі қашықтықты сенімді жүре алмай тұрып, Road Runner-ден бастау.",
      ),
      t(
        "Assuming a community library is official FIRST software or that it is required to compete.",
        "Считать библиотеку сообщества официальным ПО FIRST или обязательной для участия.",
        "Қауымдастық кітапханасын FIRST-тің ресми бағдарламасы немесе жарысқа қатысу үшін міндетті деп есептеу.",
      ),
      t(
        "Relying on vision alone. Lighting and camera angle change at events, so keep a fallback that uses encoders and the IMU.",
        "Полагаться только на зрение. Освещение и угол камеры на соревнованиях меняются, поэтому держите запасной вариант на энкодерах и IMU.",
        "Тек көруге сену. Жарыстарда жарық пен камера бұрышы өзгереді, сондықтан энкодерлер мен IMU-ға негізделген қосалқы нұсқаны сақтаңыз.",
      ),
    ],
    exercise: t(
      "Find the AprilTag sample OpModes in the FtcRobotController repository's samples, copy one into TeamCode, set your webcam's configured name, and run it with a printed AprilTag in view. Then write a one-page plan for your team: which layer you will learn next, on what robot, and how you will know it works.",
      "Найдите примеры OpMode для AprilTag среди samples в репозитории FtcRobotController, скопируйте один в TeamCode, укажите имя веб-камеры из конфигурации и запустите его, держа в кадре распечатанную метку AprilTag. Затем напишите одностраничный план для команды: какой слой изучаете следующим, на каком роботе и как поймёте, что он работает.",
      "FtcRobotController репозиторийінің samples ішінен AprilTag OpMode мысалдарын тауып, біреуін TeamCode-қа көшіріңіз, конфигурациядағы веб-камера атауын көрсетіп, басып шығарылған AprilTag белгісін кадрда ұстап іске қосыңыз. Содан кейін командаға бір беттік жоспар жазыңыз: келесі қай қабатты, қай роботта үйренесіз және оның жұмыс істейтінін қалай білесіз.",
    ),
    expected: t(
      "The sample reports the detected tag's ID and its estimated distance on telemetry. You have a written plan that names the next layer, the hardware it needs and a measurable test.",
      "Пример выводит в телеметрию ID найденной метки и оценку расстояния до неё. У вас есть письменный план, где названы следующий слой, нужное для него оборудование и измеримая проверка.",
      "Мысал табылған белгінің ID-ын және оған дейінгі бағаланған қашықтықты телеметрияға шығарады. Келесі қабат, оған керек жабдық және өлшенетін тексеру аталған жазбаша жоспарыңыз бар.",
    ),
    questions: [
      {
        id: "l3-advanced-roadmap-q1",
        prompt: t(
          "Which of these is part of the FTC SDK itself?",
          "Что из этого входит в сам FTC SDK?",
          "Мыналардың қайсысы FTC SDK-дың өзіне кіреді?",
        ),
        options: [
          {
            text: t("Road Runner", "Road Runner", "Road Runner"),
            why: t(
              "Road Runner is a community library you add yourself; it is not shipped in the SDK.",
              "Road Runner — библиотека сообщества, её добавляют самостоятельно; в SDK она не входит.",
              "Road Runner — өзіңіз қосатын қауымдастық кітапханасы; ол SDK-ға кірмейді.",
            ),
          },
          {
            text: t("VisionPortal with the AprilTag processor", "VisionPortal с процессором AprilTag", "AprilTag процессоры бар VisionPortal"),
            ok: true,
            why: t(
              "Right: both ship with the SDK, along with sample OpModes that use them.",
              "Верно: оба входят в SDK вместе с примерами OpMode, которые их используют.",
              "Дұрыс: екеуі де оларды қолданатын OpMode мысалдарымен бірге SDK құрамында.",
            ),
          },
          {
            text: t("Dead-wheel odometry pods", "Одометрические модули (dead wheels)", "Одометриялық модульдер (dead wheels)"),
            why: t(
              "Those are hardware you buy or build; the SDK only reads their encoders like any other encoder.",
              "Это железо, которое покупают или делают сами; SDK лишь читает их энкодеры, как любые другие.",
              "Бұл сатып алатын не өзіңіз жасайтын жабдық; SDK олардың энкодерлерін басқалары сияқты ғана оқиды.",
            ),
          },
        ],
      },
      {
        id: "l3-advanced-roadmap-q2",
        prompt: t(
          "Why do many teams add unpowered dead wheels for odometry?",
          "Зачем многие команды ставят неприводные dead wheels для одометрии?",
          "Неге көп командалар одометрия үшін жетексіз dead wheels қояды?",
        ),
        options: [
          {
            text: t("They make the robot faster.", "Они делают робота быстрее.", "Олар роботты жылдамырақ етеді."),
            why: t(
              "They add a little weight and drag; their benefit is better measurement, not speed.",
              "Они добавляют немного веса и трения; их польза — точнее измерения, а не скорость.",
              "Олар аздап салмақ пен үйкеліс қосады; пайдасы — жылдамдық емес, дәлірек өлшеу.",
            ),
          },
          {
            text: t("The rules require them.", "Их требуют правила.", "Оларды ережелер талап етеді."),
            why: t(
              "They are a design choice. Check the Competition Manual for what is allowed, but nothing makes them mandatory.",
              "Это конструкторский выбор. Что разрешено, смотрите в Competition Manual, но обязательными они не являются.",
              "Бұл конструкторлық таңдау. Неге рұқсат етілгенін Competition Manual-дан қараңыз, бірақ олар міндетті емес.",
            ),
          },
          {
            text: t(
              "They do not slip like driven wheels, so their encoders track motion more accurately.",
              "Они не проскальзывают, как ведущие колёса, поэтому их энкодеры точнее отслеживают движение.",
              "Олар жетекші дөңгелектер сияқты тайғанамайды, сондықтан энкодерлері қозғалысты дәлірек бақылайды.",
            ),
            ok: true,
            why: t(
              "Right: driven wheels slip when accelerating or pushing, which corrupts distance measured from drive encoders.",
              "Верно: ведущие колёса проскальзывают при разгоне или толкании, и расстояние по их энкодерам искажается.",
              "Дұрыс: жетекші дөңгелектер үдегенде не итергенде тайғанайды, сондықтан олардың энкодерлері бойынша қашықтық бұрмаланады.",
            ),
          },
        ],
      },
      {
        id: "l3-advanced-roadmap-q3",
        prompt: t(
          "What should a team usually get working before path following with a library like Road Runner?",
          "Что команде обычно нужно наладить до следования по пути с библиотекой вроде Road Runner?",
          "Road Runner сияқты кітапханамен жол бойымен жүруге дейін командаға әдетте нені жұмыс істету керек?",
        ),
        options: [
          {
            text: t(
              "Reliable odometry and localization.",
              "Надёжную одометрию и локализацию.",
              "Сенімді одометрия мен локализацияны.",
            ),
            ok: true,
            why: t(
              "Right: a path follower can only be as accurate as the position estimate it is steering by.",
              "Верно: следование по пути не может быть точнее оценки положения, по которой оно рулит.",
              "Дұрыс: жол бойымен жүру ол басшылыққа алатын орын бағасынан дәл бола алмайды.",
            ),
          },
          {
            text: t("A camera on every side of the robot.", "Камеру с каждой стороны робота.", "Роботтың әр жағында камера."),
            why: t(
              "Vision can help localization, but path following mainly needs good odometry; cameras are optional.",
              "Зрение может помочь локализации, но следованию по пути прежде всего нужна хорошая одометрия; камеры необязательны.",
              "Көру локализацияға көмектесуі мүмкін, бірақ жол бойымен жүруге ең алдымен жақсы одометрия керек; камералар міндетті емес.",
            ),
          },
          {
            text: t("Nothing; the library handles everything.", "Ничего, библиотека всё сделает сама.", "Ештеңе, кітапхана бәрін өзі істейді."),
            why: t(
              "The library needs your robot's measured constants and working sensors; it cannot tune itself to hardware it cannot see.",
              "Библиотеке нужны измеренные константы вашего робота и работающие датчики; сама подстроиться под невидимое ей железо она не может.",
              "Кітапханаға роботыңыздың өлшенген тұрақтылары мен жұмыс істейтін датчиктер керек; ол өзі көрмейтін жабдыққа өздігінен бейімделе алмайды.",
            ),
          },
        ],
      },
    ],
    docs: [
      FTC_DOCS,
      FTC_SDK,
      { label: "Learn Road Runner (community)", href: "https://learnroadrunner.com/" },
      { label: "Road Runner on GitHub (community)", href: "https://github.com/acmerobotics/road-runner" },
    ],
    related: { guides: ["mecanum-rover"] },
  },
];
