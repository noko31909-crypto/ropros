import type { FtcLesson, L } from "./types";

/**
 * FTC Academy, Level 4: FTC Mechanical Engineering.
 * Every number in a worked example is an example value, stated as such in the text. Check your own parts' datasheets.
 */
const t = (en: string, ru: string, kk: string): L => ({ en, ru, kk });

const MECANUM_DIAGRAM = [
  "              FRONT",
  "   +----------------------+",
  "   | [\\\\\\]          [///] |",
  "   |   FL              FR |",
  "   |                      |",
  "   |   BL              BR |",
  "   | [///]          [\\\\\\] |",
  "   +----------------------+",
  "   rollers seen from ABOVE form an X",
  "",
  "   FL = y + x + rx     FR = y - x - rx",
  "   BL = y - x + rx     BR = y + x - rx",
  "   divide all four by max(|y|+|x|+|rx|, 1)",
].join("\n");

const MECANUM_CODE = `package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorSimple;

@TeleOp(name = "Mecanum Drive (example)")
public class MecanumDriveExample extends LinearOpMode {
    @Override
    public void runOpMode() {
        DcMotor fl = hardwareMap.get(DcMotor.class, "frontLeft");
        DcMotor bl = hardwareMap.get(DcMotor.class, "backLeft");
        DcMotor fr = hardwareMap.get(DcMotor.class, "frontRight");
        DcMotor br = hardwareMap.get(DcMotor.class, "backRight");
        // Which side needs REVERSE depends on your motors and gearing: test with the wheels off the ground.
        fl.setDirection(DcMotorSimple.Direction.REVERSE);
        bl.setDirection(DcMotorSimple.Direction.REVERSE);

        waitForStart();
        while (opModeIsActive()) {
            double y = -gamepad1.left_stick_y; // pushing the stick forward gives a negative value
            double x = gamepad1.left_stick_x;  // strafe
            double rx = gamepad1.right_stick_x; // turn
            double d = Math.max(Math.abs(y) + Math.abs(x) + Math.abs(rx), 1.0);
            fl.setPower((y + x + rx) / d);
            bl.setPower((y - x + rx) / d);
            fr.setPower((y - x - rx) / d);
            br.setPower((y + x - rx) / d);
            telemetry.addData("y / x / rx", "%.2f / %.2f / %.2f", y, x, rx);
            telemetry.update();
        }
    }
}
`;

const ARM_DIAGRAM = [
  "   pivot                 load (mass m)",
  "     O=====================[###]",
  "     |<-------- L -------->|",
  "                            |",
  "                            v  F = m * g",
  "",
  "   arm horizontal:  torque = m * g * L      (largest)",
  "   arm at angle a:  torque = m * g * L * cos(a)",
  "   arm vertical:    torque = 0",
].join("\n");

const LIFT_CODE = `package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;

@TeleOp(name = "Lift Soft Limits (example)")
public class LiftSoftLimitsExample extends LinearOpMode {
    // Example limits in encoder ticks. Measure your own lift and leave a margin before the hard stop.
    static final int MIN_TICKS = 0;
    static final int MAX_TICKS = 2000;

    @Override
    public void runOpMode() {
        DcMotor lift = hardwareMap.get(DcMotor.class, "lift");
        // Start every OpMode with the lift fully down: this reset makes that position zero.
        lift.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
        lift.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER); // the encoder is still counted
        lift.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);

        waitForStart();
        while (opModeIsActive()) {
            double power = -gamepad2.left_stick_y; // stick forward = up (check your motor direction)
            int pos = lift.getCurrentPosition();
            if (pos >= MAX_TICKS && power > 0) power = 0; // soft stop at the top
            if (pos <= MIN_TICKS && power < 0) power = 0; // soft stop at the bottom
            lift.setPower(power);
            telemetry.addData("lift ticks", pos);
            telemetry.addData("lift power", "%.2f", power);
            telemetry.update();
        }
    }
}
`;

