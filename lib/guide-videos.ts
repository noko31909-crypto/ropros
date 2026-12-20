/** Guides with a narrated assembly video in /public/guides/videos: <slug>.<locale>.mp4 + .vtt captions, <slug>.jpg poster. */
export const GUIDE_VIDEO_SLUGS = [
  "esp32-wifi-relay-switch", "esp32-touch-light-switch", "esp32-aquarium-thermometer", "esp32-wifi-led-lamp", "esp32-wifi-robot-car",
  "pi5-motion-night-light", "pi5-reaction-duel", "pi-traffic-light-python", "pi5-parking-sensor", "pi5-pomodoro-timer",
] as const;

const SET: ReadonlySet<string> = new Set(GUIDE_VIDEO_SLUGS);

export function hasGuideVideo(slug: string): boolean {
  return SET.has(slug);
}

export function guideVideo(slug: string, locale: string) {
  const base = `/guides/videos/${slug}`;
  return { mp4: `${base}.${locale}.mp4`, vtt: `${base}.${locale}.vtt`, poster: `${base}.jpg` };
}
