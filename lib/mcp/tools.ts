import { z } from "zod";
import type { Locale } from "../i18n/config.ts";
import { DIFFICULTIES, PLATFORMS } from "../content/schema.ts";
import { matchProjects, type MatchResult } from "../finder/match.ts";
import { canonicalPart, normalizeText } from "../finder/normalize.ts";
import { PROJECTS } from "../finder/projects-data.ts";
import { allGuideSlugs, getGuide, localizeGuide, type Guide } from "../guides.ts";
import { checkCircuit } from "../hardware/check.ts";
import { COMPONENTS, getComponent } from "../hardware/components.ts";
import { COMPONENT_IDS, isComponentId, type ComponentId } from "../hardware/ids.ts";
import { searchSite } from "../search.ts";
import { shoppingList, storeLink, storesFor, toShoppingGuide } from "../shopping.ts";

/**
 * The tools of the ropros MCP server (app/api/mcp). Read-only and public: they answer from the guide files,
 * the finder and the circuit checker, and never touch accounts or the database.
 */
export type ToolResult = { ok: true; data: Record<string, unknown> } | { ok: false; message: string };

const Lang = z.enum(["en", "ru", "kk"]).default("en").describe("Language of the texts: English, Russian or Kazakh");
const PartName = z.string().trim().min(1).max(80);
const Slug = z.string().trim().regex(/^[a-z0-9-]{3,64}$/);
const Id = z.string().regex(/^[a-z][a-z0-9_]{0,23}$/);
const Endpoint = z.string().regex(/^[a-z][a-z0-9_]{0,23}\.[A-Za-z0-9_+\-/.]{1,16}$/);

const guideUrl = (slug: string, base: URL) => new URL(`/projects/${slug}`, base).toString();
const card = (g: Guide, lang: Locale, base: URL) => ({
  slug: g.slug, title: g.title[lang], summary: g.summary[lang], board: g.board, difficulty: g.difficulty,
  hours: g.hours, approx_cost_usd: g.costUsd, url: guideUrl(g.slug, base),
});
const unknownBuild = (slug: string): ToolResult => ({ ok: false, message: `There is no build "${slug}". Use find_builds or search_builds to get a slug.` });

type Tool<S extends z.ZodType = z.ZodType> = { title: string; description: string; input: S; run: (args: z.output<S>, base: URL) => ToolResult };
const tool = <S extends z.ZodType>(t: Tool<S>) => t as unknown as Tool;

