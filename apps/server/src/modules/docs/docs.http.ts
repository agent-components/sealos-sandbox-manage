import type { IncomingMessage, ServerResponse } from "node:http";
import { apiDocsMarkdown } from "./markdown";

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "content-type, accept",
};

/** 公开：GET /api/docs — 全文 Markdown，无需鉴权。 */
export async function handleDocsHttp(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const path = (req.url ?? "/").split("?")[0] ?? "/";
  if (path !== "/api/docs" && path !== "/api/docs.md") return false;

  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders);
    res.end();
    return true;
  }

  if (req.method !== "GET") {
    const body = JSON.stringify({ error: "method_not_allowed" });
    res.writeHead(405, {
      ...corsHeaders,
      "content-type": "application/json; charset=utf-8",
      "content-length": Buffer.byteLength(body),
    });
    res.end(body);
    return true;
  }

  const markdown = apiDocsMarkdown();
  res.writeHead(200, {
    ...corsHeaders,
    "content-type": "text/markdown; charset=utf-8",
    "cache-control": "public, max-age=60",
    "content-length": Buffer.byteLength(markdown),
  });
  res.end(markdown);
  return true;
}
