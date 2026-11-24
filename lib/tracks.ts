/**
 * Learning tracks: short, ordered runs of guides. The database copy (learning_tracks + learning_track_steps,
 * migration 0005) is generated from this file by scripts/tracks-seed.ts; tests check that every guide exists
 * and that the seed file is up to date. Finishing every guide of a track pays its bonus once, through
 * claim_track_bonus() in the database (at most one track bonus a day).
 */
type L = { en: string; ru: string; kk: string };
export type Track = { slug: string; bonus: number; title: L; summary: L; guides: readonly string[] };

export const TRACKS: readonly Track[] = [
  {
    slug: "arduino-first-steps",
    bonus: 150,
    title: { en: "Arduino first steps", ru: "Первые шаги с Arduino", kk: "Arduino-мен алғашқы қадамдар" },
    summary: {
      en: "Five small builds that teach the basics: inputs, outputs, a servo, timing and your first sensor.",
      ru: "Пять небольших сборок, которые учат основам: входы, выходы, сервопривод, время и первый датчик.",
      kk: "Негіздерді үйрететін бес шағын құрастыру: кірістер, шығыстар, серво, уақыт және алғашқы датчик.",
    },
    guides: ["automatic-night-light", "pedestrian-traffic-light", "servo-knob-control", "reaction-time-game", "lcd-thermometer-ds18b20"],
  },
  {
    slug: "sensors-and-data",
    bonus: 200,
    title: { en: "Sensors and data", ru: "Датчики и данные", kk: "Датчиктер мен деректер" },
    summary: {
      en: "Measure distance, weather and your pulse, then log the readings to an SD card.",
      ru: "Измеряйте расстояние, погоду и пульс, а затем записывайте показания на SD-карту.",
      kk: "Қашықтықты, ауа райын және тамыр соғуын өлшеп, көрсеткіштерді SD картаға жазыңыз.",
    },
    guides: ["parking-distance-sensor", "ultrasonic-radar", "weather-station-oled", "sd-card-climate-logger", "pulse-oximeter-max30102"],
  },
  {
    slug: "robots-that-move",
    bonus: 300,
    title: { en: "Robots that move", ru: "Роботы, которые двигаются", kk: "Қозғалатын роботтар" },
    summary: {
      en: "From a robot that follows light to one that balances on two wheels.",
      ru: "От робота, который едет на свет, до робота, который балансирует на двух колёсах.",
      kk: "Жарыққа қарай жүретін роботтан бастап екі дөңгелекте теңгерім сақтайтын роботқа дейін.",
    },
    guides: ["light-seeking-robot", "obstacle-avoiding-robot", "line-follower", "mini-sumo-robot", "self-balancing-robot"],
  },
  {
    slug: "esp32-connected",
    bonus: 250,
    title: { en: "ESP32 and the internet", ru: "ESP32 и интернет", kk: "ESP32 және интернет" },
    summary: {
      en: "Switch things over Wi-Fi, build a weather dashboard, send MQTT and Telegram messages, then go long range with LoRa.",
      ru: "Управляйте нагрузкой по Wi-Fi, соберите погодную панель, отправляйте сообщения в MQTT и Telegram, а затем выйдите на дальнюю связь с LoRa.",
      kk: "Wi-Fi арқылы құрылғыларды басқарып, ауа райы тақтасын жинаңыз, MQTT және Telegram хабарламаларын жіберіңіз, содан кейін LoRa арқылы алыс байланысқа шығыңыз.",
    },
    guides: ["esp32-wifi-relay-switch", "esp32-weather-dashboard", "esp32-mqtt-motion-sensor", "esp32-smart-doorbell", "esp32-lora-sensor-node"],
  },
  {
    slug: "raspberry-pi-5-python",
    bonus: 200,
    title: { en: "Raspberry Pi 5 with Python", ru: "Raspberry Pi 5 и Python", kk: "Raspberry Pi 5 және Python" },
    summary: {
      en: "Five Python builds for the Pi 5: a game, a night light, a desk timer, a parking sensor and a weather logger.",
      ru: "Пять сборок на Python для Pi 5: игра, ночник, настольный таймер, парктроник и метеостанция.",
      kk: "Pi 5-ке арналған Python-дағы бес құрастыру: ойын, түнгі шам, үстел таймері, тұраққа көмекші датчик және ауа райы журналы.",
    },
    guides: ["pi5-reaction-duel", "pi5-motion-night-light", "pi5-pomodoro-timer", "pi5-parking-sensor", "pi5-bme280-weather-logger"],
  },
];

export const trackBySlug = (slug: string): Track | undefined => TRACKS.find((t) => t.slug === slug);

/** The tracks a guide belongs to, with its 1-based place in each. */
export const tracksForGuide = (slug: string): { track: Track; step: number }[] =>
  TRACKS.flatMap((track) => {
    const i = track.guides.indexOf(slug);
    return i < 0 ? [] : [{ track, step: i + 1 }];
  });

/**
 * SQL that puts TRACKS into the database (supabase/dashboard/10e_tracks_seed.sql). It stops before writing
 * anything if a guide is missing from public.projects, and unpublishes tracks that are no longer listed here.
 * Comments stay free of quotes and semicolons: the Supabase SQL editor mis-parses them.
 */
export function tracksSeedSql(tracks: readonly Track[] = TRACKS): string {
  const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
  const guides = [...new Set(tracks.flatMap((t) => t.guides))];
  const slugs = tracks.map((t) => q(t.slug)).join(", ");
  const steps = tracks.flatMap((t) => t.guides.map((g, i) => `  (${q(t.slug)}, ${i + 1}, ${q(g)})`));
  return `-- ropros learning tracks and maker pages, part e of 5: The learning tracks
-- Generated by scripts/tracks-seed.ts from lib/tracks.ts. Paste the whole file into the Supabase SQL editor
-- and run it after 10a and 10d. Safe to run again: tracks are updated and their steps rewritten.

do $tracks_check$
declare
  missing text;
begin
  select string_agg(v.slug, ', ') into missing
    from (values ${guides.map((g) => `(${q(g)})`).join(", ")}) as v(slug)
   where not exists (select 1 from public.projects p where p.slug = v.slug and p.is_published);
  if missing is not null then
    raise exception 'guides missing from public.projects: %', missing;
  end if;
end $tracks_check$;

insert into public.learning_tracks (slug, xp_bonus, is_published) values
${tracks.map((t) => `  (${q(t.slug)}, ${t.bonus}, true)`).join(",\n")}
on conflict (slug) do update set xp_bonus = excluded.xp_bonus, is_published = true;

update public.learning_tracks set is_published = false where slug not in (${slugs});

delete from public.learning_track_steps s
 using public.learning_tracks t
 where s.track_id = t.id and t.slug in (${slugs});

insert into public.learning_track_steps (track_id, position, project_id)
select t.id, v.position, p.id
  from (values
${steps.join(",\n")}
  ) as v(track, position, guide)
  join public.learning_tracks t on t.slug = v.track
  join public.projects p on p.slug = v.guide;
`;
}