export const TOOLS: Readonly<Record<string, Tool>> = {
  find_builds: tool({
    title: "Find builds for my parts",
    description: "Which ropros builds can be made from the parts the user owns. Returns builds that are ready to make and builds that miss one or two small parts, with the missing parts named.",
    input: z.object({
      parts: z.array(PartName).min(1).max(60).describe('Parts the user owns: English names in the singular, without quantities, e.g. ["Arduino Uno", "HC-SR04", "L298N", "TT motor"]'),
      limit: z.number().int().min(1).max(20).default(8).describe("Most builds to return in each list"),
      lang: Lang,
    }).strict(),
    run: ({ parts, limit, lang }, base) => {
      const r = matchProjects(PROJECTS, parts);
      const show = (list: MatchResult[]) => list.slice(0, limit).flatMap((m) => {
        const g = getGuide(m.project_id);
        return g ? [{ ...card(g, lang, base), uses: m.owned, missing: m.missing }] : [];
      });
      return { ok: true, data: { ready: show(r.ready), almost: show(r.close_matches), ready_total: r.ready.length, almost_total: r.close_matches.length, unrecognized_parts: r.unrecognized } };
    },
  }),

  search_builds: tool({
    title: "Search builds",
    description: "Search the ropros builds by topic, part or board, e.g. \"line follower\" or \"weather station\". Without a query it lists builds, filtered by platform and difficulty.",
    input: z.object({
      query: z.string().trim().max(120).optional(),
      platform: z.enum(PLATFORMS).optional(),
      difficulty: z.enum(DIFFICULTIES).optional(),
      limit: z.number().int().min(1).max(30).default(10),
      lang: Lang,
    }).strict(),
    run: ({ query, platform, difficulty, limit, lang }, base) => {
      const slugs = query
        ? searchSite(query, lang, [], { guides: 1000, parts: 0, pages: 0 }).map((h) => h.href.replace("/projects/", ""))
        : allGuideSlugs();
      const found = slugs.flatMap((s) => getGuide(s) ?? [])
        .filter((g) => (!platform || g.platform === platform) && (!difficulty || g.difficulty === difficulty));
      return { ok: true, data: { total: found.length, builds: found.slice(0, limit).map((g) => card(g, lang, base)) } };
    },
  }),

  get_build: tool({
    title: "Get a build",
    description: "Everything needed to make one build: parts, every wire, steps with what to expect, code, troubleshooting and safety notes. Pass the verification and safety notes on to the user.",
    input: z.object({ slug: Slug.describe("Slug from find_builds or search_builds"), lang: Lang }).strict(),
    run: ({ slug, lang }, base) => {
      const guide = getGuide(slug);
      if (!guide) return unknownBuild(slug);
      const g = localizeGuide(guide, lang);
      return { ok: true, data: {
        ...card(guide, lang, base),
        verification: g.verification, safety: g.safety,
        parts: g.parts.map((p) => ({ name: p.name, qty: p.qty, spec: p.spec, role: p.role, optional: p.optional })),
        wiring: g.wiring, steps: g.steps, code: g.code, troubleshooting: g.troubleshooting,
      } };
    },
  }),

  shopping_list: tool({
    title: "Shopping list",
    description: "What to buy for one or more builds, minus the parts the user already owns. Links open each shop's own search; ropros has no prices for single parts.",
    input: z.object({
      builds: z.array(Slug).min(1).max(20).describe("Build slugs"),
      owned: z.array(PartName).max(60).default([]).describe("Parts the user already has, named as in find_builds"),
      lang: Lang,
    }).strict(),
    run: ({ builds, owned, lang }) => {
      const guides: ReturnType<typeof localizeGuide>[] = [];
      for (const slug of builds) {
        const g = getGuide(slug);
        if (!g) return unknownBuild(slug);
        guides.push(localizeGuide(g, lang));
      }
      const { items } = shoppingList(guides.map(toShoppingGuide), builds, owned.map((p) => canonicalPart(p).key));
      return { ok: true, data: { items: items.map((i) => ({
        name: i.name, qty: i.qty, for_builds: i.uses.map((u) => u.slug),
        shops: Object.fromEntries(storesFor(lang).map((s) => [s.name, storeLink(s, { name: i.name, key: i.key })])),
      })) } };
    },
  }),

  get_component: tool({
    title: "Component pins",
    description: "Pins, logic level and supply range of a board or module, with the component ids and pin names that check_wiring needs.",
    input: z.object({ name: PartName.describe('Name or id, e.g. "ESP32" or "hc-sr04"') }).strict(),
    run: ({ name }) => {
      const found = findComponents(name);
      if (!found.length) return { ok: false, message: `No component matches "${name}". Known ids: ${COMPONENT_IDS.join(", ")}` };
      return { ok: true, data: { components: found.map((id) => {
        const c = getComponent(id);
        return {
          id, name: c.name, kind: c.kind, ...(c.logicVolts ? { logic_volts: c.logicVolts } : {}), ...(c.kind === "board" ? { five_volt_tolerant: !!c.fiveVoltTolerant } : {}),
          ...(c.supply ? { supply_volts: c.supply } : {}), pins: c.pins.map((p) => ({ id: p.id, role: p.role, ...(p.volts ? { volts: p.volts } : {}), ...(p.caps ? { can: p.caps } : {}), ...(p.label ? { label: p.label } : {}) })),
        };
      }) } };
    },
  }),

  check_wiring: tool({
    title: "Check wiring",
    description: "Checks a circuit before it is powered: wrong voltage on a pin, short circuits, missing ground, pins that cannot do the job. Get ids and pin names from get_component first. An automatic check, not a guarantee.",
    input: z.object({
      board: z.string().max(40).describe('Component id of the main board, e.g. "arduino-uno". Its instance id in connections is "board".'),
      instances: z.array(z.object({ id: Id, component: z.string().max(40) }).strict()).min(1).max(24).describe('The other electrical parts, e.g. [{"id":"us","component":"hc-sr04"}]'),
      connections: z.array(z.object({ from: Endpoint, to: Endpoint }).strict()).min(1).max(60).describe('Every wire, e.g. [{"from":"board.5V","to":"us.VCC"}]'),
    }).strict(),
    run: ({ board, instances, connections }) => {
      const parts = new Set<ComponentId>();
      for (const id of [board, ...instances.map((i) => i.component)]) {
        if (!isComponentId(id)) return { ok: false, message: `Unknown component id "${id}". Use get_component to find it.` };
        parts.add(id);
      }
      const boardId = board as ComponentId;
      if (getComponent(boardId).kind !== "board") return { ok: false, message: `"${board}" is not a board.` };
      const issues = checkCircuit({
        board: boardId, platform: boardId.startsWith("esp") ? "esp32" : boardId.startsWith("raspberry") ? "raspberry_pi" : "arduino",
        instances: instances.map((i) => ({ id: i.id, component: i.component as ComponentId })),
        connections: connections.map((c) => ({ ...c, color: "gray" as const })),
        parts: [...parts].map((component) => ({ component, qty: 1, spec: NO_TEXT, role: NO_TEXT })), code: [],
      }, getComponent);
      return { ok: true, data: { passed: !issues.some((i) => i.level === "error"), issues, note: "Automatic check against the component registry. Compare with the datasheets before powering the circuit." } };
    },
  }),
};

const NO_TEXT = { en: "-", ru: "-", kk: "-" };

/** Registry ids for a name: the exact id, else the same part in the catalog, else every word of the name matching. */
function findComponents(name: string): ComponentId[] {
  const id = name.toLowerCase();
  if (isComponentId(id)) return [id];
  const part = canonicalPart(name);
  const same = part.category === "Other" ? [] : COMPONENT_IDS.filter((c) => COMPONENTS[c].finderPartId === part.key);
  const words = normalizeText(name).split(" ").filter(Boolean);
  const byName = words.length ? COMPONENT_IDS.filter((c) => { const n = normalizeText(`${c} ${COMPONENTS[c].name}`); return words.every((w) => n.includes(w)); }) : [];
  return [...new Set([...same, ...byName])].slice(0, 4);
}
