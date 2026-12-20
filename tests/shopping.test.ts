import { test } from "node:test";
import assert from "node:assert/strict";
import { AMPERMARKET, modelNumber, shoppingList, shoppingText, storeLink, storesFor, toShoppingGuide, type ShoppingGuide } from "../lib/shopping.ts";
import { PART_BY_ID } from "../lib/parts-catalog.ts";

const G: ShoppingGuide[] = [
  { slug: "rover", title: "Rover", costUsd: 40, parts: [{ key: "uno", qty: 1 }, { key: "l298n", qty: 1 }, { key: "tt", qty: 2 }] },
  { slug: "mecanum", title: "Mecanum", costUsd: 90, parts: [{ key: "esp32", qty: 1 }, { key: "l298n", qty: 2 }, { key: "tt", qty: 4 }] },
  { slug: "clock", title: "Clock", costUsd: 15, parts: [{ key: "nano", qty: 1 }, { key: "rtc", qty: 1 }] },
];

test("a guide lists each required catalog part once, with the summed quantity", () => {
  const g = toShoppingGuide({ slug: "x", title: "X", costUsd: 10, parts: [
    { key: "resistor", qty: 2, required: false }, { key: "tt", qty: 1, required: true }, { key: "tt", qty: 1, required: true },
    { qty: 1, required: true }, { key: "led", qty: 1, required: false },
  ] });
  assert.deepEqual(g.parts, [{ key: "tt", qty: 2 }]);
});

test("the list holds what the planned builds miss, biggest need per part, most-used parts first", () => {
  const { items, planned, missingPerGuide } = shoppingList(G, ["rover", "mecanum", "gone-guide"], ["uno", "tt"]);
  assert.deepEqual(planned.map((g) => g.slug), ["rover", "mecanum"]);
  assert.deepEqual(items.map((i) => i.key), ["l298n", "esp32"]);
  assert.equal(items[0]!.qty, 2);
  assert.deepEqual(items[0]!.uses.map((u) => u.slug), ["rover", "mecanum"]);
  assert.equal(missingPerGuide.get("rover"), 1);
  assert.equal(missingPerGuide.get("mecanum"), 2);
  assert.equal(shoppingList(G, ["clock"], ["nano", "rtc"]).items.length, 0);
  assert.equal(shoppingList(G, [], []).items.length, 0);
});

test("the copied list is plain text", () => {
  const { items } = shoppingList(G, ["clock"], []);
  assert.equal(shoppingText("List", items), `List\n\n- ${PART_BY_ID.get("nano")!.name} ×1 (Clock)\n- ${PART_BY_ID.get("rtc")!.name} ×1 (Clock)`);
});

test("store links search for the part, encoded, with no tracking or affiliate parameters", () => {
  for (const locale of ["en", "ru", "kk"] as const) {
    const stores = storesFor(locale);
    assert.equal(stores.length, 4);
    for (const s of stores) {
      const url = new URL(s.href("2.9\" E-Paper & more"));
      assert.equal(url.protocol, "https:");
      const params = Object.fromEntries(url.searchParams);
      if (s.id === "ampermarket") assert.deepEqual(params, { s: "2.9\" E-Paper & more", post_type: "product" });
      else assert.deepEqual(Object.values(params), ["2.9\" E-Paper & more"]);
    }
  }
  assert.equal(storesFor("kk")[0]!.id, "ampermarket");
  assert.equal(storesFor("ru")[0]!.id, "ampermarket");
});

test("Ampermarket gets a short Russian or model-number phrase", () => {
  const q = (name: string, ruName?: string, key?: string) => AMPERMARKET.query!({ name, ...(ruName ? { ruName } : {}), ...(key ? { key } : {}) });
  assert.equal(q("HC-SR04 ultrasonic sensor", "Ультразвуковой датчик HC-SR04"), "HC-SR04");
  assert.equal(q("Resistor (¼ W)", "Резистор (¼ Вт)"), "Резистор");
  assert.equal(q("Tactile push button 6×6 mm", "Тактовая кнопка 6×6 мм"), "Тактовая кнопка");
  assert.equal(q("NPN transistor (2N2222 / BC547)", "NPN-транзистор (2N2222 / BC547)"), "2N2222");
  assert.equal(q("5 V DC fan 40 mm", "Вентилятор 5 В 40 мм"), "Вентилятор");
  assert.equal(q("Raspberry Pi 4 Model B", "Raspberry Pi 4 Model B"), "Raspberry Pi 4");
  assert.equal(q("Raspberry Pi Pico (RP2040)", "Raspberry Pi Pico (RP2040)"), "Raspberry Pi Pico");
  assert.equal(q("Resistor", undefined, "resistor"), PART_BY_ID.get("resistor")!.aliases.find((a) => /[а-яё]/i.test(a)) ?? "Resistor");
  assert.equal(modelNumber("Capacitive soil moisture sensor v1.2"), undefined, "a version is not a model");
  assert.equal(modelNumber("5V relay, 12V lamp"), undefined, "a voltage is not a model");
  const url = new URL(storeLink(AMPERMARKET, { name: "LED 5 mm", ruName: "Светодиод 5 мм (нужен резистор)" }));
  assert.equal(url.host, "ampermarket.kz");
  assert.equal(url.searchParams.get("s"), "Светодиод");
});

test("every part on every guide gets a non-empty Ampermarket phrase", async () => {
  const { allGuideSlugs, getGuide, localizeGuide } = await import("../lib/guides.ts");
  for (const slug of allGuideSlugs()) for (const p of localizeGuide(getGuide(slug)!, "kk").parts) {
    const phrase = AMPERMARKET.query!(p);
    assert.ok(phrase.trim().length >= 2 && phrase.split(" ").length <= 3, `${slug}: ${p.name} -> ${phrase}`);
  }
});

test("every guide on the site can be shopped for", async () => {
  const { allGuideSlugs, getGuide, localizeGuide } = await import("../lib/guides.ts");
  for (const slug of allGuideSlugs()) {
    const g = toShoppingGuide(localizeGuide(getGuide(slug)!, "en"));
    assert.ok(g.parts.length > 0, slug);
    for (const p of g.parts) assert.ok(PART_BY_ID.has(p.key), `${slug}: ${p.key}`);
  }
});