export const LEVEL_4: FtcLesson[] = [
  // ───────────────────────────── 1. Drivetrains ─────────────────────────────
  {
    id: "l4-drivetrains",
    level: 4,
    title: t("Drivetrains: tank, mecanum and the trade-offs", "Шасси: танковое, меканум и компромиссы", "Шасси: танктік, меканум және ымыралар"),
    summary: t(
      "Compare the common FTC drivetrains and learn how a mecanum drive mixes forward, strafe and turn into four wheel powers.",
      "Сравните распространённые в FTC шасси и узнайте, как меканум-шасси смешивает движение вперёд, вбок и поворот в мощности четырёх колёс.",
      "FTC-дағы кең таралған шассилерді салыстырып, меканум шассиі алға, бүйірге жүру мен бұрылысты төрт доңғалақтың қуатына қалай араластыратынын үйреніңіз.",
    ),
    minutes: 35,
    objectives: [
      t("Describe tank (skid-steer) and mecanum drivetrains and when each makes sense.", "Описать танковое (skid-steer) и меканум-шасси и понять, когда какое уместно.", "Танктік (skid-steer) және меканум шассиін сипаттап, қайсысы қашан орынды екенін түсіну."),
      t("Check that mecanum wheels are mounted in an X pattern when viewed from above.", "Проверить, что меканум-колёса стоят буквой X, если смотреть сверху.", "Меканум доңғалақтары жоғарыдан қарағанда X пішінін құрайтынын тексеру."),
      t("Write the mecanum power-mixing formula and explain why the result is normalised.", "Записать формулу смешивания мощностей для меканума и объяснить, зачем результат нормировать.", "Меканум үшін қуатты араластыру формуласын жазып, нәтижені неге нормалау керектігін түсіндіру."),
    ],
    body: [
      t(
        "A drivetrain is the part of the robot that moves it around the field. In FTC the two most common choices are a tank drive (also called skid steer or differential drive) and a mecanum drive. In a tank drive the left wheels and right wheels are driven as two groups: both sides forward moves straight, opposite directions turns on the spot. It cannot move sideways. Swerve drives, where every wheel module steers, exist but are rare in FTC because they need many motors or servos, more code and more maintenance.",
        "Шасси (drivetrain) — та часть робота, которая перемещает его по полю. В FTC чаще всего выбирают танковое шасси (его ещё называют skid steer или дифференциальным) и меканум. В танковом шасси левые и правые колёса работают двумя группами: обе стороны вперёд — робот едет прямо, в разные стороны — разворачивается на месте. Боком такое шасси ехать не может. Swerve-шасси, где каждый модуль колеса поворачивается, существуют, но в FTC встречаются редко: им нужно много моторов или сервоприводов, больше кода и обслуживания.",
        "Шасси (drivetrain) — роботты алаң бойымен қозғайтын бөлік. FTC-да көбіне танктік шассиді (оны skid steer немесе дифференциалдық деп те атайды) және меканумды таңдайды. Танктік шассиде сол және оң доңғалақтар екі топ болып жұмыс істейді: екі жақ та алға айналса — робот тура жүреді, қарама-қарсы айналса — орнында бұрылады. Бүйірге жүре алмайды. Әр доңғалақ модулі бұрылатын swerve шассиі бар, бірақ FTC-да сирек кездеседі: оған көп мотор не серво, көбірек код және күтім қажет.",
      ),
      t(
        "Trade-offs matter more than the name. A tank drive with plain or traction wheels has the most grip, so it pushes hardest and is the simplest to build and program. A mecanum drive can strafe (move sideways) and combine moves, which helps line up with field elements quickly, but its rollers have less grip, so it pushes less hard and is easier to push sideways. Mecanum wheels also cost more and need a flat, rigid frame so all four wheels touch the field. A common approach: choose mecanum when precise positioning matters most, and tank when pushing and simplicity matter most.",
        "Компромиссы важнее названия. Танковое шасси с обычными или тяговыми колёсами имеет наибольшее сцепление, поэтому сильнее толкает, его проще всего собрать и запрограммировать. Меканум умеет ехать боком (strafe) и совмещать движения, что помогает быстро выровняться у элементов поля, но у роликов меньше сцепление: робот слабее толкает и его легче сдвинуть вбок. Меканум-колёса дороже и требуют ровной жёсткой рамы, чтобы все четыре колеса касались поля. Распространённый подход: меканум, когда важнее всего точное позиционирование, танковое — когда важнее толкание и простота.",
        "Атауынан гөрі ымыралар маңыздырақ. Қарапайым немесе тартқыш доңғалақтары бар танктік шассидің ілінісуі ең жоғары, сондықтан ол қаттырақ итереді, жинау мен бағдарламалау да оңай. Меканум бүйірге жүре (strafe) және қозғалыстарды біріктіре алады, бұл алаң элементтеріне тез түзелуге көмектеседі, бірақ роликтердің ілінісуі аз: робот әлсіз итереді және оны бүйірден итеріп жіберу оңай. Меканум доңғалақтары қымбатырақ және төрт доңғалақ та алаңға тиіп тұруы үшін тегіс, қатты рама керек. Кең тараған тәсіл: дәл орналасу маңызды болса — меканум, итеру мен қарапайымдылық маңызды болса — танктік.",
      ),
      t(
        "Each mecanum wheel has rollers mounted at about 45 degrees. When the wheel spins, the floor pushes back along the roller's axis, so each wheel produces a diagonal force. With four wheels mounted correctly, looking down on the robot from above, the rollers form an X. Mount them the other way (an O from above) and the forces cancel badly: the robot drives forward but will not strafe properly. If your robot moves diagonally or turns when you ask it to strafe, check the roller pattern first.",
        "У каждого меканум-колеса ролики стоят примерно под 45 градусов. Когда колесо вращается, пол отталкивает его вдоль оси ролика, поэтому каждое колесо создаёт диагональную силу. Если четыре колеса установлены правильно, то при взгляде на робота сверху ролики образуют букву X. Поставьте их наоборот (O сверху) — и силы складываются неправильно: робот едет вперёд, но нормально боком не едет. Если робот при команде strafe едет по диагонали или поворачивается, сначала проверьте расположение роликов.",
        "Әр меканум доңғалағының роликтері шамамен 45 градус бұрышпен орнатылған. Доңғалақ айналғанда еден оны ролик осі бойымен кері итереді, сондықтан әр доңғалақ диагональ күш тудырады. Төрт доңғалақ дұрыс орнатылса, роботқа жоғарыдан қарағанда роликтер X әрпін құрайды. Керісінше орнатсаңыз (жоғарыдан O), күштер дұрыс қосылмайды: робот алға жүреді, бірақ бүйірге дұрыс жүрмейді. Strafe командасында робот диагональ бойымен жүрсе немесе бұрылса, алдымен роликтердің орналасуын тексеріңіз.",
      ),
      t(
        "To drive a mecanum robot you mix three driver inputs: y (forward), x (strafe) and rx (turn). A widely used mix is: front-left = y + x + rx, back-left = y − x + rx, front-right = y − x − rx, back-right = y + x − rx. If the driver pushes forward and sideways at full stick, a wheel could be asked for 2.0 or more, but motor power is limited to −1..1. Clipping each value separately would change the direction of travel, so instead divide all four by the same number, max(|y| + |x| + |rx|, 1). That keeps the ratios, and therefore the direction, correct. Some teams also multiply x by a small factor such as 1.1 to counter imperfect strafing; tune it on your own robot.",
        "Чтобы управлять меканумом, смешивают три входа водителя: y (вперёд), x (вбок) и rx (поворот). Распространённая формула: передний левый = y + x + rx, задний левый = y − x + rx, передний правый = y − x − rx, задний правый = y + x − rx. Если водитель до упора толкает стик вперёд и вбок, колесу может достаться 2,0 и больше, а мощность мотора ограничена диапазоном −1..1. Если обрезать каждое значение отдельно, изменится направление движения, поэтому все четыре делят на одно и то же число max(|y| + |x| + |rx|, 1). Так сохраняются соотношения, а значит и направление. Некоторые команды ещё умножают x на небольшой коэффициент, например 1,1, чтобы компенсировать неидеальное движение боком; подбирайте его на своём роботе.",
        "Меканумды басқару үшін жүргізушінің үш кірісін араластырады: y (алға), x (бүйірге) және rx (бұрылыс). Кең тараған формула: алдыңғы сол = y + x + rx, артқы сол = y − x + rx, алдыңғы оң = y − x − rx, артқы оң = y + x − rx. Жүргізуші стикті толық алға және бүйірге итерсе, доңғалаққа 2,0 не одан көп мән келуі мүмкін, ал мотор қуаты −1..1 аралығымен шектелген. Әр мәнді бөлек қысқартсаңыз, қозғалыс бағыты өзгереді, сондықтан төртеуін де бір санға бөледі: max(|y| + |x| + |rx|, 1). Сонда арақатынас, демек бағыт та сақталады. Кейбір командалар бүйірге жүрудің кемшілігін өтеу үшін x-ті шағын коэффициентке, мысалы 1,1-ге көбейтеді; оны өз роботыңызда баптаңыз.",
      ),
      t(
        "You can practise the ideas before you touch FTC hardware. The RoPros mecanum rover and four-wheel-drive rover guides use Arduino-class boards, which are good for learning but are not legal robot controllers on an FTC competition robot; competition robots use the REV Control Hub and the FTC SDK, as in the example code here. The code example is reviewed against the FTC SDK API but has not been run on a robot by RoPros, so test it with the wheels off the ground first.",
        "Идеи можно отработать ещё до FTC-железа. Гайды RoPros про меканум-ровер и полноприводный ровер используют платы класса Arduino: они хороши для обучения, но не допускаются как контроллер робота на соревнованиях FTC; соревновательные роботы используют REV Control Hub и FTC SDK, как в примере кода здесь. Код проверен по API FTC SDK, но RoPros не запускал его на роботе, поэтому сначала тестируйте с поднятыми над полом колёсами.",
        "Бұл идеяларды FTC жабдығына дейін-ақ жаттықтыруға болады. RoPros-тың меканум ровер және толық жетекті ровер нұсқаулықтары Arduino класындағы платаларды қолданады: олар оқуға жақсы, бірақ FTC жарысындағы роботта контроллер ретінде рұқсат етілмейді; жарыс роботтары мұндағы код үлгісіндегідей REV Control Hub пен FTC SDK қолданады. Код FTC SDK API бойынша тексерілген, бірақ RoPros оны роботта іске қоспаған, сондықтан алдымен доңғалақтарды еденнен көтеріп сынаңыз.",
      ),
    ],
    code: { lang: "java", source: MECANUM_CODE, status: "reviewed", sdk: "FTC SDK 12.0" },
    diagram: MECANUM_DIAGRAM,
    mistakes: [
      t("Mounting the mecanum wheels so the rollers form an O from above: the robot drives forward but will not strafe straight.", "Ставить меканум-колёса так, что ролики сверху образуют O: робот едет вперёд, но ровно боком не едет.", "Меканум доңғалақтарын роликтер жоғарыдан O құрайтындай орнату: робот алға жүреді, бірақ бүйірге тура жүрмейді."),
      t("Clipping each wheel power to 1 separately instead of dividing all four by the same number, which bends the direction of travel.", "Обрезать мощность каждого колеса до 1 по отдельности вместо деления всех четырёх на одно число — направление движения искажается.", "Төрт мәнді бір санға бөлудің орнына әр доңғалақ қуатын 1-ге дейін бөлек қысқарту — қозғалыс бағыты бұрмаланады."),
      t("Building mecanum on a frame that twists, so one wheel lifts off the floor and the robot drifts.", "Ставить меканум на раму, которая скручивается: одно колесо отрывается от пола и робот уводит в сторону.", "Меканумды бұралатын рамаға орнату: бір доңғалақ еденнен көтеріліп, робот бір жаққа ауытқиды."),
    ],
    exercise: t(
      "On paper, compute the four wheel powers for (a) y = 1, x = 0, rx = 0, (b) y = 0, x = 1, rx = 0 and (c) y = 1, x = 1, rx = 0, including normalisation. Then sketch your planned drivetrain from above and mark the roller direction on each wheel.",
      "На бумаге посчитайте мощности четырёх колёс для (a) y = 1, x = 0, rx = 0, (b) y = 0, x = 1, rx = 0 и (c) y = 1, x = 1, rx = 0, с нормировкой. Затем нарисуйте задуманное шасси сверху и отметьте направление роликов на каждом колесе.",
      "Қағазда төрт доңғалақтың қуатын нормалаумен есептеңіз: (a) y = 1, x = 0, rx = 0, (b) y = 0, x = 1, rx = 0 және (c) y = 1, x = 1, rx = 0. Содан кейін жоспарлаған шассиіңізді жоғарыдан салып, әр доңғалақтағы роликтің бағытын белгілеңіз.",
    ),
    expected: t(
      "(a) all four wheels 1.0. (b) FL 1, BL −1, FR −1, BR 1. (c) before normalising FL 2, BL 0, FR 0, BR 2; the divisor is 2, so FL 1, BL 0, FR 0, BR 1, a diagonal move. Your sketch shows the rollers forming an X from above.",
      "(a) все четыре колеса 1,0. (b) FL 1, BL −1, FR −1, BR 1. (c) до нормировки FL 2, BL 0, FR 0, BR 2; делитель 2, значит FL 1, BL 0, FR 0, BR 1 — движение по диагонали. На рисунке ролики сверху образуют X.",
      "(a) төрт доңғалақ та 1,0. (b) FL 1, BL −1, FR −1, BR 1. (c) нормалауға дейін FL 2, BL 0, FR 0, BR 2; бөлгіш 2, яғни FL 1, BL 0, FR 0, BR 1 — диагональ бойымен қозғалыс. Сызбаңызда роликтер жоғарыдан X құрайды.",
    ),
    questions: [
      {
        id: "l4-drivetrains-q1",
        prompt: t("Which drivetrain usually pushes hardest for the same motors?", "Какое шасси обычно толкает сильнее при тех же моторах?", "Бірдей моторлармен қай шасси әдетте қаттырақ итереді?"),
        options: [
          { text: t("Tank drive with traction wheels", "Танковое с тяговыми колёсами", "Тартқыш доңғалақты танктік"), ok: true, why: t("Solid traction wheels have the most grip, so more motor torque becomes pushing force before the wheels slip.", "Цельные тяговые колёса имеют наибольшее сцепление, поэтому больше момента мотора превращается в толкающую силу до проскальзывания.", "Тұтас тартқыш доңғалақтардың ілінісуі ең жоғары, сондықтан тайғанағанға дейін мотор моментінің көбі итеру күшіне айналады.") },
          { text: t("Mecanum drive", "Меканум", "Меканум"), why: t("Mecanum rollers grip less and part of each wheel's force acts sideways, so it pushes less hard.", "Ролики меканума держат хуже, а часть силы каждого колеса направлена вбок, поэтому толкает он слабее.", "Меканум роликтері нашар ұстайды және әр доңғалақ күшінің бір бөлігі бүйірге бағытталған, сондықтан ол әлсіз итереді.") },
          { text: t("It is always the same: only the motors matter", "Всегда одинаково: важны только моторы", "Әрқашан бірдей: тек моторлар маңызды"), why: t("Pushing force is limited by traction as well as torque; wheels with less grip slip sooner.", "Толкающую силу ограничивает не только момент, но и сцепление: колёса с меньшим сцеплением раньше проскальзывают.", "Итеру күшін момент қана емес, ілінісу де шектейді: ілінісуі аз доңғалақтар ертерек тайғанайды.") },
        ],
      },
      {
        id: "l4-drivetrains-q2",
        prompt: t("Your mecanum robot drives forward fine but drifts diagonally when told to strafe. What do you check first?", "Меканум-робот нормально едет вперёд, но при strafe уходит по диагонали. Что проверить в первую очередь?", "Меканум робот алға жақсы жүреді, бірақ strafe кезінде диагональ бойымен кетеді. Алдымен нені тексересіз?"),
        options: [
          { text: t("That the rollers form an X seen from above", "Что ролики сверху образуют X", "Роликтер жоғарыдан X құрайтынын"), ok: true, why: t("Wrongly mounted wheels still drive forward but their sideways forces no longer combine correctly.", "Неправильно поставленные колёса всё равно едут вперёд, но их боковые силы больше не складываются правильно.", "Қате орнатылған доңғалақтар бәрібір алға жүреді, бірақ олардың бүйірлік күштері енді дұрыс қосылмайды.") },
          { text: t("The battery voltage only", "Только напряжение аккумулятора", "Тек аккумулятор кернеуін"), why: t("Low voltage makes everything slower but does not turn a strafe into a diagonal.", "Низкое напряжение замедляет всё, но не превращает движение боком в диагональ.", "Төмен кернеу бәрін баяулатады, бірақ бүйірге жүруді диагональға айналдырмайды.") },
          { text: t("Increase rx so the robot turns less", "Увеличить rx, чтобы робот меньше поворачивал", "Робот азырақ бұрылуы үшін rx-ті арттыру"), why: t("rx is the turn input; adding it makes the robot turn, it does not fix a mechanical cause.", "rx — это вход поворота; его увеличение заставит робота поворачивать, а механическую причину не исправит.", "rx — бұрылыс кірісі; оны арттыру роботты бұрады, механикалық себепті түзетпейді.") },
        ],
      },
      {
        id: "l4-drivetrains-q3",
        prompt: t("With y = 1, x = 1, rx = 0, front-left would be 2. What is the right fix?", "При y = 1, x = 1, rx = 0 передний левый получает 2. Как правильно?", "y = 1, x = 1, rx = 0 болғанда алдыңғы сол 2 алады. Дұрыс шешім қандай?"),
        options: [
          { text: t("Divide all four powers by the same denominator", "Разделить все четыре мощности на один знаменатель", "Төрт қуатты да бір бөлгішке бөлу"), ok: true, why: t("Dividing every wheel by the same number keeps their ratios, so the robot still moves in the requested direction.", "Деление всех колёс на одно число сохраняет их соотношения, и робот едет в заданном направлении.", "Барлық доңғалақты бір санға бөлу арақатынасты сақтайды, сондықтан робот берілген бағытта жүреді.") },
          { text: t("Clip front-left to 1 and leave the others", "Обрезать передний левый до 1, остальные не трогать", "Алдыңғы солды 1-ге дейін қысқартып, қалғандарын қалдыру"), why: t("Clipping one wheel changes the ratios between wheels, which bends the path.", "Обрезка одного колеса меняет соотношение между колёсами, и траектория искривляется.", "Бір доңғалақты қысқарту доңғалақтар арасындағы арақатынасты өзгертеді, траектория қисаяды.") },
          { text: t("Nothing: the SDK accepts powers above 1", "Ничего: SDK принимает мощность больше 1", "Ештеңе: SDK 1-ден үлкен қуатты қабылдайды"), why: t("Motor power is limited to the range −1 to 1; you cannot get more than full power by asking for 2.", "Мощность мотора ограничена диапазоном от −1 до 1; запрос 2 не даст больше полной мощности.", "Мотор қуаты −1-ден 1-ге дейінгі аралықпен шектелген; 2 сұрау толық қуаттан артық бермейді.") },
        ],
      },
    ],
    docs: [
      { label: "FTC Docs", href: "https://ftc-docs.firstinspires.org/", official: true },
      { label: "Game Manual 0 (community FTC guide)", href: "https://gm0.org/" },
      { label: "goBILDA", href: "https://www.gobilda.com/" },
      { label: "REV Robotics documentation", href: "https://docs.revrobotics.com/" },
    ],
    related: { lab: ["motors"], guides: ["mecanum-rover", "four-wheel-drive-rover"] },
  },

  // ───────────────────────────── 2. Gears and torque ─────────────────────────────
  {
    id: "l4-gears-torque",
    level: 4,
    title: t("Gear ratios, torque and speed", "Передаточные числа, крутящий момент и скорость", "Беріліс қатынасы, айналу моменті және жылдамдық"),
    summary: t(
      "Use torque = force × radius and power = torque × angular speed to see why a gear ratio trades speed for torque, and why stalling a motor is costly.",
      "С помощью формул момент = сила × радиус и мощность = момент × угловая скорость поймите, почему передача меняет скорость на момент и чем опасен застой мотора.",
      "Момент = күш × радиус және қуат = момент × бұрыштық жылдамдық формулалары арқылы беріліс неге жылдамдықты моментке айырбастайтынын және моторды тоқтатып қоюдың неге қауіпті екенін түсініңіз.",
    ),
    minutes: 35,
    objectives: [
      t("Calculate output speed and torque for a single and a compound gear ratio, including an efficiency assumption.", "Рассчитать выходную скорость и момент для простой и составной передачи с учётом допущения о КПД.", "ПӘК туралы болжамды ескере отырып, қарапайым және құрама беріліс үшін шығыс жылдамдық пен моментті есептеу."),
      t("Convert wheel torque into force at the floor using the wheel radius.", "Перевести момент на колесе в силу на полу через радиус колеса.", "Доңғалақ радиусы арқылы доңғалақтағы моментті еденге түсетін күшке айналдыру."),
      t("Explain stall torque, stall current and why a stalled motor heats up.", "Объяснить пусковой (стопорный) момент, ток застоя и почему застопоренный мотор греется.", "Тоқтау моментін, тоқтау тогын және тоқтап қалған мотордың неге қызатынын түсіндіру."),
    ],
    body: [
      t(
        "Torque is a turning force: torque = force × radius. A force of 10 N on a 0.05 m lever gives 0.5 N·m. Read it the other way to find the force a wheel pushes the floor with: force = torque ÷ radius. So the same motor torque gives more pushing force through a small wheel and less through a large one. Mechanical power is torque × angular speed, with angular speed in radians per second (rad/s = RPM × 2π ÷ 60).",
        "Крутящий момент — это вращающее усилие: момент = сила × радиус. Сила 10 Н на рычаге 0,05 м даёт 0,5 Н·м. В обратную сторону так находят силу, с которой колесо толкает пол: сила = момент ÷ радиус. Значит, тот же момент мотора даёт большую толкающую силу через маленькое колесо и меньшую через большое. Механическая мощность = момент × угловая скорость, где угловая скорость в радианах в секунду (рад/с = об/мин × 2π ÷ 60).",
        "Айналу моменті — бұраушы күш: момент = күш × радиус. 0,05 м иінге түскен 10 Н күш 0,5 Н·м береді. Кері жағынан доңғалақ еденді қандай күшпен итеретінін табады: күш = момент ÷ радиус. Демек мотордың бірдей моменті кіші доңғалақ арқылы үлкенірек, ал үлкен доңғалақ арқылы кішірек итеру күшін береді. Механикалық қуат = момент × бұрыштық жылдамдық, бұрыштық жылдамдық радиан/секундпен (рад/с = айн/мин × 2π ÷ 60).",
      ),
      t(
        "A gear reduction multiplies torque and divides speed by the same ratio, minus losses. Worked example with example values: a motor rated 312 RPM at its output shaft drives a 20-tooth gear that meshes with a 40-tooth gear. The ratio is 40 ÷ 20 = 2:1, so the output turns at 312 ÷ 2 = 156 RPM. If the motor delivers 1.0 N·m at some load point, the output gives about 2 × 1.0 = 2.0 N·m in an ideal world; assuming, as an example, 90% efficiency for one gear stage, about 1.8 N·m. Gearing never creates power: output power is always a little less than input power.",
        "Понижающая передача умножает момент и делит скорость на одно и то же число, за вычетом потерь. Пример с условными значениями: мотор с номиналом 312 об/мин на выходном валу вращает шестерню на 20 зубьев, которая сцеплена с шестернёй на 40 зубьев. Передаточное число 40 ÷ 20 = 2:1, значит выход вращается со скоростью 312 ÷ 2 = 156 об/мин. Если мотор в какой-то рабочей точке даёт 1,0 Н·м, на выходе в идеале будет 2 × 1,0 = 2,0 Н·м; если для примера принять КПД одной ступени 90%, около 1,8 Н·м. Передача никогда не создаёт мощность: на выходе её всегда немного меньше, чем на входе.",
        "Төмендеткіш беріліс моментті көбейтіп, жылдамдықты сол санға бөледі, шығындарды есептемегенде. Шартты мәндермен мысал: шығыс білігінде 312 айн/мин деп көрсетілген мотор 20 тісті тісті доңғалақты айналдырады, ол 40 тісті доңғалақпен ілініскен. Беріліс қатынасы 40 ÷ 20 = 2:1, яғни шығыс 312 ÷ 2 = 156 айн/мин жылдамдықпен айналады. Егер мотор белгілі бір жұмыс нүктесінде 1,0 Н·м берсе, шығыста идеалда 2 × 1,0 = 2,0 Н·м болады; мысал үшін бір сатының ПӘК-ін 90% деп алсақ, шамамен 1,8 Н·м. Беріліс ешқашан қуат жасамайды: шығыстағы қуат әрқашан кірістегіден сәл аз.",
      ),
      t(
        "Compound ratios multiply. If a 2:1 stage drives a 3:1 stage, the total is 2 × 3 = 6:1: the output is six times slower and, before losses, six times stronger; with an example 90% per stage the torque factor becomes about 6 × 0.9 × 0.9 ≈ 4.9. Sprockets with chain and pulleys with belts work exactly like gears: the ratio is driven teeth ÷ driving teeth. A belt or chain is useful for moving power over a distance, for example from a motor in the frame to a wheel or an arm joint, and it keeps both shafts turning the same direction, unlike two meshed gears.",
        "Составные передачи перемножаются. Если ступень 2:1 вращает ступень 3:1, итог 2 × 3 = 6:1: выход в шесть раз медленнее и, без учёта потерь, в шесть раз сильнее; при условном КПД 90% на ступень множитель момента около 6 × 0,9 × 0,9 ≈ 4,9. Звёздочки с цепью и шкивы с ремнём работают так же, как шестерни: передаточное число = зубья ведомой ÷ зубья ведущей. Ремень или цепь удобны, чтобы передать мощность на расстояние, например от мотора в раме к колесу или шарниру руки, и при этом оба вала вращаются в одну сторону, в отличие от двух сцепленных шестерён.",
        "Құрама берілістер көбейтіледі. 2:1 сатысы 3:1 сатысын айналдырса, жалпы қатынас 2 × 3 = 6:1: шығыс алты есе баяу және шығынсыз алты есе күшті; әр сатыға шартты 90% ПӘК алсақ, момент көбейткіші шамамен 6 × 0,9 × 0,9 ≈ 4,9. Шынжырлы жұлдызшалар мен белдікті шкивтер тісті доңғалақтар сияқты жұмыс істейді: беріліс қатынасы = жетектелетін тістер ÷ жетекші тістер. Белдік не шынжыр қуатты қашықтыққа беруге ыңғайлы, мысалы рамадағы мотордан доңғалаққа немесе қол топсасына, әрі ілініскен екі тісті доңғалақтан айырмашылығы, екі білік бір бағытта айналады.",
      ),
      t(
        "You cannot have top speed and maximum pushing torque from the same ratio. A DC motor has a free speed (no load, maximum RPM, almost no torque) and a stall torque (shaft held still, maximum torque, zero speed); between them speed falls roughly in a straight line as load rises. Its mechanical power is highest near the middle of that line. Gear a drivetrain too fast and it accelerates slowly and bogs down when pushed; gear it too slow and it pushes well but crosses the field slowly. Teams pick a ratio for the job, then check it with a calculation and a test.",
        "Нельзя получить и максимальную скорость, и максимальный толкающий момент от одной передачи. У мотора постоянного тока есть скорость холостого хода (без нагрузки, максимум оборотов, почти нет момента) и стопорный момент (вал удерживается, максимум момента, скорость ноль); между ними скорость падает примерно линейно с ростом нагрузки. Механическая мощность наибольшая примерно посередине. Слишком «быстрое» шасси медленно разгоняется и вязнет при толкании; слишком «медленное» хорошо толкает, но долго пересекает поле. Команды выбирают передачу под задачу, а потом проверяют её расчётом и тестом.",
        "Бір беріліспен ең жоғары жылдамдықты да, ең үлкен итеру моментін де алу мүмкін емес. Тұрақты ток моторының бос жүріс жылдамдығы (жүктемесіз, айналым ең көп, момент дерлік жоқ) және тоқтау моменті (білік ұсталып тұр, момент ең көп, жылдамдық нөл) бар; олардың арасында жүктеме өскен сайын жылдамдық шамамен түзу сызықпен төмендейді. Механикалық қуат шамамен ортасында ең жоғары. Тым «жылдам» шасси баяу үдейді және итергенде тұйықталып қалады; тым «баяу» шасси жақсы итереді, бірақ алаңнан баяу өтеді. Командалар беріліс қатынасын міндетке қарай таңдап, содан кейін есеппен және сынақпен тексереді.",
      ),
      t(
        "Current tracks torque: the harder a motor works, the more current it draws, and at stall it draws its maximum, the stall current from the datasheet. Holding a motor stalled, such as pushing a wall or lifting an arm against a hard stop, turns that current into heat in the motor and the wiring, drains the battery and can trip protection or damage parts. Design so that motors normally run well below stall, and use software limits so the code does not keep driving into a hard stop.",
        "Ток следует за моментом: чем тяжелее мотору, тем больше тока он потребляет, а при застое — максимальный, ток застоя из документации. Если долго держать мотор застопоренным, например толкая стену или прижимая руку к жёсткому упору, этот ток превращается в тепло в моторе и проводах, разряжает аккумулятор и может вызвать срабатывание защиты или повредить детали. Проектируйте так, чтобы моторы обычно работали далеко от застоя, и ставьте программные ограничения, чтобы код не продолжал давить в упор.",
        "Ток моментке ілеседі: моторға неғұрлым ауыр болса, соғұрлым көп ток тұтынады, ал тоқтап қалғанда — ең көп, құжаттамадағы тоқтау тогын. Моторды ұзақ тоқтатып ұстасаңыз, мысалы қабырғаны итергенде немесе қолды қатты тірекке басып тұрғанда, бұл ток мотор мен сымдарда жылуға айналады, аккумуляторды отырғызады және қорғаныстың іске қосылуына не бөлшектердің бүлінуіне әкелуі мүмкін. Моторлар әдетте тоқтау шегінен алыс жұмыс істейтіндей жобалаңыз және код тірекке баса бермеуі үшін бағдарламалық шектеулер қойыңыз.",
      ),
    ],
    mistakes: [
      t("Adding ratios of compound stages (2 + 3) instead of multiplying them (2 × 3).", "Складывать передаточные числа ступеней (2 + 3) вместо перемножения (2 × 3).", "Құрама сатылардың қатынастарын көбейтудің (2 × 3) орнына қосу (2 + 3)."),
      t("Assuming a gear ratio gives more torque and more speed at once; it trades one for the other.", "Считать, что передача даёт одновременно больше момента и больше скорости; она меняет одно на другое.", "Беріліс бір мезгілде көбірек момент те, жылдамдық та береді деп есептеу; ол біреуін екіншісіне айырбастайды."),
      t("Using RPM directly in power = torque × angular speed instead of converting to rad/s.", "Подставлять об/мин в формулу мощность = момент × угловая скорость без перевода в рад/с.", "Қуат = момент × бұрыштық жылдамдық формуласына айн/мин-ді рад/с-қа аудармай қою."),
    ],
    exercise: t(
      "Use the gear ratio calculator. Take, as example values, a motor rated 312 RPM at the output shaft giving 1.0 N·m at your working load, a 2:1 stage followed by a 3:1 stage, 90% efficiency per stage and a 0.048 m wheel radius. Find the output RPM, the output torque and the force at the floor. Then change the ratio to 1:1 and compare.",
      "Воспользуйтесь калькулятором передач. Возьмите условные значения: мотор 312 об/мин на выходном валу, 1,0 Н·м в рабочей точке, ступень 2:1, затем ступень 3:1, КПД 90% на ступень и радиус колеса 0,048 м. Найдите выходные обороты, выходной момент и силу на полу. Затем поменяйте передачу на 1:1 и сравните.",
      "Беріліс калькуляторын пайдаланыңыз. Шартты мәндерді алыңыз: шығыс білігінде 312 айн/мин мотор, жұмыс нүктесінде 1,0 Н·м, 2:1 сатысы, одан кейін 3:1 сатысы, әр сатыға 90% ПӘК және доңғалақ радиусы 0,048 м. Шығыс айналымын, шығыс моментін және едендегі күшті табыңыз. Содан кейін қатынасты 1:1-ге ауыстырып, салыстырыңыз.",
    ),
    expected: t(
      "Total ratio 6:1, output 312 ÷ 6 = 52 RPM, torque about 1.0 × 6 × 0.81 ≈ 4.9 N·m, force ≈ 4.9 ÷ 0.048 ≈ 101 N (before traction limits). At 1:1: 312 RPM, 1.0 N·m, about 21 N. You see that six times slower means roughly five times more force once losses are counted.",
      "Общее передаточное число 6:1, выход 312 ÷ 6 = 52 об/мин, момент около 1,0 × 6 × 0,81 ≈ 4,9 Н·м, сила ≈ 4,9 ÷ 0,048 ≈ 101 Н (без учёта ограничения по сцеплению). При 1:1: 312 об/мин, 1,0 Н·м, около 21 Н. Видно, что в шесть раз медленнее означает примерно в пять раз больше силы с учётом потерь.",
      "Жалпы қатынас 6:1, шығыс 312 ÷ 6 = 52 айн/мин, момент шамамен 1,0 × 6 × 0,81 ≈ 4,9 Н·м, күш ≈ 4,9 ÷ 0,048 ≈ 101 Н (ілінісу шегін есептемегенде). 1:1 кезінде: 312 айн/мин, 1,0 Н·м, шамамен 21 Н. Алты есе баяу болу шығындарды есептегенде шамамен бес есе көп күш беретінін көресіз.",
    ),
    questions: [
      {
        id: "l4-gears-torque-q1",
        prompt: t("A 20-tooth gear drives a 60-tooth gear. What happens at the output?", "Шестерня на 20 зубьев вращает шестерню на 60 зубьев. Что на выходе?", "20 тісті доңғалақ 60 тісті доңғалақты айналдырады. Шығыста не болады?"),
        options: [
          { text: t("3 times slower, up to 3 times more torque (minus losses)", "В 3 раза медленнее, до 3 раз больше момента (за вычетом потерь)", "3 есе баяу, моменті 3 есеге дейін көп (шығынды шегергенде)"), ok: true, why: t("The ratio is 60 ÷ 20 = 3:1; speed is divided by 3 and torque multiplied by 3, reduced by friction losses.", "Передаточное число 60 ÷ 20 = 3:1; скорость делится на 3, момент умножается на 3 и уменьшается потерями на трение.", "Қатынас 60 ÷ 20 = 3:1; жылдамдық 3-ке бөлінеді, момент 3-ке көбейіп, үйкеліс шығынымен азаяды.") },
          { text: t("3 times faster and 3 times more torque", "В 3 раза быстрее и в 3 раза больше момента", "3 есе жылдам әрі 3 есе көп момент"), why: t("That would create power from nothing; a gear ratio trades speed for torque.", "Это означало бы мощность из ничего; передача меняет скорость на момент.", "Бұл қуатты жоқтан жасау болар еді; беріліс жылдамдықты моментке айырбастайды.") },
          { text: t("3 times faster, 3 times less torque", "В 3 раза быстрее, в 3 раза меньше момента", "3 есе жылдам, моменті 3 есе аз"), why: t("That is what happens when the large gear drives the small one, the opposite of this setup.", "Так бывает, когда большая шестерня вращает маленькую, то есть наоборот.", "Бұл үлкен доңғалақ кішісін айналдырғанда болады, яғни керісінше.") },
        ],
      },
      {
        id: "l4-gears-torque-q2",
        prompt: t("Wheel torque is 2 N·m and the wheel radius is 0.05 m. What force can the wheel push the floor with, ignoring slip?", "Момент на колесе 2 Н·м, радиус колеса 0,05 м. С какой силой колесо толкает пол, если не учитывать проскальзывание?", "Доңғалақтағы момент 2 Н·м, доңғалақ радиусы 0,05 м. Тайғанауды есептемесек, доңғалақ еденді қандай күшпен итереді?"),
        options: [
          { text: t("40 N", "40 Н", "40 Н"), ok: true, why: t("Force = torque ÷ radius = 2 ÷ 0.05 = 40 N.", "Сила = момент ÷ радиус = 2 ÷ 0,05 = 40 Н.", "Күш = момент ÷ радиус = 2 ÷ 0,05 = 40 Н.") },
          { text: t("0.1 N", "0,1 Н", "0,1 Н"), why: t("That multiplies torque by radius; force is torque divided by radius.", "Это умножение момента на радиус; сила — это момент, делённый на радиус.", "Бұл моментті радиусқа көбейту; күш — радиусқа бөлінген момент.") },
          { text: t("2 N, the same as the torque", "2 Н, как и момент", "2 Н, моментпен бірдей"), why: t("Torque (N·m) and force (N) are different quantities; the radius links them.", "Момент (Н·м) и сила (Н) — разные величины, их связывает радиус.", "Момент (Н·м) мен күш (Н) — әртүрлі шамалар, оларды радиус байланыстырады.") },
        ],
      },
      {
        id: "l4-gears-torque-q3",
        prompt: t("Why is it bad to keep driving an arm into its hard stop?", "Почему плохо продолжать давить рукой в жёсткий упор?", "Қолды қатты тірекке баса беру неге жаман?"),
        options: [
          { text: t("The motor stalls, draws high current and heats up", "Мотор застопорен, потребляет большой ток и греется", "Мотор тоқтап қалады, көп ток тұтынып, қызады"), ok: true, why: t("At stall, current is at its maximum and all of the electrical power becomes heat instead of motion.", "При застое ток максимален, и вся электрическая мощность уходит в тепло, а не в движение.", "Тоқтау кезінде ток ең көп, бүкіл электр қуаты қозғалысқа емес, жылуға айналады.") },
          { text: t("It is fine because the motor is not turning, so it uses no power", "Нормально: мотор не вращается, значит не тратит энергию", "Бәрі дұрыс: мотор айналмайды, демек қуат жұмсамайды"), why: t("No motion means no mechanical output, but the motor still draws current, so the input power becomes heat.", "Нет движения — нет механической отдачи, но ток мотор всё равно потребляет, и мощность уходит в тепло.", "Қозғалыс жоқ — механикалық шығыс жоқ, бірақ мотор бәрібір ток тұтынады, қуат жылуға айналады.") },
          { text: t("It only matters for servos, not DC motors", "Это важно только для сервоприводов, не для моторов постоянного тока", "Бұл тек серволарға маңызды, тұрақты ток моторларына емес"), why: t("DC motors and servos both draw high current when stalled.", "И моторы постоянного тока, и сервоприводы при застое потребляют большой ток.", "Тұрақты ток моторлары да, серволар да тоқтап қалғанда көп ток тұтынады.") },
        ],
      },
    ],
    docs: [
      { label: "FTC Docs", href: "https://ftc-docs.firstinspires.org/", official: true },
      { label: "Game Manual 0 (community FTC guide)", href: "https://gm0.org/" },
      { label: "goBILDA (motor and gear specifications)", href: "https://www.gobilda.com/" },
      { label: "REV Robotics documentation", href: "https://docs.revrobotics.com/" },
    ],
    tool: "gear-ratio",
    related: { lab: ["motors"], guides: ["dc-motor-speed-controller", "four-wheel-drive-rover"] },
  },

  // ───────────────────────────── 3. Drive speed ─────────────────────────────
  {
    id: "l4-drive-speed",
    level: 4,
    title: t("Estimating drivetrain speed and travel time", "Оценка скорости шасси и времени в пути", "Шасси жылдамдығы мен жол уақытын бағалау"),
    summary: t(
      "Turn wheel RPM and diameter into metres per second, add honest assumptions for losses and acceleration, and estimate how long a trip across the field takes.",
      "Переведите обороты и диаметр колеса в метры в секунду, добавьте честные допущения о потерях и разгоне и оцените, сколько занимает поездка через поле.",
      "Доңғалақ айналымы мен диаметрін метр/секундқа айналдырып, шығындар мен үдеу туралы адал болжамдар қосыңыз және алаң арқылы жүру қанша уақыт алатынын бағалаңыз.",
    ),
    minutes: 30,
    objectives: [
      t("Compute theoretical linear speed from wheel RPM and diameter.", "Вычислить теоретическую линейную скорость по оборотам и диаметру колеса.", "Доңғалақ айналымы мен диаметрі бойынша теориялық сызықтық жылдамдықты есептеу."),
      t("Apply a stated derating assumption to get a realistic speed.", "Применить явно названное допущение о снижении скорости, чтобы получить реалистичную оценку.", "Нақты бағалау алу үшін анық аталған жылдамдықты төмендету болжамын қолдану."),
      t("Estimate travel time including acceleration, and explain how traction limits acceleration.", "Оценить время в пути с учётом разгона и объяснить, как сцепление ограничивает ускорение.", "Үдеуді ескеріп жол уақытын бағалау және ілінісу үдеуді қалай шектейтінін түсіндіру."),
    ],
    body: [
      t(
        "Each wheel revolution moves the robot one circumference, π × d. So theoretical speed = RPM ÷ 60 × π × d, with d in metres giving metres per second. Worked example with example values: a wheel turning at 312 RPM (a motor rated 312 RPM driving the wheel directly) with a 0.104 m diameter gives 312 ÷ 60 × π × 0.104 = 5.2 × 0.327 ≈ 1.70 m/s. This is the free-speed number, the fastest the wheel could turn with no load at all.",
        "Каждый оборот колеса перемещает робота на длину окружности π × d. Поэтому теоретическая скорость = об/мин ÷ 60 × π × d; если d в метрах, получаем метры в секунду. Пример с условными значениями: колесо вращается с 312 об/мин (мотор с номиналом 312 об/мин напрямую на колесе), диаметр 0,104 м: 312 ÷ 60 × π × 0,104 = 5,2 × 0,327 ≈ 1,70 м/с. Это скорость холостого хода — самое быстрое, как колесо могло бы крутиться совсем без нагрузки.",
        "Доңғалақтың әр айналымы роботты шеңбер ұзындығына, π × d-ге жылжытады. Сондықтан теориялық жылдамдық = айн/мин ÷ 60 × π × d; d метрмен болса, метр/секунд шығады. Шартты мәндермен мысал: доңғалақ 312 айн/мин айналады (312 айн/мин деп көрсетілген мотор доңғалаққа тікелей қосылған), диаметрі 0,104 м: 312 ÷ 60 × π × 0,104 = 5,2 × 0,327 ≈ 1,70 м/с. Бұл бос жүріс жылдамдығы — доңғалақ мүлде жүктемесіз айнала алатын ең жоғары жылдамдық.",
      ),
      t(
        "A real robot is slower. The motors carry the robot's weight through friction in bearings, gears and rollers, the battery voltage sags under load, and the code may not send full power. A common planning assumption is that a drivetrain reaches roughly 70 to 85% of the free speed; treat that as an assumption to check, not a fact. With 80% as the example derating: 1.70 × 0.8 ≈ 1.36 m/s. Mecanum strafing is slower again than driving forward because of roller slip, so measure it separately.",
        "Настоящий робот медленнее. Моторы везут вес робота через трение в подшипниках, шестернях и роликах, напряжение аккумулятора проседает под нагрузкой, а код может не подавать полную мощность. Распространённое допущение при планировании: шасси достигает примерно 70–85% скорости холостого хода; считайте это допущением, которое нужно проверить, а не фактом. С условным коэффициентом 80%: 1,70 × 0,8 ≈ 1,36 м/с. Меканум боком едет ещё медленнее, чем вперёд, из-за проскальзывания роликов, поэтому измеряйте это отдельно.",
        "Нақты робот баяуырақ. Моторлар робот салмағын подшипниктердегі, тісті доңғалақтардағы және роликтердегі үйкеліс арқылы тасиды, жүктеме кезінде аккумулятор кернеуі төмендейді, ал код толық қуат бермеуі мүмкін. Жоспарлаудағы кең тараған болжам: шасси бос жүріс жылдамдығының шамамен 70–85%-на жетеді; мұны факт емес, тексерілетін болжам деп қабылдаңыз. Шартты 80% коэффициентпен: 1,70 × 0,8 ≈ 1,36 м/с. Меканум роликтердің тайғанауына байланысты бүйірге алға қарағанда да баяу жүреді, сондықтан оны бөлек өлшеңіз.",
      ),
      t(
        "Distance ÷ speed gives a first time estimate, but the robot also has to speed up and slow down. Example: to cover 3.0 m at 1.36 m/s takes 3.0 ÷ 1.36 ≈ 2.2 s at constant speed. If, as an example, the robot reaches top speed in about 0.5 s and needs a similar time to stop, the trip takes roughly 2.7 s, because during those phases it averages about half its top speed. In recent seasons the FTC field has been about 3.6 m (12 ft) square; confirm the field size and layout in the current competition manual before planning autonomous routes.",
        "Расстояние ÷ скорость даёт первую оценку времени, но роботу ещё нужно разогнаться и затормозить. Пример: 3,0 м на 1,36 м/с с постоянной скоростью — это 3,0 ÷ 1,36 ≈ 2,2 с. Если, к примеру, робот выходит на максимальную скорость примерно за 0,5 с и столько же тормозит, поездка займёт около 2,7 с, потому что на этих участках его средняя скорость примерно вдвое ниже максимальной. В последние сезоны поле FTC было квадратом примерно 3,6 м (12 футов); перед планированием автономных маршрутов уточните размер и разметку поля в текущем регламенте.",
        "Қашықтық ÷ жылдамдық уақыттың алғашқы бағасын береді, бірақ робот үдеп, тежелуі де керек. Мысал: 3,0 м-ді 1,36 м/с тұрақты жылдамдықпен жүру — 3,0 ÷ 1,36 ≈ 2,2 с. Егер, мысалы, робот ең жоғары жылдамдыққа шамамен 0,5 с-та жетіп, сонша уақытта тоқтаса, жол шамамен 2,7 с алады, өйткені бұл кезеңдерде орташа жылдамдығы ең жоғарғысының жартысындай. Соңғы маусымдарда FTC алаңы шамамен 3,6 м (12 фут) шаршы болды; автономды маршруттарды жоспарламас бұрын алаң өлшемі мен белгілеуін ағымдағы регламенттен тексеріңіз.",
      ),
      t(
        "Acceleration is limited by traction as well as by motors. The most force the wheels can put on the floor before slipping is roughly the friction coefficient × the robot's weight on the driven wheels, so a = F ÷ m can never exceed that limit. If the wheels spin in place at the start, more motor torque will not help; smoother power ramps in code, better wheels or a different ratio will. Fast acceleration with a high centre of gravity can also tip the robot, which the design process lesson covers.",
        "Ускорение ограничено не только моторами, но и сцеплением. Наибольшая сила, которую колёса могут передать полу до проскальзывания, примерно равна коэффициенту трения × вес робота на ведущих колёсах, поэтому a = F ÷ m не может превысить этот предел. Если колёса на старте буксуют, больше момента не поможет; помогут плавный набор мощности в коде, другие колёса или другая передача. Резкий разгон при высоком центре тяжести ещё и может опрокинуть робота — об этом урок о процессе проектирования.",
        "Үдеуді моторлар ғана емес, ілінісу де шектейді. Доңғалақтар тайғанамай еденге бере алатын ең үлкен күш шамамен үйкеліс коэффициенті × жетекші доңғалақтардағы робот салмағына тең, сондықтан a = F ÷ m бұл шектен аса алмайды. Егер старт кезінде доңғалақтар орнында айналса, көбірек момент көмектеспейді; кодтағы қуатты бірқалыпты арттыру, басқа доңғалақтар немесе басқа беріліс көмектеседі. Ауырлық центрі биік болса, күрт үдеу роботты аударып та жіберуі мүмкін — бұл туралы жобалау процесі сабағында.",
      ),
      t(
        "Always close the loop with a measurement. Mark 3 m on the floor, drive it at full power several times, time it with a phone and compare with your estimate. If the robot is much slower than predicted, look for binding: a wheel that is hard to turn by hand, a bent shaft or a belt that is too tight. The difference between the estimate and the measurement is useful data for your engineering notebook.",
        "Всегда проверяйте расчёт измерением. Отметьте на полу 3 м, проедьте их на полной мощности несколько раз, засеките время телефоном и сравните с оценкой. Если робот намного медленнее расчёта, ищите заедание: колесо, которое туго крутится рукой, погнутый вал или перетянутый ремень. Разница между оценкой и измерением — полезные данные для инженерного журнала.",
        "Есепті әрқашан өлшеммен тексеріңіз. Еденде 3 м белгілеп, толық қуатпен бірнеше рет жүріп өтіңіз, телефонмен уақытты өлшеп, бағалаумен салыстырыңыз. Робот есептегеннен әлдеқайда баяу болса, кептелуді іздеңіз: қолмен ауыр айналатын доңғалақ, майысқан білік немесе тым қатты тартылған белдік. Бағалау мен өлшем арасындағы айырма инженерлік журналға пайдалы дерек.",
      ),
    ],
    mistakes: [
      t("Using the wheel radius instead of the diameter in π × d, which halves the answer.", "Подставлять радиус вместо диаметра в π × d — ответ получается вдвое меньше.", "π × d-ге диаметрдің орнына радиусты қою — жауап екі есе кіші шығады."),
      t("Treating free speed as the real robot speed and planning autonomous timing around it.", "Принимать скорость холостого хода за реальную скорость робота и строить на ней тайминг автономки.", "Бос жүріс жылдамдығын нақты робот жылдамдығы деп қабылдап, автономды тайминг соған құру."),
      t("Forgetting to convert RPM to revolutions per second (÷ 60) or millimetres to metres.", "Забывать переводить об/мин в об/с (÷ 60) или миллиметры в метры.", "Айн/мин-ді айн/с-қа (÷ 60) немесе миллиметрді метрге аударуды ұмыту."),
    ],
    exercise: t(
      "Use the drivetrain speed calculator with your robot's real numbers (or the example: 312 RPM at the wheel, 0.104 m wheel, 80% derating). Predict the time to drive 3 m. Then, if you have a robot, measure the time over 3 m three times and record the average next to the prediction.",
      "Воспользуйтесь калькулятором скорости шасси с реальными числами вашего робота (или с примером: 312 об/мин на колесе, колесо 0,104 м, коэффициент 80%). Спрогнозируйте время на 3 м. Если у вас есть робот, трижды измерьте время на 3 м и запишите среднее рядом с прогнозом.",
      "Шасси жылдамдығы калькуляторын роботыңыздың нақты сандарымен (немесе мысалмен: доңғалақта 312 айн/мин, доңғалақ 0,104 м, 80% коэффициент) пайдаланыңыз. 3 м-ге кететін уақытты болжаңыз. Роботыңыз болса, 3 м-дегі уақытты үш рет өлшеп, орташасын болжамның қасына жазыңыз.",
    ),
    expected: t(
      "With the example numbers: about 1.70 m/s theoretical, about 1.36 m/s derated, about 2.2 s at constant speed and roughly 2.5 to 3 s including acceleration. Your measured time is in the same range; if it is far off, you can name a likely cause.",
      "С условными числами: около 1,70 м/с теоретически, около 1,36 м/с с коэффициентом, около 2,2 с при постоянной скорости и примерно 2,5–3 с с разгоном. Измеренное время в том же диапазоне; если сильно отличается, вы можете назвать вероятную причину.",
      "Шартты сандармен: теориялық шамамен 1,70 м/с, коэффициентпен шамамен 1,36 м/с, тұрақты жылдамдықта шамамен 2,2 с және үдеуді қосқанда шамамен 2,5–3 с. Өлшенген уақыт сол аралықта; егер қатты ерекшеленсе, ықтимал себебін атай аласыз.",
    ),
    questions: [
      {
        id: "l4-drive-speed-q1",
        prompt: t("A wheel of 0.1 m diameter turns at 300 RPM. What is the theoretical speed?", "Колесо диаметром 0,1 м вращается с 300 об/мин. Какова теоретическая скорость?", "Диаметрі 0,1 м доңғалақ 300 айн/мин айналады. Теориялық жылдамдық қандай?"),
        options: [
          { text: t("About 1.57 m/s", "Около 1,57 м/с", "Шамамен 1,57 м/с"), ok: true, why: t("300 ÷ 60 = 5 rev/s, × π × 0.1 ≈ 0.314 m per rev, = 1.57 m/s.", "300 ÷ 60 = 5 об/с, × π × 0,1 ≈ 0,314 м за оборот, = 1,57 м/с.", "300 ÷ 60 = 5 айн/с, × π × 0,1 ≈ 0,314 м бір айналымға, = 1,57 м/с.") },
          { text: t("About 94 m/s", "Около 94 м/с", "Шамамен 94 м/с"), why: t("This forgets to divide RPM by 60, treating revolutions per minute as per second.", "Здесь забыли разделить об/мин на 60, считая обороты в минуту оборотами в секунду.", "Мұнда айн/мин-ді 60-қа бөлу ұмытылған, минуттағы айналымды секундтағыдай есептеген.") },
          { text: t("About 0.79 m/s", "Около 0,79 м/с", "Шамамен 0,79 м/с"), why: t("This uses the radius (0.05 m) instead of the diameter in π × d.", "Здесь в π × d подставлен радиус (0,05 м) вместо диаметра.", "Мұнда π × d-ге диаметрдің орнына радиус (0,05 м) қойылған.") },
        ],
      },
      {
        id: "l4-drive-speed-q2",
        prompt: t("Why apply a derating factor such as 80% to the calculated speed?", "Зачем применять к расчётной скорости коэффициент, например 80%?", "Есептелген жылдамдыққа неге 80% сияқты коэффициент қолданылады?"),
        options: [
          { text: t("Friction, load and battery sag make the real robot slower than free speed", "Трение, нагрузка и просадка аккумулятора делают реального робота медленнее холостого хода", "Үйкеліс, жүктеме және аккумулятор кернеуінің түсуі нақты роботты бос жүрістен баяу етеді"), ok: true, why: t("Free speed assumes no load; a loaded drivetrain runs lower on the motor's speed-torque line. The exact factor is an assumption to check.", "Холостой ход предполагает отсутствие нагрузки; нагруженное шасси работает ниже по характеристике мотора. Точный коэффициент — допущение, которое нужно проверить.", "Бос жүріс жүктеме жоқ деп болжайды; жүктелген шасси мотор сипаттамасында төменірек жұмыс істейді. Нақты коэффициент — тексерілетін болжам.") },
          { text: t("FTC rules require drivetrains to run at 80% power", "Правила FTC требуют, чтобы шасси работало на 80% мощности", "FTC ережелері шассидің 80% қуатпен жұмыс істеуін талап етеді"), why: t("There is no such rule; the factor is a planning assumption, not a regulation.", "Такого правила нет; коэффициент — допущение для планирования, а не регламент.", "Мұндай ереже жоқ; коэффициент — жоспарлау болжамы, ереже емес.") },
          { text: t("Because π is only approximately 3.14", "Потому что π лишь примерно 3,14", "Себебі π тек шамамен 3,14"), why: t("Rounding π changes the result by a tiny fraction, nowhere near 20%.", "Округление π меняет результат на ничтожную долю, далеко не на 20%.", "π-ді дөңгелектеу нәтижені өте аз шамаға өзгертеді, 20%-ға мүлдем жақын емес.") },
        ],
      },
      {
        id: "l4-drive-speed-q3",
        prompt: t("Your robot's wheels spin in place at the start of every sprint. What is the most likely limit?", "На старте каждого рывка колёса робота буксуют. Что, скорее всего, ограничивает?", "Әр серпілістің басында робот доңғалақтары орнында айналады. Ең ықтимал шектеу не?"),
        options: [
          { text: t("Traction: the wheels ask for more force than friction allows", "Сцепление: колёса требуют больше силы, чем позволяет трение", "Ілінісу: доңғалақтар үйкеліс рұқсат еткеннен көп күш талап етеді"), ok: true, why: t("Once wheel force exceeds friction × weight, the wheels slip; ramping power or better wheels helps.", "Когда сила на колесе превышает трение × вес, колёса проскальзывают; помогает плавный набор мощности или другие колёса.", "Доңғалақтағы күш үйкеліс × салмақтан асқанда доңғалақтар тайғанайды; қуатты бірқалыпты арттыру не басқа доңғалақтар көмектеседі.") },
          { text: t("The motors are too weak; add more torque", "Моторы слабые, нужно больше момента", "Моторлар әлсіз, көбірек момент керек"), why: t("Spinning wheels already have more torque than the floor can use; more torque spins them more.", "Буксующие колёса уже имеют больше момента, чем пол может принять; больше момента — сильнее буксуют.", "Орнында айналған доңғалақтардың моменті еден қабылдай алатыннан артық; көбірек момент — көбірек тайғанау.") },
          { text: t("The gear ratio is too slow", "Передача слишком «медленная»", "Беріліс тым «баяу»"), why: t("A slower ratio gives even more wheel torque, which makes slipping more likely, not less.", "«Медленная» передача даёт ещё больше момента на колесе, и проскальзывание становится вероятнее.", "«Баяу» беріліс доңғалаққа одан да көп момент береді, тайғанау ықтималдығы артады.") },
        ],
      },
    ],
    docs: [
      { label: "FTC Docs", href: "https://ftc-docs.firstinspires.org/", official: true },
      { label: "FTC Competition Manual", href: "https://ftc-resources.firstinspires.org/ftc/game/manual", official: true },
      { label: "Game Manual 0 (community FTC guide)", href: "https://gm0.org/" },
      { label: "goBILDA", href: "https://www.gobilda.com/" },
    ],
    tool: "drivetrain-speed",
    season: "2026-2027",
    related: { lab: ["motors"], guides: ["four-wheel-drive-rover", "mecanum-rover"] },
  },

  // ───────────────────────────── 4. Intakes and lifts ─────────────────────────────
  {
    id: "l4-intakes-lifts",
    level: 4,
    title: t("Intakes, slides, lifts and arms", "Захваты, слайды, подъёмники и руки", "Қармағыштар, слайдтар, көтергіштер және қолдар"),
    summary: t(
      "Learn the common FTC mechanisms for collecting and placing game elements, how much torque gravity demands, and how soft limits protect a lift.",
      "Изучите распространённые в FTC механизмы для сбора и размещения игровых элементов, какой момент требует гравитация и как программные упоры защищают подъёмник.",
      "Ойын элементтерін жинау мен орналастыруға арналған FTC-дағы кең тараған механизмдерді, гравитация қандай момент талап ететінін және бағдарламалық шектеулер көтергішті қалай қорғайтынын үйреніңіз.",
    ),
    minutes: 40,
    objectives: [
      t("Compare roller intakes, compliant wheels and claws.", "Сравнить роликовые захваты, податливые колёса и клешни.", "Роликті қармағыштарды, иілгіш доңғалақтарды және қысқыштарды салыстыру."),
      t("Explain cascade and continuous rigging for linear slides.", "Объяснить каскадную и непрерывную схемы тросовой системы линейных слайдов.", "Сызықтық слайдтардың каскадты және үздіксіз жіп жүйесін түсіндіру."),
      t("Calculate the gravity torque on an arm and the torque needed at a slide spool.", "Рассчитать момент от силы тяжести на руке и момент на барабане слайда.", "Қолға түсетін ауырлық моментін және слайд барабанындағы моментті есептеу."),
      t("Add software soft stops to a lift using the encoder.", "Добавить программные упоры подъёмника по энкодеру.", "Энкодер бойынша көтергішке бағдарламалық шектеулер қосу."),
    ],
    body: [
      t(
        "An intake collects game elements. Roller intakes spin a bar or wheels covered in flexible material to pull elements in, and they are forgiving when the driver is not perfectly lined up. Compliant wheels are soft wheels that squash around an element and grip it, so they tolerate size variation. Claws open and close, usually with a servo; they are slower but hold one element precisely and can release it exactly where you want. Which works best depends on the season's game elements, so prototype several before committing.",
        "Захват (intake) собирает игровые элементы. Роликовый захват вращает вал или колёса с гибким покрытием и затягивает элементы внутрь; он прощает неточное выравнивание водителем. Податливые (compliant) колёса — мягкие колёса, которые обжимают элемент и держат его, поэтому терпят разброс размеров. Клешня открывается и закрывается, обычно сервоприводом; она медленнее, но точно держит один элемент и отпускает его ровно там, где нужно. Что лучше — зависит от игровых элементов сезона, поэтому сделайте прототипы нескольких вариантов, прежде чем выбирать.",
        "Қармағыш (intake) ойын элементтерін жинайды. Роликті қармағыш иілгіш жабыны бар білікті немесе доңғалақтарды айналдырып, элементтерді ішке тартады; ол жүргізуші дәл түзелмесе де кешіреді. Иілгіш (compliant) доңғалақтар — элементті қысып ұстайтын жұмсақ доңғалақтар, сондықтан өлшем айырмашылығына төзімді. Қысқыш әдетте сервомен ашылып-жабылады; ол баяуырақ, бірақ бір элементті дәл ұстап, дәл керек жерде босатады. Қайсысы жақсы екені маусымның ойын элементтеріне байланысты, сондықтан таңдамас бұрын бірнеше нұсқаның прототипін жасаңыз.",
      ),
      t(
        "Linear slides extend in a straight line and are pulled out by string wound on a spool. In continuous rigging one string runs through every stage, so the last stage moves at the spool's string speed and the string tension is about the load. In cascade rigging each stage pulls the next, so with n moving stages the last stage moves about n times faster than the string, but the string tension is about n times the load. Cascade is fast and all stages move together; continuous needs less force. Either way, plan how the slide comes back down: a second retraction string, elastic, or gravity alone, which may be too slow or unreliable.",
        "Линейные слайды выдвигаются по прямой, их вытягивает трос, наматываемый на барабан. В непрерывной схеме (continuous) один трос проходит через все ступени, поэтому последняя ступень движется со скоростью троса, а натяжение троса примерно равно нагрузке. В каскадной (cascade) каждая ступень тянет следующую, поэтому при n подвижных ступенях последняя движется примерно в n раз быстрее троса, но натяжение троса примерно в n раз больше нагрузки. Каскад быстрый, и все ступени выдвигаются вместе; непрерывная схема требует меньше силы. В любом случае продумайте, как слайд возвращается вниз: второй трос на втягивание, резинка или только гравитация, которой может быть мало или она ненадёжна.",
        "Сызықтық слайдтар түзу бойымен ұзарады, оларды барабанға оралатын жіп тартады. Үздіксіз (continuous) сызбада бір жіп барлық сатыдан өтеді, сондықтан соңғы саты жіп жылдамдығымен қозғалады, ал жіптің тартылуы шамамен жүктемеге тең. Каскадты (cascade) сызбада әр саты келесісін тартады, сондықтан n қозғалмалы саты болса, соңғысы жіптен шамамен n есе жылдам қозғалады, бірақ жіптің тартылуы жүктемеден шамамен n есе көп. Каскад жылдам және барлық сатылар бірге шығады; үздіксіз сызба аз күш қажет етеді. Қалай болғанда да слайдтың төмен қалай қайтатынын ойластырыңыз: екінші тартып алатын жіп, резеңке немесе тек гравитация, ол жеткіліксіз не сенімсіз болуы мүмкін.",
      ),
      t(
        "Arms rotate around a pivot. A single-joint arm is simple, but the end changes angle as it moves. A four-bar linkage uses two parallel bars so the end keeps the same orientation while it rises, which is useful for keeping a claw level. Gravity is the main load: the torque at the pivot is m × g × L × cos(angle from horizontal), largest when the arm is horizontal. Worked example with example values: a 0.5 kg claw at 0.3 m gives 0.5 × 9.81 × 0.3 ≈ 1.5 N·m at the pivot when horizontal, plus the arm's own weight acting at its centre. For a slide spool: tension × spool radius; 20 N of string tension on a 0.02 m spool needs 0.4 N·m, before friction.",
        "Руки поворачиваются вокруг оси. Одношарнирная рука проста, но её конец меняет угол при движении. Четырёхзвенник (four-bar) использует две параллельные тяги, поэтому конец сохраняет ориентацию при подъёме — удобно, чтобы клешня оставалась горизонтальной. Главная нагрузка — гравитация: момент на оси = m × g × L × cos(угол от горизонтали), он наибольший, когда рука горизонтальна. Пример с условными значениями: клешня 0,5 кг на 0,3 м даёт 0,5 × 9,81 × 0,3 ≈ 1,5 Н·м на оси в горизонтали, плюс собственный вес руки, приложенный в её середине. Для барабана слайда: натяжение × радиус барабана; 20 Н натяжения на барабане 0,02 м требуют 0,4 Н·м без учёта трения.",
        "Қолдар ось айналасында бұрылады. Бір топсалы қол қарапайым, бірақ қозғалғанда ұшының бұрышы өзгереді. Төрт буынды (four-bar) механизм екі параллель тартқышты қолданады, сондықтан көтерілгенде ұшы бағытын сақтайды — қысқыш көлденең қалуы үшін ыңғайлы. Негізгі жүктеме — гравитация: осьтегі момент = m × g × L × cos(көлденеңнен бұрыш), қол көлденең болғанда ең үлкен. Шартты мәндермен мысал: 0,3 м қашықтықтағы 0,5 кг қысқыш көлденең күйде осьте 0,5 × 9,81 × 0,3 ≈ 1,5 Н·м береді, оған қоса ортасына түсетін қолдың өз салмағы. Слайд барабаны үшін: тартылу × барабан радиусы; 0,02 м барабандағы 20 Н тартылу үйкеліссіз 0,4 Н·м қажет етеді.",
      ),
      t(
        "Holding position is a design problem as well as a code problem. ZeroPowerBehavior.BRAKE shorts the motor so it resists turning, but it does not hold a heavy arm still forever; the arm can slowly sag. Options include a higher gear reduction, springs or elastic that counterbalance part of the weight, holding with a small motor power, or closed-loop control such as RUN_TO_POSITION. Every one of these keeps the motor working, so check that it does not overheat when holding for a full match.",
        "Удержание положения — задача не только кода, но и конструкции. ZeroPowerBehavior.BRAKE замыкает мотор, и он сопротивляется вращению, но тяжёлую руку бесконечно не удержит: она может медленно опускаться. Варианты: большее понижение, пружины или резинки, компенсирующие часть веса, удержание небольшой мощностью или замкнутое управление, например RUN_TO_POSITION. Во всех случаях мотор работает, поэтому проверьте, что он не перегревается, удерживая положение весь матч.",
        "Орынды ұстау тек кодтың емес, құрылымның да міндеті. ZeroPowerBehavior.BRAKE моторды тұйықтайды және ол айналуға қарсылық көрсетеді, бірақ ауыр қолды мәңгі ұстай алмайды: қол баяу төмендеуі мүмкін. Нұсқалар: үлкенірек төмендету, салмақтың бір бөлігін теңестіретін серіппелер не резеңкелер, аз қуатпен ұстау немесе RUN_TO_POSITION сияқты тұйық басқару. Барлық жағдайда мотор жұмыс істейді, сондықтан матч бойы ұстағанда қызып кетпейтінін тексеріңіз.",
      ),
      t(
        "Every mechanism needs motion limits. A hard stop is a physical block at the end of travel; a soft stop is code that refuses to drive further once the encoder passes a limit. Soft stops protect string, gears and motors from being driven into the hard stop, which stalls the motor. The example code resets the encoder with the lift fully down, then blocks upward power above MAX_TICKS and downward power below zero. The tick numbers are examples: measure your own lift and leave a margin.",
        "Каждому механизму нужны ограничения хода. Жёсткий упор — физический ограничитель в конце хода; программный упор — код, который не даёт ехать дальше, когда энкодер прошёл предел. Программные упоры защищают трос, шестерни и мотор от давления в жёсткий упор, при котором мотор застопоривается. Пример кода сбрасывает энкодер в полностью опущенном положении, затем запрещает мощность вверх выше MAX_TICKS и вниз ниже нуля. Числа тиков условные: измерьте свой подъёмник и оставьте запас.",
        "Әр механизмге жүріс шектеулері керек. Қатты тірек — жүрістің соңындағы физикалық шектегіш; бағдарламалық тірек — энкодер шектен өткенде одан әрі жүргізбейтін код. Бағдарламалық тіректер жіпті, тісті доңғалақтарды және моторды қатты тірекке басудан қорғайды, онда мотор тоқтап қалады. Код үлгісі энкодерді толық түсірілген күйде нөлдейді, содан кейін MAX_TICKS-тен жоғары жоғарыға және нөлден төмен төменге қуат беруге тыйым салады. Тик сандары шартты: өз көтергішіңізді өлшеп, қор қалдырыңыз.",
      ),
    ],
    code: { lang: "java", source: LIFT_CODE, status: "reviewed", sdk: "FTC SDK 12.0" },
    diagram: ARM_DIAGRAM,
    mistakes: [
      t("Sizing an arm motor for the arm pointing up instead of horizontal, where gravity torque is largest.", "Подбирать мотор руки для вертикального положения, а не горизонтального, где момент от гравитации наибольший.", "Қол моторын гравитация моменті ең үлкен көлденең күйге емес, тік күйге қарай таңдау."),
      t("Rigging slides to extend but not planning how they retract, so they jam or drop slowly.", "Обвязать слайды на выдвижение, но не продумать втягивание: они заклинивают или опускаются медленно.", "Слайдтарды ұзаруға байлап, қайтуын ойластырмау: олар кептеліп қалады не баяу түседі."),
      t("Relying only on a hard stop, so the code keeps driving the motor into it at full power.", "Полагаться только на жёсткий упор: код продолжает давить мотором в него на полной мощности.", "Тек қатты тірекке сену: код моторды оған толық қуатпен баса береді."),
    ],
    exercise: t(
      "Pick a mechanism for an example task: lift a 0.3 kg element 0.5 m. Sketch either a two-stage slide or a single-joint arm. Using example values you write down (mass, arm length or spool radius, rigging type), calculate the torque the motor must deliver at the worst position, then list your hard stops and soft stops.",
      "Выберите механизм для условной задачи: поднять элемент массой 0,3 кг на 0,5 м. Нарисуйте двухступенчатый слайд или одношарнирную руку. По записанным условным значениям (масса, длина руки или радиус барабана, тип обвязки) рассчитайте момент, который мотор должен дать в худшем положении, и перечислите жёсткие и программные упоры.",
      "Шартты міндетке механизм таңдаңыз: 0,3 кг элементті 0,5 м-ге көтеру. Екі сатылы слайдты немесе бір топсалы қолды сызыңыз. Жазып алған шартты мәндер (масса, қол ұзындығы не барабан радиусы, байлау түрі) бойынша мотор ең нашар күйде беруге тиіс моментті есептеп, қатты және бағдарламалық тіректерді тізіп шығыңыз.",
    ),
    expected: t(
      "A sketch with your stated values and a worst-case torque. For example: an arm of 0.5 m holding 0.3 kg needs about 0.3 × 9.81 × 0.5 ≈ 1.5 N·m plus the arm's own weight when horizontal; a cascade slide with 2 moving stages on a 0.02 m spool needs about 2 × 0.3 × 9.81 × 0.02 ≈ 0.12 N·m plus slide weight and friction. You can name where each stop is.",
      "Эскиз с записанными значениями и моментом в худшем случае. Например: рука 0,5 м с грузом 0,3 кг требует около 0,3 × 9,81 × 0,5 ≈ 1,5 Н·м плюс вес самой руки в горизонтали; каскадный слайд с 2 подвижными ступенями на барабане 0,02 м — около 2 × 0,3 × 9,81 × 0,02 ≈ 0,12 Н·м плюс вес слайда и трение. Вы можете показать, где стоит каждый упор.",
      "Жазылған мәндері және ең нашар жағдайдағы моменті бар эскиз. Мысалы: 0,3 кг жүкті ұстайтын 0,5 м қол көлденең күйде шамамен 0,3 × 9,81 × 0,5 ≈ 1,5 Н·м және қолдың өз салмағын қажет етеді; 0,02 м барабандағы 2 қозғалмалы сатысы бар каскадты слайд — шамамен 2 × 0,3 × 9,81 × 0,02 ≈ 0,12 Н·м және слайд салмағы мен үйкеліс. Әр тіректің қайда екенін көрсете аласыз.",
    ),
    questions: [
      {
        id: "l4-intakes-lifts-q1",
        prompt: t("At which arm angle is the gravity torque at the pivot largest?", "При каком положении руки момент от гравитации на оси наибольший?", "Қолдың қай күйінде осьтегі гравитация моменті ең үлкен?"),
        options: [
          { text: t("Horizontal", "Горизонтально", "Көлденең"), ok: true, why: t("The lever arm of the weight is the full length L only when the arm is horizontal (cos 0° = 1).", "Плечо силы тяжести равно полной длине L только в горизонтали (cos 0° = 1).", "Салмақ иіні толық L ұзындығына тек көлденең күйде тең (cos 0° = 1).") },
          { text: t("Pointing straight up", "Вертикально вверх", "Тіке жоғары"), why: t("Straight up, the weight acts through the pivot, so the torque is close to zero.", "Вертикально вес действует через ось, и момент близок к нулю.", "Тік күйде салмақ ось арқылы әсер етеді, сондықтан момент нөлге жуық.") },
          { text: t("It is the same at every angle", "Одинаково при любом угле", "Кез келген бұрышта бірдей"), why: t("The weight is the same, but its lever arm changes with the angle, so the torque changes.", "Вес одинаковый, но его плечо меняется с углом, поэтому меняется и момент.", "Салмақ бірдей, бірақ иіні бұрышпен өзгереді, сондықтан момент те өзгереді.") },
        ],
      },
      {
        id: "l4-intakes-lifts-q2",
        prompt: t("Compared with continuous rigging, a cascade-rigged slide with several stages...", "По сравнению с непрерывной схемой, слайд с каскадной обвязкой и несколькими ступенями...", "Үздіксіз сызбамен салыстырғанда, бірнеше сатылы каскадты слайд..."),
        options: [
          { text: t("extends faster but needs more string tension", "выдвигается быстрее, но требует большего натяжения троса", "жылдамырақ ұзарады, бірақ жіптің көбірек тартылуын қажет етеді"), ok: true, why: t("Each stage multiplies speed by the number of stages and multiplies the force needed by the same factor.", "Каскад умножает скорость на число ступеней и во столько же раз увеличивает нужную силу.", "Каскад жылдамдықты сатылар санына көбейтеді және қажетті күшті де сонша есе арттырады.") },
          { text: t("is slower and needs less force", "медленнее и требует меньше силы", "баяуырақ және аз күш қажет етеді"), why: t("That describes continuous rigging relative to cascade, the other way round.", "Это описание непрерывной схемы относительно каскада, то есть наоборот.", "Бұл каскадқа қатысты үздіксіз сызбаның сипаттамасы, яғни керісінше.") },
          { text: t("is faster and needs less force", "быстрее и требует меньше силы", "жылдамырақ әрі аз күш қажет етеді"), why: t("Rigging cannot create power: more speed at the same power means more force on the string.", "Обвязка не создаёт мощность: больше скорости при той же мощности означает больше силы на тросе.", "Байлау қуат жасамайды: бірдей қуатта көбірек жылдамдық жіпте көбірек күш дегенді білдіреді.") },
        ],
      },
      {
        id: "l4-intakes-lifts-q3",
        prompt: t("What does a soft stop do?", "Что делает программный упор?", "Бағдарламалық тірек не істейді?"),
        options: [
          { text: t("Code stops driving the motor past an encoder limit", "Код перестаёт вращать мотор за пределом по энкодеру", "Код энкодер шегінен әрі моторды айналдыруды тоқтатады"), ok: true, why: t("A soft stop is a software check on position, so the motor is not driven into the hard stop.", "Программный упор — проверка положения в коде, чтобы мотор не давил в жёсткий упор.", "Бағдарламалық тірек — кодтағы орынды тексеру, мотор қатты тірекке баспауы үшін.") },
          { text: t("A rubber bumper at the end of the slide", "Резиновый отбойник в конце слайда", "Слайд соңындағы резеңке соққы жұтқыш"), why: t("That is a physical (hard) stop with padding, not a software limit.", "Это физический (жёсткий) упор с демпфером, а не программное ограничение.", "Бұл демпфері бар физикалық (қатты) тірек, бағдарламалық шектеу емес.") },
          { text: t("BRAKE mode, which locks the motor in place", "Режим BRAKE, который фиксирует мотор", "Моторды бекітетін BRAKE режимі"), why: t("BRAKE only resists turning when power is zero; it does not stop the code from driving past a limit, and a heavy load can still sag.", "BRAKE лишь сопротивляется вращению при нулевой мощности; он не мешает коду проехать предел, а тяжёлый груз всё равно может опускаться.", "BRAKE тек қуат нөл болғанда айналуға қарсылық көрсетеді; кодтың шектен өтуіне кедергі жасамайды, ал ауыр жүк бәрібір түсуі мүмкін.") },
        ],
      },
    ],
    docs: [
      { label: "FTC Docs", href: "https://ftc-docs.firstinspires.org/", official: true },
      { label: "FTC SDK (FtcRobotController on GitHub)", href: "https://github.com/FIRST-Tech-Challenge/FtcRobotController", official: true },
      { label: "Game Manual 0 (community FTC guide)", href: "https://gm0.org/" },
      { label: "REV Robotics documentation", href: "https://docs.revrobotics.com/" },
    ],
    related: { lab: ["motors"], guides: ["robot-arm", "servo-knob-control"] },
  },

  // ───────────────────────────── 5. Design process ─────────────────────────────
  {
    id: "l4-design-process",
    level: 4,
    title: t("Design process: CAD, stability, structure and maintenance", "Процесс проектирования: CAD, устойчивость, конструкция и обслуживание", "Жобалау процесі: CAD, орнықтылық, құрылым және күтім"),
    summary: t(
      "Go from idea to a reliable robot: CAD basics, centre of gravity, stiff structures, the right material, fast prototypes and a maintenance checklist.",
      "От идеи к надёжному роботу: основы CAD, центр тяжести, жёсткие конструкции, правильный материал, быстрые прототипы и чек-лист обслуживания.",
      "Идеядан сенімді роботқа дейін: CAD негіздері, ауырлық центрі, қатты құрылымдар, дұрыс материал, жылдам прототиптер және күтім тізімі.",
    ),
    minutes: 45,
    objectives: [
      t("Describe the CAD workflow from sketch to part to assembly.", "Описать работу в CAD: эскиз, деталь, сборка.", "CAD-тағы жұмыс тәртібін сипаттау: эскиз, бөлшек, жинақ."),
      t("Explain how centre of gravity and wheelbase decide whether a robot tips.", "Объяснить, как центр тяжести и колёсная база определяют, опрокинется ли робот.", "Ауырлық центрі мен доңғалақ базасы роботтың аударылатын-аударылмайтынын қалай анықтайтынын түсіндіру."),
      t("Choose between aluminium, polycarbonate and 3D-printed plastics and predict how each fails.", "Выбирать между алюминием, поликарбонатом и 3D-печатным пластиком и предсказывать, как каждый разрушается.", "Алюминий, поликарбонат және 3D басылған пластик арасында таңдап, әрқайсысы қалай бұзылатынын болжау."),
      t("Run a pre-match maintenance checklist.", "Проводить проверку робота перед матчем по чек-листу.", "Матч алдында тізім бойынша роботты тексеру."),
    ],
    body: [
      t(
        "CAD (computer-aided design) lets you check a design before you cut metal. The usual workflow is: draw a 2D sketch with dimensions, extrude or revolve it into a 3D part, then combine parts into an assembly with mates that say how they connect and move. Vendors such as goBILDA and REV publish CAD models of their parts, so you can build a full robot model. Free or education licences exist, for example Onshape (browser-based) and Autodesk Fusion for education; check each vendor's current licence terms. A common approach is to model the drivetrain and the main mechanism first, then check that everything fits inside the starting size limit given in the current competition manual.",
        "CAD (система автоматизированного проектирования) позволяет проверить конструкцию до того, как резать металл. Обычный порядок: нарисовать 2D-эскиз с размерами, выдавить или повернуть его в 3D-деталь, затем собрать детали в сборку со связями (mates), которые задают, как они соединяются и двигаются. Производители, например goBILDA и REV, публикуют CAD-модели своих деталей, так что можно собрать модель всего робота. Есть бесплатные и образовательные лицензии, например Onshape (в браузере) и Autodesk Fusion для образования; уточняйте текущие условия лицензий у производителя. Распространённый подход — сначала смоделировать шасси и главный механизм, затем проверить, что всё помещается в стартовые габариты из текущего регламента.",
        "CAD (автоматтандырылған жобалау жүйесі) металды кеспес бұрын құрылымды тексеруге мүмкіндік береді. Әдеттегі тәртіп: өлшемдері бар 2D эскиз салу, оны 3D бөлшекке созу немесе айналдыру, содан кейін бөлшектерді қалай қосылып, қозғалатынын анықтайтын байланыстармен (mates) жинаққа біріктіру. goBILDA және REV сияқты өндірушілер бөлшектерінің CAD үлгілерін жариялайды, сондықтан бүкіл роботтың үлгісін жасауға болады. Тегін немесе білім беру лицензиялары бар, мысалы Onshape (браузерде) және білім беруге арналған Autodesk Fusion; лицензияның ағымдағы шарттарын өндірушіден тексеріңіз. Кең тараған тәсіл — алдымен шасси мен негізгі механизмді үлгілеп, содан кейін бәрі ағымдағы регламенттегі бастапқы өлшем шегіне сыятынын тексеру.",
      ),
      t(
        "A robot tips when its centre of gravity (CG) moves outside the area between its wheels, or when acceleration or a collision pushes it that way. Keep heavy parts such as the battery, motors and drivetrain low and central. Remember that a raised lift or an extended arm moves the CG up and outward, so a robot that is stable when folded can tip when extended and braking hard. Mitigations: a wider wheelbase, lower mass, limiting drive acceleration in code while the lift is up, and testing at full extension on purpose.",
        "Робот опрокидывается, когда его центр тяжести (ЦТ) выходит за пределы площади между колёсами или когда ускорение либо столкновение толкает его в эту сторону. Держите тяжёлые части — аккумулятор, моторы, шасси — низко и по центру. Поднятый подъёмник или вытянутая рука смещают ЦТ вверх и наружу, поэтому робот, устойчивый в сложенном виде, может опрокинуться в разложенном при резком торможении. Меры: шире колёсная база, масса ниже, ограничение ускорения в коде, пока подъёмник поднят, и намеренные тесты на полном вылете.",
        "Робот ауырлық центрі (АЦ) доңғалақтар арасындағы аумақтан шыққанда немесе үдеу не соқтығыс оны сол жаққа итергенде аударылады. Ауыр бөліктерді — аккумуляторды, моторларды, шассиді — төмен және ортада ұстаңыз. Көтерілген көтергіш немесе созылған қол АЦ-ты жоғары және сыртқа жылжытады, сондықтан жиналған күйде орнықты робот созылған күйде күрт тежегенде аударылуы мүмкін. Шаралар: кеңірек доңғалақ базасы, төменірек масса, көтергіш көтерулі тұрғанда кодта үдеуді шектеу және толық созылған күйде әдейі сынау.",
      ),
      t(
        "Structures should be stiff where precision matters. Triangles do not change shape under load, so diagonal braces and gussets make a frame much stiffer than plain rectangles. A cantilever, a beam held at one end like a long arm or an extended slide, deflects by F × L³ ÷ (3 × E × I): doubling its length makes it bend about eight times more under the same load. So support long parts at both ends where you can, use a taller or deeper section (larger I) rather than just a thicker one, and keep extensions short.",
        "Конструкция должна быть жёсткой там, где важна точность. Треугольник не меняет форму под нагрузкой, поэтому диагональные раскосы и косынки делают раму намного жёстче простых прямоугольников. Консоль — балка, закреплённая с одного конца, как длинная рука или выдвинутый слайд, — прогибается на F × L³ ÷ (3 × E × I): если удвоить длину, при той же нагрузке она прогнётся примерно в восемь раз сильнее. Поэтому по возможности опирайте длинные детали с обеих сторон, берите профиль выше или глубже (больше I), а не просто толще, и держите вылеты короткими.",
        "Құрылым дәлдік маңызды жерде қатты болуы керек. Үшбұрыш жүктеме астында пішінін өзгертпейді, сондықтан диагональ тіреулер мен косынкалар раманы қарапайым тіктөртбұрыштардан әлдеқайда қатты етеді. Консоль — ұзын қол немесе созылған слайд сияқты бір ұшынан бекітілген арқалық — F × L³ ÷ (3 × E × I) шамасына иіледі: ұзындығын екі есе арттырсаңыз, бірдей жүктемеде шамамен сегіз есе көп иіледі. Сондықтан мүмкіндігінше ұзын бөлшектерді екі жағынан тіреңіз, жай қалыңырақ емес, биігірек не тереңірек профиль (үлкенірек I) алыңыз және шығыңқы бөліктерді қысқа ұстаңыз.",
      ),
      t(
        "Materials fail in different ways. Aluminium channel and extrusion are stiff and strong but bend permanently in a hard hit. Polycarbonate is tough and flexes instead of shattering, which suits guards and intake plates, but it is not stiff. 3D-printed PLA is easy to print but brittle and softens with heat, for example in a hot car; PETG is tougher and less brittle. Printed parts are weakest between layers, so orient parts so the main load does not pull the layers apart. Build fast prototypes from cardboard, wood or quick prints to test an idea, and only then make the final version.",
        "Материалы разрушаются по-разному. Алюминиевый профиль (channel, extrusion) жёсткий и прочный, но при сильном ударе гнётся навсегда. Поликарбонат вязкий и гнётся, а не раскалывается, — хорош для защит и пластин захвата, но он не жёсткий. 3D-печатный PLA легко печатать, но он хрупкий и размягчается от тепла, например в жаркой машине; PETG вязче и менее хрупкий. Печатные детали слабее всего между слоями, поэтому ориентируйте их так, чтобы основная нагрузка не разрывала слои. Для проверки идеи делайте быстрые прототипы из картона, дерева или быстрой печати, и только потом — финальную версию.",
        "Материалдар әртүрлі бұзылады. Алюминий профилі (channel, extrusion) қатты әрі берік, бірақ қатты соққыда біржола майысады. Поликарбонат тұтқыр, шытынап сынбай, иіледі — қорғаныштар мен қармағыш пластиналарына жақсы, бірақ қатты емес. 3D басылған PLA басуға оңай, бірақ морт және жылудан жұмсарады, мысалы ыстық көлікте; PETG тұтқырырақ, мортлығы аз. Басылған бөлшектер қабаттар арасында ең әлсіз, сондықтан негізгі жүктеме қабаттарды ажыратпайтындай етіп бағыттаңыз. Идеяны тексеру үшін картоннан, ағаштан немесе жылдам басудан жылдам прототиптер жасаңыз, тек содан кейін соңғы нұсқаны.",
      ),
      t(
        "Reliability wins matches. A suggested pre-match checklist: check screws and nuts for looseness, especially on the drivetrain; use threadlocker on metal-to-metal threads only, because it can crack polycarbonate and some plastics; check wires for strain relief and secure connectors so a hit cannot pull them out; charge batteries, label them and check their voltage before each match; spin each wheel and mechanism by hand to feel for binding. Write down what failed and how you fixed it; that record is valuable for the next robot and for your engineering portfolio.",
        "Надёжность выигрывает матчи. Предлагаемый чек-лист перед матчем: проверить винты и гайки на ослабление, особенно на шасси; фиксатор резьбы — только для металлических резьб, потому что он может растрескать поликарбонат и некоторые пластики; проверить разгрузку проводов и закрепить разъёмы, чтобы удар их не выдернул; зарядить аккумуляторы, промаркировать и проверить напряжение перед каждым матчем; прокрутить рукой каждое колесо и механизм, чтобы почувствовать заедание. Записывайте, что сломалось и как вы это исправили: такая запись ценна для следующего робота и инженерного портфолио.",
        "Сенімділік матчтарды жеңеді. Матч алдындағы ұсынылатын тізім: бұрандалар мен гайкалардың босамағанын тексеру, әсіресе шассиде; бұранда бекіткішін тек металл бұрандаларға қолдану, өйткені ол поликарбонатты және кейбір пластиктерді жарып жіберуі мүмкін; сымдардың жүктемеден қорғалғанын тексеріп, соққы суырып алмайтындай қосқыштарды бекіту; аккумуляторларды зарядтап, белгілеп, әр матч алдында кернеуін тексеру; кептелуді сезу үшін әр доңғалақ пен механизмді қолмен айналдыру. Не сынғанын және қалай жөндегеніңізді жазыңыз: бұл жазба келесі робот пен инженерлік портфолио үшін құнды.",
      ),
    ],
    mistakes: [
      t("Skipping the prototype and machining the final part first, then discovering the idea does not work.", "Пропустить прототип и сразу делать финальную деталь, а потом узнать, что идея не работает.", "Прототипті өткізіп жіберіп, бірден соңғы бөлшекті жасау, содан кейін идеяның жұмыс істемейтінін білу."),
      t("Testing stability only with the lift down, so the robot tips during a match with the lift up.", "Проверять устойчивость только с опущенным подъёмником, и робот опрокидывается в матче с поднятым.", "Орнықтылықты тек түсірілген көтергішпен тексеру, ал матчта көтерілген күйде робот аударылады."),
      t("Putting threadlocker on screws going into polycarbonate or printed plastic, which can crack it.", "Наносить фиксатор резьбы на винты в поликарбонате или печатном пластике — он может их растрескать.", "Поликарбонатқа немесе басылған пластикке кіретін бұрандаларға бекіткіш жағу — ол оларды жарып жіберуі мүмкін."),
    ],
    exercise: t(
      "Design one small mechanism (for example an intake bracket) in a free CAD tool: one sketch, one part, an assembly of two parts. Then write a one-page maintenance checklist for your robot, and use it once on a real robot or a RoPros build, noting every issue you find.",
      "Спроектируйте небольшой механизм (например, кронштейн захвата) в бесплатном CAD: один эскиз, одна деталь, сборка из двух деталей. Затем напишите чек-лист обслуживания робота на одну страницу и один раз пройдите его на настоящем роботе или сборке RoPros, записывая каждую найденную проблему.",
      "Тегін CAD құралында шағын механизм жобалаңыз (мысалы, қармағыш кронштейні): бір эскиз, бір бөлшек, екі бөлшектен тұратын жинақ. Содан кейін роботқа бір беттік күтім тізімін жазып, оны нақты роботта немесе RoPros жинағында бір рет орындаңыз, табылған әр мәселені жазып отырыңыз.",
    ),
    expected: t(
      "A CAD file with a dimensioned sketch, a part and a two-part assembly that moves the way you intended, plus a checklist with at least 8 items and a dated log of what you found and fixed.",
      "CAD-файл с эскизом с размерами, деталью и сборкой из двух деталей, которая двигается так, как задумано, плюс чек-лист минимум из 8 пунктов и датированный журнал найденного и исправленного.",
      "Өлшемдері бар эскизі, бөлшегі және ойлағандай қозғалатын екі бөлшекті жинағы бар CAD файлы, сондай-ақ кемінде 8 тармақты тізім және табылып, түзетілген нәрселердің күні көрсетілген журналы.",
    ),
    questions: [
      {
        id: "l4-design-process-q1",
        prompt: t("You double the length of a cantilevered arm. Under the same end load, how much more does it bend?", "Длину консольной руки увеличили вдвое. Во сколько раз сильнее она прогнётся при той же нагрузке на конце?", "Консольді қолдың ұзындығын екі есе арттырдыңыз. Ұшындағы бірдей жүктемеде ол неше есе көп иіледі?"),
        options: [
          { text: t("About 8 times", "Примерно в 8 раз", "Шамамен 8 есе"), ok: true, why: t("Deflection grows with L³, and 2³ = 8.", "Прогиб растёт как L³, а 2³ = 8.", "Иілу L³ ретінде өседі, ал 2³ = 8.") },
          { text: t("About 2 times", "Примерно в 2 раза", "Шамамен 2 есе"), why: t("That assumes deflection grows in proportion to length; for a cantilever it grows with the cube of length.", "Это предположение, что прогиб пропорционален длине; у консоли он растёт как куб длины.", "Бұл иілу ұзындыққа пропорционал деген болжам; консольде ол ұзындықтың кубымен өседі.") },
          { text: t("It does not change", "Не изменится", "Өзгермейді"), why: t("A longer lever bends more under the same load; length is the biggest factor in the formula.", "Длинный рычаг под той же нагрузкой гнётся сильнее; длина — самый сильный фактор формулы.", "Ұзын иін бірдей жүктемеде көбірек иіледі; ұзындық — формуладағы ең күшті фактор.") },
        ],
      },
      {
        id: "l4-design-process-q2",
        prompt: t("Your robot is stable when folded but tips when the lift is raised and it brakes. What helps most?", "Робот устойчив в сложенном виде, но опрокидывается при поднятом подъёмнике и торможении. Что поможет больше всего?", "Робот жиналған күйде орнықты, бірақ көтергіш көтерулі тұрып тежегенде аударылады. Ең көп не көмектеседі?"),
        options: [
          { text: t("Lower the CG, widen the wheelbase and limit acceleration while the lift is up", "Опустить ЦТ, расширить колёсную базу и ограничить ускорение при поднятом подъёмнике", "АЦ-ты төмендету, доңғалақ базасын кеңейту және көтергіш көтерулі кезде үдеуді шектеу"), ok: true, why: t("Tipping depends on how high the CG is, how wide the base is and how hard the robot accelerates.", "Опрокидывание зависит от высоты ЦТ, ширины базы и резкости ускорения.", "Аударылу АЦ биіктігіне, база еніне және үдеудің күрттігіне байланысты.") },
          { text: t("Add weight to the top of the lift so it is balanced", "Добавить груз наверх подъёмника для баланса", "Теңгеру үшін көтергіштің үстіне жүк қосу"), why: t("Weight up high raises the CG and makes tipping worse.", "Груз наверху поднимает ЦТ и ухудшает устойчивость.", "Жоғарыдағы жүк АЦ-ты көтеріп, орнықтылықты нашарлатады.") },
          { text: t("Use stiffer aluminium for the lift", "Сделать подъёмник из более жёсткого алюминия", "Көтергішті қаттырақ алюминийден жасау"), why: t("Stiffness reduces bending but does not move the CG or widen the base.", "Жёсткость уменьшает прогиб, но не смещает ЦТ и не расширяет базу.", "Қаттылық иілуді азайтады, бірақ АЦ-ты жылжытпайды және базаны кеңейтпейді.") },
        ],
      },
      {
        id: "l4-design-process-q3",
        prompt: t("Where should you use threadlocker?", "Где стоит использовать фиксатор резьбы?", "Бұранда бекіткішін қайда қолдану керек?"),
        options: [
          { text: t("Metal screws into metal threads, such as motor mounts", "Металлические винты в металлической резьбе, например крепления моторов", "Металл бұрандаларды металл ойықтарға, мысалы мотор бекіткіштеріне"), ok: true, why: t("Threadlocker stops vibration loosening metal fasteners.", "Фиксатор не даёт вибрации ослабить металлический крепёж.", "Бекіткіш дірілдің металл бекіткіштерді босатуына жол бермейді.") },
          { text: t("Screws into polycarbonate parts", "Винты в поликарбонатных деталях", "Поликарбонат бөлшектердегі бұрандалар"), why: t("Threadlocker can attack polycarbonate and cause cracks.", "Фиксатор может разъедать поликарбонат и вызывать трещины.", "Бекіткіш поликарбонатты бүлдіріп, жарықтар тудыруы мүмкін.") },
          { text: t("Everywhere, to be safe", "Везде, на всякий случай", "Сенімділік үшін барлық жерде"), why: t("Used everywhere it damages some plastics and makes quick repairs harder.", "Если наносить везде, он повредит некоторые пластики и усложнит быстрый ремонт.", "Барлық жерге жақса, кейбір пластиктерді бүлдіріп, жылдам жөндеуді қиындатады.") },
        ],
      },
    ],
    docs: [
      { label: "FTC Docs", href: "https://ftc-docs.firstinspires.org/", official: true },
      { label: "FTC Competition Manual", href: "https://ftc-resources.firstinspires.org/ftc/game/manual", official: true },
      { label: "Onshape", href: "https://www.onshape.com/" },
      { label: "Game Manual 0 (community FTC guide)", href: "https://gm0.org/" },
    ],
    season: "2026-2027",
    related: { lab: ["motors"], guides: ["robot-arm", "self-balancing-robot"] },
  },
];
