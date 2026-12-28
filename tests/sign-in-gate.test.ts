import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gateMessages } from "../lib/i18n/messages/gate.ts";

const page = (p: string) => readFileSync(new URL(`../app/${p}/page.tsx`, import.meta.url), "utf8");

test("every simulator and 3D build is inside the sign-in gate", () => {
  const pages: Array<[string, string]> = [
    ["ftc/simulator", "FtcSimulator"], ["fll/simulator", "FllSimulator"],
    ["workshop", "RoverBuilder"], ["workshop/repair", "Workshop"], ["workshop/build/[slug]", "BenchBuilder"],
  ];
  for (const [path, name] of pages) assert.match(page(path), new RegExp(`<SignInGate [^>]*>\\s*<${name}\\b[\\s\\S]*</SignInGate>`), path);
});

test("the gate has the same texts in all three languages", () => {
  const keys = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [k] : keys(v as object).map((x) => `${k}.${x}`))).sort();
  assert.deepEqual(keys(gateMessages.ru), keys(gateMessages.en));
  assert.deepEqual(keys(gateMessages.kk), keys(gateMessages.en));
});
