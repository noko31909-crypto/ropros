import type { NextRequest } from "next/server";
import { handleMcp } from "@/lib/mcp/protocol";
import { rateLimit } from "@/lib/rate-limit";
import { isJsonRequest } from "@/lib/request-guard";
import { siteUrl } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64 * 1024;
/** Claude calls from a few shared addresses, so one address is many people. */
const PER_MINUTE = 600;

const json = (body: unknown, status: number, headers: Record<string, string> = {}) => Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
const error = (status: number, code: number, message: string, headers?: Record<string, string>) => json({ jsonrpc: "2.0", id: null, error: { code, message } }, status, headers);

/** POST /api/mcp: the ropros MCP server (lib/mcp). Public and read-only; it ignores cookies, so there is no session to abuse. */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin !== null && ![siteUrl().origin, req.nextUrl.origin, "https://claude.ai"].includes(origin)) return error(403, -32600, "Origin not allowed");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  const limit = rateLimit(`mcp:${ip}`, PER_MINUTE);
  if (!limit.ok) return error(429, -32600, "Too many requests. Try again shortly.", { "Retry-After": String(limit.retryAfter) });

  if (!isJsonRequest(req)) return error(415, -32600, "Send JSON with Content-Type: application/json.");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return error(413, -32600, "Request too large");
  let body: unknown;
  try {
    const text = await req.text();
    if (Buffer.byteLength(text) > MAX_BODY_BYTES) return error(413, -32600, "Request too large");
    body = JSON.parse(text);
  } catch {
    return error(400, -32700, "Body must be valid JSON.");
  }
  const reply = handleMcp(body, req.headers, siteUrl());
  return reply.body ? json(reply.body, reply.status) : new Response(null, { status: reply.status });
}
