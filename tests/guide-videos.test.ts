import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { GUIDE_VIDEO_SLUGS, guideVideo, hasGuideVideo } from "../lib/guide-videos.ts";
import { getGuide } from "../lib/guides.ts";

const LOCALES = ["en", "ru", "kk"] as const;
const file = (url: string) => `public${url}`;

test("every guide video belongs to a real guide and ships in all three languages with captions and a poster", () => {
  for (const slug of GUIDE_VIDEO_SLUGS) {
    assert.ok(getGuide(slug), slug);
    assert.ok(hasGuideVideo(slug));
    for (const locale of LOCALES) {
      const v = guideVideo(slug, locale);
      assert.ok(existsSync(file(v.mp4)) && statSync(file(v.mp4)).size > 100_000, v.mp4);
      assert.ok(readFileSync(file(v.vtt), "utf8").startsWith("WEBVTT"), v.vtt);
      assert.ok(existsSync(file(v.poster)), v.poster);
    }
  }
  assert.equal(hasGuideVideo("no-such-guide"), false);
});

test("the narration script covers each video, and every video ends with the guide's own verification line", () => {
  const script: { slug: string; loc: string; kind: string; text: string }[] = JSON.parse(readFileSync("content/guide-videos/narration.json", "utf8"));
  for (const slug of GUIDE_VIDEO_SLUGS) for (const locale of LOCALES) {
    const parts = script.filter((s) => s.slug === slug && s.loc === locale);
    assert.equal(parts.filter((s) => s.kind === "step").length, getGuide(slug)!.steps.length, `${slug}.${locale}`);
    const outro = parts.find((s) => s.kind === "outro");
    const firstWords = getGuide(slug)!.verification[locale].split(/\s+/).slice(0, 3).join(" ");
    assert.ok(outro?.text.includes(firstWords), `${slug}.${locale} outro states the verification`);
  }
});
