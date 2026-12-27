import { z } from "zod";
import { TOOLS } from "./tools.ts";

/**
 * MCP over Streamable HTTP, written by hand: one stateless POST endpoint with tools only.
 * It speaks the current revision (2026-07-28: no handshake, the version travels in `_meta` and in headers)
 * and the older ones that start with `initialize`. https://modelcontextprotocol.io/specification
 */
const MODERN = "2026-07-28";
const LEGACY = ["2025-11-25", "2025-06-18"];
const VERSIONS = [MODERN, ...LEGACY];
const META = "io.modelcontextprotocol/";

const INSTRUCTIONS = "ropros is a free library of Arduino, ESP32 and Raspberry Pi builds. Start with find_builds when the user lists parts they own, or search_builds for a topic, then get_build for wiring, steps and code. Link the build's page. The builds passed an automatic circuit check but most were not tested on real hardware: repeat the verification and safety notes.";
const INFO = { name: "ropros", title: "ropros", version: "1.0.0" };
const CAPABILITIES = { tools: {} };
const CACHE = { ttlMs: 3_600_000, cacheScope: "public" };

const Message = z.object({
  jsonrpc: z.literal("2.0"),
  id: z.union([z.string().max(200), z.number().int()]).optional(),
  method: z.string().max(100).optional(),
  params: z.record(z.string(), z.unknown()).optional(),
});
const Call = z.object({ name: z.string().max(128), arguments: z.record(z.string(), z.unknown()).default({}) });

export type McpReply = { status: number; body?: Record<string, unknown> };
type Id = string | number | null;
const fail = (status: number, id: Id, code: number, message: string, data?: unknown): McpReply =>
  ({ status, body: { jsonrpc: "2.0", id, error: { code, message, ...(data === undefined ? {} : { data }) } } });

const LIST = Object.entries(TOOLS).map(([name, t]) => ({
  name, title: t.title, description: t.description, inputSchema: z.toJSONSchema(t.input, { io: "input" }),
  annotations: { title: t.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
}));

/** Header values may arrive as =?base64?...?=. */
function header(headers: Headers, name: string): string | null {
  const raw = headers.get(name);
  const b64 = raw && /^=\?base64\?([A-Za-z0-9+/=]*)\?=$/.exec(raw)?.[1];
  return b64 ? Buffer.from(b64, "base64").toString("utf8") : raw;
}

export function handleMcp(input: unknown, headers: Headers, base: URL): McpReply {
  const parsed = Message.safeParse(input);
  if (!parsed.success) return fail(400, null, -32600, "Send one JSON-RPC 2.0 message.");
  const { id, method, params = {} } = parsed.data;
  if (id === undefined || method === undefined) return { status: 202 }; // a notification or a response: nothing to answer

  const meta = params._meta as Record<string, unknown> | undefined;
  const inMeta = meta?.[`${META}protocolVersion`];
  const inHeader = header(headers, "mcp-protocol-version");
  const requested = inMeta ?? (method === "initialize" ? undefined : inHeader ?? undefined);
  if (requested !== undefined && !VERSIONS.includes(requested as string)) {
    return fail(400, id, -32022, "Unsupported protocol version", { supported: VERSIONS, requested: String(requested).slice(0, 40) });
  }
  const modern = requested === MODERN;
  if (modern) {
    const wrong = inMeta !== MODERN || inHeader !== MODERN ? "MCP-Protocol-Version"
      : header(headers, "mcp-method") !== method ? "Mcp-Method"
      : method === "tools/call" && header(headers, "mcp-name") !== params.name ? "Mcp-Name" : null;
    if (wrong) return fail(400, id, -32020, `Header mismatch: ${wrong} does not match the request body`);
  }
  const ok = (result: Record<string, unknown>): McpReply => ({ status: 200, body: { jsonrpc: "2.0", id, result: modern ? { resultType: "complete", ...result } : result } });

  switch (method) {
    case "initialize": {
      const wanted = params.protocolVersion;
      return ok({ protocolVersion: LEGACY.includes(wanted as string) ? wanted : LEGACY[0], capabilities: CAPABILITIES, serverInfo: INFO, instructions: INSTRUCTIONS });
    }
    case "server/discover":
      return ok({ supportedVersions: VERSIONS, capabilities: CAPABILITIES, instructions: INSTRUCTIONS, _meta: { [`${META}serverInfo`]: INFO }, ...CACHE });
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: LIST, ...(modern ? CACHE : {}) });
    case "tools/call": {
      const call = Call.safeParse(params);
      if (!call.success) return fail(200, id, -32602, "Invalid tools/call parameters");
      const tool = Object.hasOwn(TOOLS, call.data.name) ? TOOLS[call.data.name] : undefined;
      if (!tool) return fail(200, id, -32602, `Unknown tool: ${call.data.name}`);
      const args = tool.input.safeParse(call.data.arguments);
      const text = (t: string, isError: boolean) => ok({ content: [{ type: "text", text: t }], isError });
      if (!args.success) return text(`Invalid arguments: ${args.error.issues.slice(0, 5).map((i) => `${i.path.join(".") || "arguments"}: ${i.message}`).join("; ")}`, true);
      const result = tool.run(args.data, base);
      return result.ok ? text(JSON.stringify(result.data), false) : text(result.message, true);
    }
    default:
      return fail(modern ? 404 : 200, id, -32601, "Method not found");
  }
}
