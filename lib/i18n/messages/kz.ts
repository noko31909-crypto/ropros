import { defineMessages } from "@/lib/i18n/config";

type Step = { title: string; body: string; source: string };

/** /first/kazakhstan: registering an FTC team in Kazakhstan. Every step cites the page it comes from. */
export const kzMessages = defineMessages<{
  title: string; lead: string; banner: string; checked: (d: string) => string; sourceLabel: string;
  steps: Step[]; unknownTitle: string; unknown: string[]; back: string; links: string;
}>({
  en: {
    title: "Registering an FTC team in Kazakhstan",
    lead: "A step-by-step guide for schools, clubs and families in Kazakhstan who want to take part in FIRST Tech Challenge in the 2026–2027 season.",
    banner: "ropros is independent of FIRST and of FIRST Kazakhstan. Rules, fees and dates change: always confirm with FIRST Kazakhstan (USTEM Foundation) and firstinspires.org before you register or pay.",
    checked: (d) => `Sources checked on ${d}.`,
    sourceLabel: "Source",
    steps: [
      { title: "Find two adult lead coaches", body: "Every FTC team needs two adult lead coaches. FIRST's Youth Protection guide says the second lead coach must be at least 21 and recommends that at least one is 25 or older. Outside the U.S. and Canada, FIRST expects background screening and Youth Protection training to the extent local law permits, and may ask for other or extra screening.", source: "ypp" },
      { title: "Contact FIRST Kazakhstan (USTEM Foundation)", body: "FIRST programs in Kazakhstan are run by the USTEM Foundation (FIRST Kazakhstan). FIRST asks teams outside the U.S., Canada and Mexico to get registration options from their local partner. According to the partner's site, teams sign up for scrimmages and tournaments through USTEM Connect.", source: "partner" },
      { title: "Create the team accounts the partner asks for", body: "Follow the partner's instructions for the FIRST account and team registration. FIRST's own Dashboard steps are written for the U.S., Canada and Mexico, so do not assume they apply as written. Your team number comes from this registration; the partner or FIRST will tell you how.", source: "getStarted" },
      { title: "Read the Competition Manual", body: "The 2026–2027 Competition Manual (BIOBUZZ) sets the robot, control system, safety and award rules. Check it before buying parts: it lists which robot controllers and electronics are legal. Arduino, ESP32 and Raspberry Pi boards are not automatically legal on FTC robots.", source: "manual" },
      { title: "Choose your events", body: "FTC's event site lists a Kazakhstan Region with this season's scrimmages, regionals, qualifiers and the Kazakhstan Central Asia Championship (KZCMP, 18–21 February 2027, Astana). Open an event card to see dates, venue and capacity.", source: "events" },
      { title: "Ask about fees and quotas", body: "FIRST lists a season registration fee for FTC teams in the U.S., but tells teams in other countries to contact their partner for registration details, and local event fees are set by the partner. Ask FIRST Kazakhstan what your team will pay. The partner's site says the FTC World Championship quota for Kazakhstan is announced in December 2026.", source: "cost" },
    ],
    unknownTitle: "What we could not confirm",
    unknown: ["Whether teams in Kazakhstan pay the FIRST season registration fee, and how much events cost: ask FIRST Kazakhstan.", "How team numbers are assigned in Kazakhstan: the partner or FIRST will tell you when you register."],
    back: "Start your FIRST journey",
    links: "Official links",
  },
  ru: {
    title: "Регистрация команды FTC в Казахстане",
    lead: "Пошаговое руководство для школ, кружков и семей в Казахстане, которые хотят участвовать в FIRST Tech Challenge в сезоне 2026–2027.",
    banner: "ropros не связан с FIRST и FIRST Kazakhstan. Правила, взносы и даты меняются: перед регистрацией и оплатой всегда уточняйте у FIRST Kazakhstan (USTEM Foundation) и на firstinspires.org.",
    checked: (d) => `Источники проверены ${d}.`,
    sourceLabel: "Источник",
    steps: [
      { title: "Найдите двух взрослых главных тренеров", body: "Каждой команде FTC нужны два взрослых главных тренера. По руководству FIRST по защите детей (Youth Protection) второму тренеру должно быть не меньше 21 года, а хотя бы одному рекомендуется быть старше 25. За пределами США и Канады FIRST ожидает проверку и обучение по защите детей в той мере, в какой это позволяет местный закон, и может потребовать другие или дополнительные проверки.", source: "ypp" },
      { title: "Свяжитесь с FIRST Kazakhstan (USTEM Foundation)", body: "Программы FIRST в Казахстане проводит фонд USTEM Foundation (FIRST Kazakhstan). Командам за пределами США, Канады и Мексики FIRST советует узнавать варианты регистрации у местного партнёра. По данным сайта партнёра, на скримиджи и турниры команды регистрируются через USTEM Connect.", source: "partner" },
      { title: "Создайте аккаунты, которые попросит партнёр", body: "Следуйте инструкциям партнёра по аккаунту FIRST и регистрации команды. Шаги в FIRST Dashboard на сайте FIRST написаны для США, Канады и Мексики, поэтому не считайте, что они подходят без изменений. Номер команды выдаётся при регистрации; как именно — скажет партнёр или FIRST.", source: "getStarted" },
      { title: "Прочитайте Competition Manual", body: "Регламент сезона 2026–2027 (BIOBUZZ) задаёт правила для робота, системы управления, безопасности и наград. Проверьте его до покупки деталей: там указано, какие контроллеры и электроника разрешены. Платы Arduino, ESP32 и Raspberry Pi не разрешены на роботах FTC автоматически.", source: "manual" },
      { title: "Выберите турниры", body: "На сайте соревнований FTC есть регион Kazakhstan с скримиджами, региональными этапами, отборочными турнирами и чемпионатом Kazakhstan Central Asia Championship (KZCMP, 18–21 февраля 2027, Астана). В карточке турнира — даты, место и число команд.", source: "events" },
      { title: "Уточните взносы и квоты", body: "FIRST указывает сезонный регистрационный взнос для команд FTC в США, а командам из других стран советует обращаться к партнёру; взносы за местные турниры устанавливает партнёр. Узнайте у FIRST Kazakhstan, сколько заплатит ваша команда. По данным сайта партнёра, квота Казахстана на чемпионат мира по FTC объявляется в декабре 2026.", source: "cost" },
    ],
    unknownTitle: "Что мы не смогли подтвердить",
    unknown: ["Платят ли команды в Казахстане сезонный взнос FIRST и сколько стоят турниры — спросите FIRST Kazakhstan.", "Как в Казахстане выдаются номера команд — партнёр или FIRST сообщит при регистрации."],
    back: "Путь в FIRST",
    links: "Официальные ссылки",
  },
  kk: {
    title: "Қазақстанда FTC командасын тіркеу",
    lead: "2026–2027 маусымында FIRST Tech Challenge-ке қатысқысы келетін Қазақстандағы мектептерге, үйірмелерге және отбасыларға арналған қадамдық нұсқаулық.",
    banner: "ropros FIRST және FIRST Kazakhstan-мен байланысты емес. Ережелер, жарналар мен күндер өзгереді: тіркелу мен төлем алдында әрдайым FIRST Kazakhstan (USTEM Foundation) және firstinspires.org сайтынан нақтылаңыз.",
    checked: (d) => `Дереккөздер ${d} тексерілді.`,
    sourceLabel: "Дереккөз",
    steps: [
      { title: "Екі ересек бас жаттықтырушы табыңыз", body: "Әр FTC командасына екі ересек бас жаттықтырушы қажет. FIRST-тің балаларды қорғау (Youth Protection) нұсқаулығы бойынша екінші жаттықтырушы кемінде 21 жаста болуы керек, ал біреуінің 25-тен асқаны ұсынылады. АҚШ пен Канададан тыс жерлерде FIRST жергілікті заң рұқсат ететін деңгейде тексеру мен балаларды қорғау оқуын күтеді және басқа не қосымша тексеру сұрауы мүмкін.", source: "ypp" },
      { title: "FIRST Kazakhstan-мен (USTEM Foundation) байланысыңыз", body: "Қазақстанда FIRST бағдарламаларын USTEM Foundation (FIRST Kazakhstan) қоры жүзеге асырады. АҚШ, Канада және Мексикадан тыс командаларға FIRST тіркелу жолдарын жергілікті серіктестен білуді ұсынады. Серіктес сайтына сәйкес, скримидждер мен турнирлерге командалар USTEM Connect арқылы тіркеледі.", source: "partner" },
      { title: "Серіктес сұрайтын аккаунттарды ашыңыз", body: "FIRST аккаунты мен команданы тіркеу бойынша серіктестің нұсқауларын орындаңыз. FIRST сайтындағы FIRST Dashboard қадамдары АҚШ, Канада және Мексикаға арналған, сондықтан оларды өзгеріссіз қолдануға болады деп ойламаңыз. Команда нөмірі тіркелу кезінде беріледі; қалай — серіктес не FIRST айтады.", source: "getStarted" },
      { title: "Competition Manual-ды оқыңыз", body: "2026–2027 маусымының регламенті (BIOBUZZ) робот, басқару жүйесі, қауіпсіздік және марапат ережелерін белгілейді. Бөлшек сатып алмас бұрын тексеріңіз: онда қандай контроллерлер мен электроника рұқсат етілгені көрсетілген. Arduino, ESP32 және Raspberry Pi платалары FTC роботтарында автоматты түрде рұқсат етілмейді.", source: "manual" },
      { title: "Жарыстарды таңдаңыз", body: "FTC жарыстар сайтында Kazakhstan өңірі бар: скримидждер, аймақтық кезеңдер, іріктеу турнирлері және Kazakhstan Central Asia Championship (KZCMP, 2027 жылғы 18–21 ақпан, Астана). Турнир карточкасында күндері, орны және команда саны көрсетілген.", source: "events" },
      { title: "Жарналар мен квоталарды нақтылаңыз", body: "FIRST АҚШ-тағы FTC командаларына арналған маусымдық тіркеу жарнасын көрсетеді, ал басқа елдердің командаларына серіктеске хабарласуды ұсынады; жергілікті жарыстардың жарнасын серіктес белгілейді. Командаңыз қанша төлейтінін FIRST Kazakhstan-нан сұраңыз. Серіктес сайтына сәйкес, Қазақстанның FTC әлем чемпионатына квотасы 2026 жылғы желтоқсанда жарияланады.", source: "cost" },
    ],
    unknownTitle: "Біз растай алмаған мәліметтер",
    unknown: ["Қазақстандағы командалар FIRST маусымдық жарнасын төлей ме және жарыстар қанша тұрады — FIRST Kazakhstan-нан сұраңыз.", "Қазақстанда команда нөмірлері қалай берілетіні — тіркелу кезінде серіктес не FIRST хабарлайды."],
    back: "FIRST жолы",
    links: "Ресми сілтемелер",
  },
});
