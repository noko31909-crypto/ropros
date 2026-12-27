import { test } from "node:test";
import assert from "node:assert/strict";
import { handleMcp } from "../lib/mcp/protocol.ts";

const BASE = new URL("https://ropros.example");
const NEW = "2026-07-28";
type Body = { result?: Record<string, any>; error?: { code: number; data?: any } };
const send = (method: string, params: Record<string, unknown> = {}, headers: Record<string, string> = {}) => {
  const r = handleMcp({ jsonrpc: "2.0", id: 1, method, params }, new Headers(headers), BASE);
  return { status: r.status, body: r.body as Body };
};
const modern = (method: string, params: Record<string, unknown> = {}, headers: Record<string, string> = {}) =>
  send(method, { ...params, _meta: { "io.modelcontextprotocol/protocolVersion": NEW } }, { "MCP-Protocol-Version": NEW, "Mcp-Method": method, ...(params.name ? { "Mcp-Name": String(params.name) } : {}), ...headers });
const call = (name: string, args: Record<string, unknown>) => {
  const r = send("tools/call", { name, arguments: args }).body.result!;
  return { error: r.isError as boolean, text: r.content[0].text as string, get data() { return JSON.parse(r.content[0].text); } };
};

test("older clients initialize, and an unknown version gets the newest one that has a handshake", () => {
  assert.equal(send("initialize", { protocolVersion: "2025-06-18" }).body.result!.protocolVersion, "2025-06-18");
  assert.equal(send("initialize", { protocolVersion: "1999-01-01" }).body.result!.protocolVersion, "2025-11-25");
  assert.equal(handleMcp({ jsonrpc: "2.0", method: "notifications/initialized" }, new Headers(), BASE).status, 202);
});

test("current clients need no handshake, but their headers must match the body", () => {
  const d = modern("server/discover");
  assert.equal(d.body.result!.resultType, "complete");
  assert.ok(d.body.result!.supportedVersions.includes(NEW));
  assert.equal(modern("tools/list").status, 200);
  assert.equal(modern("tools/list", {}, { "Mcp-Method": "tools/call" }).body.error!.code, -32020);
  assert.equal(modern("tools/call", { name: "get_build" }, { "Mcp-Name": "find_builds" }).status, 400);
  assert.equal(modern("nope").status, 404);
  const old = send("tools/list", {}, { "MCP-Protocol-Version": "1900-01-01" });
  assert.deepEqual([old.status, old.body.error!.code], [400, -32022]);
});

test("malformed messages, unknown tools and bad arguments are refused", () => {
  for (const bad of [null, [], "x", { id: 1, method: "ping" }]) assert.equal(handleMcp(bad, new Headers(), BASE).status, 400);
  for (const name of ["nope", "constructor", "__proto__"]) assert.equal(send("tools/call", { name }).body.error!.code, -32602);
  assert.ok(call("find_builds", { parts: [] }).error);
  assert.ok(call("find_builds", { parts: ["Arduino Uno"], extra: 1 }).error);
  assert.ok(call("get_build", { slug: "no-such-build" }).error);
});

test("every tool is read-only and describes its input", () => {
  const { tools } = send("tools/list").body.result!;
  assert.equal(tools.length, 6);
  for (const t of tools) {
    assert.equal(t.annotations.readOnlyHint, true, t.name);
    assert.equal(t.inputSchema.type, "object", t.name);
    assert.ok(!(t.inputSchema.required ?? []).includes("lang"), t.name);
  }
});

test("from a box of parts to a build, its wiring and what is left to buy", () => {
  const owned = ["Arduino Uno", "TT motor", "L298N", "Robot Chassis", "HC-SR04", "18650 battery"];
  const found = call("find_builds", { parts: owned, limit: 20 }).data;
  const rover = [...found.ready, ...found.almost].find((b: { slug: string }) => b.slug === "four-wheel-drive-rover");
  assert.ok(rover);
  assert.equal(rover.url, "https://ropros.example/projects/four-wheel-drive-rover");
  const build = call("get_build", { slug: rover.slug, lang: "ru" }).data;
  assert.equal(build.wiring.length, 23);
  assert.match(build.verification, /[а-я]/);
  assert.ok(build.code[0].source.includes("HC-SR04"));
  const all = call("shopping_list", { builds: [rover.slug] }).data.items.length;
  const left = call("shopping_list", { builds: [rover.slug], owned }).data.items;
  assert.ok(left.length < all);
  assert.ok(!left.some((i: { name: string }) => /Arduino/.test(i.name)));
});

test("search finds builds in three languages and filters them", () => {
  assert.ok(call("search_builds", { query: "rover" }).data.total > 0);
  assert.ok(call("search_builds", { query: "ровер", lang: "ru" }).data.total > 0);
  const esp = call("search_builds", { platform: "esp32", limit: 30 }).data;
  assert.ok(esp.total > 0 && esp.builds.every((b: { board: string }) => /ESP/.test(b.board)));
});

test("the wiring checker catches 5 V on an ESP32 pin and passes a correct circuit", () => {
  const wires = (echo: string, board: string, power: string, trig: string) => ({
    board, instances: [{ id: "us", component: "hc-sr04" }],
    connections: [{ from: `board.${power}`, to: "us.VCC" }, { from: "us.GND", to: "board.GND" }, { from: `board.${trig}`, to: "us.TRIG" }, { from: "us.ECHO", to: `board.${echo}` }],
  });
  const uno = call("check_wiring", wires("D12", "arduino-uno", "5V", "D11")).data;
  assert.deepEqual([uno.passed, uno.issues], [true, []]);
  const pins = call("get_component", { name: "ESP32" }).data.components[0];
  assert.equal(pins.id, "esp32-devkit");
  const esp = call("check_wiring", wires("GPIO18", "esp32-devkit", "5V", "GPIO5")).data;
  assert.equal(esp.passed, false);
  assert.ok(call("check_wiring", { ...wires("D12", "arduino-uno", "5V", "D11"), board: "hc-sr04" }).error);
});
