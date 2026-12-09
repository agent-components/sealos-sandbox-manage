import { ensureAdminFromEnv } from "./modules/auth/ensure-admin";
import { ensureOAuthClientFromEnv } from "./modules/oauth/oauth.service";
import { startLogRetention } from "./modules/callLogs/retention";
import { startIdleSweeper } from "./modules/sandboxes/idle-sweeper";
import { createServer } from "./server";

async function main() {
  await ensureAdminFromEnv();
  await ensureOAuthClientFromEnv();

  const port = Number(process.env.PORT ?? 3000);
  const server = createServer();

  server.listen(port, "0.0.0.0", () => {
    console.log(`API server listening on http://localhost:${port}`);
    console.log(`tRPC endpoint: http://localhost:${port}/trpc`);
    console.log(`API docs: http://localhost:${port}/api/llm.txt`);
    console.log(`OpenAPI document: http://localhost:${port}/api/openapi.json`);
    console.log(`MCP endpoint: http://localhost:${port}/api/mcp`);
    startIdleSweeper();
    startLogRetention();
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
