import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { resolve } from "node:path";

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "content-type, accept",
};

/** 开发态读前端 public；生产构建后该文件在站点目录 dist/public。 */
const candidates = [
  resolve(__dirname, "../../../public/api/llm.txt"),
  resolve(__dirname, "../../../../web/public/api/llm.txt"),
];

function readLlmTxt() {
  for (const file of candidates) {
    try {
      return readFileSync(file);
    } catch {
      continue;
    }
  }
  return null;
}

/** 公开：GET /api/llm.txt — 静态说明，无需鉴权。 */
export async function handleDocsHttp(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const path = (req.url ?? "/").split("?")[0] ?? "/";
  if (path !== "/api/llm.txt") return false;

  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders);
    res.end();
    return true;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    const body = JSON.stringify({ error: "method_not_allowed" });
    res.writeHead(405, {
      ...corsHeaders,
      "content-type": "application/json; charset=utf-8",
      "content-length": Buffer.byteLength(body),
    });
    res.end(body);
    return true;
  }

  const body = readLlmTxt();
  if (!body) {
    res.writeHead(404, corsHeaders);
    res.end();
    return true;
  }

  res.writeHead(200, {
    ...corsHeaders,
    "content-type": "text/plain; charset=utf-8",
    "cache-control": "public, max-age=60",
    "content-length": body.byteLength,
  });
  if (req.method === "HEAD") {
    res.end();
    return true;
  }
  res.end(body);
  return true;
}
