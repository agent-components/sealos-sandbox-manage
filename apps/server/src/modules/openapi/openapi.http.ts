import type { IncomingMessage, ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { PublicUser } from "../auth/users";
import { noteApiTokenUse, resolveOpenApiActor } from "../tokens/token.service";
import { jsonError, jsonOk, sendJson } from "../errors/response";
import { recordCall } from "../callLogs/audit";
import { openApiDocument } from "./document";
import { parsePageQuery } from "../../infrastructure/page";
import { AuthError } from "../sealos/errors";
import { bindBearerToken } from "../auth/bind-request";
import { readBearerToken } from "../auth/token";
import * as billingService from "../billing/billing.service";
import * as sandboxService from "../sandboxes/sandbox.service";
import * as templateService from "../templates/template.service";
import { primaryDiskGi } from "../templates/schema";
import type { Template } from "../templates/schema";

const maxBodyBytes = 2_000_000;

type RouteArgs = Record<string, unknown>;

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
    size += buffer.length;
    if (size > maxBodyBytes) {
      throw new AuthError("请求体过大", 413);
    }
    chunks.push(buffer);
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text) return {};
  return JSON.parse(text) as unknown;
}

async function requireOpenApiUser(
  req: IncomingMessage,
  operation: string
): Promise<{ user: PublicUser; token: string }> {
  const token = readBearerToken(req);
  if (!token) {
    throw new AuthError("需要访问令牌", 401);
  }
  const actor = await resolveOpenApiActor(token);
  if (!actor) {
    throw new AuthError("需要访问令牌", 401);
  }
  if (!actor.permissions.includes(operation)) {
    throw new AuthError("没有该接口权限", 403);
  }
  noteApiTokenUse(token);
  bindBearerToken(token);
  return { user: actor.user, token };
}

type OpenApiRunOpts = {
  operation: string;
  method: string;
  path: string;
  arguments: RouteArgs;
  run: (
    user: PublicUser,
    token: string
  ) => Promise<{ status: number; body: unknown; stream?: Response }>;
};

/** 普通 OpenAPI：鉴权执行，不写调用日志。 */
async function runOpenApi(
  req: IncomingMessage,
  opts: OpenApiRunOpts
): Promise<{ status: number; body?: unknown; stream?: Response }> {
  try {
    const { user, token } = await requireOpenApiUser(req, opts.operation);
    return await opts.run(user, token);
  } catch (error) {
    const mapped = jsonError(error);
    return { status: mapped.status, body: mapped.body };
  }
}

/** 仅 fs 七工具：鉴权执行并写入调用日志。 */
async function runAudited(
  req: IncomingMessage,
  opts: OpenApiRunOpts
): Promise<{ status: number; body?: unknown; stream?: Response }> {
  const started = Date.now();
  try {
    const { user, token } = await requireOpenApiUser(req, opts.operation);
    const outcome = await opts.run(user, token);
    try {
      await recordCall({
        operation: opts.operation,
        method: opts.method,
        path: opts.path,
        arguments: opts.arguments,
        status: outcome.status,
        result: outcome.stream ? null : outcome.body,
        username: user.username,
        startedAt: started,
      });
    } catch (logError) {
      // 缺 sandboxId 等日志错误不应吞掉业务结果，但必须打出来
      console.error("写入调用日志失败", logError);
    }
    return outcome;
  } catch (error) {
    const mapped = jsonError(error);
    let username: string | undefined;
    try {
      const token = readBearerToken(req);
      if (token) {
        const actor = await resolveOpenApiActor(token);
        username = actor?.user.username;
      }
    } catch {
      // ignore
    }
    try {
      await recordCall({
        operation: opts.operation,
        method: opts.method,
        path: opts.path,
        arguments: opts.arguments,
        status: mapped.status,
        result: mapped.body,
        username,
        startedAt: started,
      });
    } catch (logError) {
      console.error("写入调用日志失败", logError);
    }
    return { status: mapped.status, body: mapped.body };
  }
}

async function pipeWebStream(res: ServerResponse, response: Response) {
  const headers: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    headers[key] = value;
  });
  res.writeHead(response.status, headers);
  if (!response.body) {
    res.end();
    return;
  }
  const nodeStream = Readable.fromWeb(
    response.body as import("stream/web").ReadableStream
  );
  await pipeline(nodeStream, res);
}

function sandboxIdFromPath(segments: string[]): string | null {
  if (segments[0] !== "sandboxes" || !segments[1]) return null;
  return segments[1];
}

function templateListItem(template: Template) {
  return {
    id: template.id,
    name: template.name,
    description: template.description ?? null,
    image: template.image,
    cpu: template.cpu,
    memoryGi: template.memoryGi,
    diskGi: primaryDiskGi(template.storage),
    owner: template.owner,
    ownerName: template.ownerName ?? null,
  };
}

/** 创建结果：完整字段，镜像仓库密码不回传明文。 */
function templateCreatedItem(template: Template) {
  const registry = template.imageRegistry;
  return {
    id: template.id,
    name: template.name,
    description: template.description ?? null,
    image: template.image,
    imageRegistry: registry
      ? {
          username: registry.username,
          serverAddress: registry.serverAddress,
          hasPassword: Boolean(registry.password || registry.hasPassword),
        }
      : null,
    launchCommand: template.launchCommand ?? null,
    cpu: template.cpu,
    memoryGi: template.memoryGi,
    replicas: template.replicas,
    autoShutdown: template.autoShutdown,
    idleMinutes: template.idleMinutes,
    ports: template.ports,
    env: template.env,
    storage: template.storage,
    configMap: template.configMap,
    owner: template.owner,
    createdAt: template.createdAt ?? null,
    updatedAt: template.updatedAt ?? null,
  };
}

function parseListQuery(url: URL) {
  const tag = url.searchParams
    .getAll("tag")
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);
  const page = parsePageQuery(url.searchParams);
  return {
    tag,
    q: url.searchParams.get("q") ?? undefined,
    keyword: url.searchParams.get("keyword") ?? undefined,
    templateId: url.searchParams.get("templateId") ?? undefined,
    state: url.searchParams.get("state") ?? undefined,
    current: page.current,
    pageSize: page.pageSize,
  };
}

async function dispatchOpenApi(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string
): Promise<boolean> {
  const method = req.method ?? "GET";
  const segments = pathname.replace(/^\/+/, "").split("/").filter(Boolean);

  if (segments[0] === "billing" && method === "GET") {
    const url = new URL(req.url ?? "/", "http://localhost");
    const args = {
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
    };
    const outcome = await runOpenApi(req, {
      operation: "getBilling",
      method: "GET",
      path: "/billing",
      arguments: args,
      run: async (user) => {
        const result = await billingService.getBillingReportForUser(
          user.username,
          args
        );
        if (!result.ok) {
          return { status: result.status, body: { error: result.error } };
        }
        return { status: 200, body: result.report };
      },
    });
    sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
    return true;
  }

  if (segments[0] === "templates" && segments.length === 1) {
    if (method === "GET") {
      const url = new URL(req.url ?? "/", "http://localhost");
      const page = parsePageQuery(url.searchParams);
      const args = {
        q: url.searchParams.get("q") ?? undefined,
        current: page.current,
        pageSize: page.pageSize ?? undefined,
      };
      const outcome = await runOpenApi(req, {
        operation: "listTemplates",
        method: "GET",
        path: "/templates",
        arguments: args,
        run: async (user) => {
          const pageResult = await templateService.listTemplates(
            user.username,
            args
          );
          return {
            status: 200,
            body: {
              list: pageResult.list.map(templateListItem),
              total: pageResult.total,
            },
          };
        },
      });
      sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
      return true;
    }
    if (method === "POST") {
      const raw = await readJsonBody(req);
      const args =
        raw && typeof raw === "object" && !Array.isArray(raw)
          ? (raw as RouteArgs)
          : {};
      const outcome = await runOpenApi(req, {
        operation: "createTemplate",
        method: "POST",
        path: "/templates",
        arguments: args,
        run: async (user) => {
          const created = await templateService.createTemplateForUser(
            user.username,
            raw
          );
          if ("error" in created) {
            return { status: created.status, body: { error: created.error } };
          }
          return {
            status: created.status,
            body: { template: templateCreatedItem(created.template) },
          };
        },
      });
      sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
      return true;
    }
  }

  if (segments[0] === "templates" && segments.length === 2) {
    const id = decodeURIComponent(segments[1] ?? "");
    if (method === "GET") {
      const outcome = await runOpenApi(req, {
        operation: "getTemplate",
        method: "GET",
        path: "/templates/{id}",
        arguments: { id },
        run: async (user) => {
          const found = await templateService.getTemplateById(
            user.username,
            id
          );
          if ("error" in found) {
            return { status: found.status, body: { error: found.error } };
          }
          return {
            status: found.status,
            body: { template: templateCreatedItem(found.template) },
          };
        },
      });
      sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
      return true;
    }
    if (method === "PATCH") {
      const raw = await readJsonBody(req);
      const args =
        raw && typeof raw === "object" && !Array.isArray(raw)
          ? (raw as RouteArgs)
          : {};
      const outcome = await runOpenApi(req, {
        operation: "updateTemplate",
        method: "PATCH",
        path: "/templates/{id}",
        arguments: { id, ...args },
        run: async (user) => {
          const updated = await templateService.updateTemplateForUser(
            user.username,
            id,
            raw
          );
          if ("error" in updated) {
            return { status: updated.status, body: { error: updated.error } };
          }
          return {
            status: updated.status,
            body: { template: templateCreatedItem(updated.template) },
          };
        },
      });
      sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
      return true;
    }
    if (method !== "DELETE") return false;
    const outcome = await runOpenApi(req, {
      operation: "deleteTemplate",
      method: "DELETE",
      path: "/templates/{id}",
      arguments: { id },
      run: async (user) => {
        const deleted = await templateService.deleteTemplateForUser(
          user.username,
          id
        );
        if ("error" in deleted) {
          return { status: deleted.status, body: { error: deleted.error } };
        }
        return { status: deleted.status, body: { ok: true } };
      },
    });
    sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
    return true;
  }

  if (segments[0] === "sandboxes" && segments.length === 1) {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (method === "GET") {
      const args = parseListQuery(url);
      const outcome = await runOpenApi(req, {
        operation: "listSandboxes",
        method: "GET",
        path: "/sandboxes",
        arguments: args,
        run: async (user) => {
          const list = await sandboxService.listSandboxes(user.username, args);
          return { status: 200, body: list };
        },
      });
      sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
      return true;
    }
    if (method === "POST") {
      const raw = await readJsonBody(req);
      const args =
        raw && typeof raw === "object" && !Array.isArray(raw)
          ? (raw as RouteArgs)
          : {};
      const outcome = await runOpenApi(req, {
        operation: "createSandbox",
        method: "POST",
        path: "/sandboxes",
        arguments: args,
        run: async (user) => {
          const created = await sandboxService.createSandbox(
            user.username,
            raw
          );
          return { status: created.status, body: created.body };
        },
      });
      sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
      return true;
    }
  }

  const id = sandboxIdFromPath(segments);
  if (id && segments.length === 2) {
    if (method === "GET") {
      const outcome = await runOpenApi(req, {
        operation: "getSandbox",
        method: "GET",
        path: "/sandboxes/{id}",
        arguments: { id },
        run: async (user) => {
          const body = await sandboxService.getSandbox(user.username, id);
          return { status: 200, body };
        },
      });
      sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
      return true;
    }
    if (method === "DELETE") {
      const outcome = await runOpenApi(req, {
        operation: "deleteSandbox",
        method: "DELETE",
        path: "/sandboxes/{id}",
        arguments: { id },
        run: async (user) => {
          const body = await sandboxService.deleteSandbox(user.username, id);
          return { status: 200, body };
        },
      });
      sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
      return true;
    }
  }

  const action = segments[2];
  if (id && action === "stop" && method === "POST") {
    const outcome = await runOpenApi(req, {
      operation: "stopSandbox",
      method: "POST",
      path: "/sandboxes/{id}/stop",
      arguments: { id },
      run: async (user) => {
        const body = await sandboxService.stopSandbox(user.username, id);
        return { status: 200, body };
      },
    });
    sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
    return true;
  }

  if (id && action === "resume" && method === "POST") {
    const outcome = await runOpenApi(req, {
      operation: "resumeSandbox",
      method: "POST",
      path: "/sandboxes/{id}/resume",
      arguments: { id },
      run: async (user) => {
        const body = await sandboxService.resumeSandbox(user.username, id);
        return { status: 200, body };
      },
    });
    sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
    return true;
  }

  if (id && action === "sync-template" && method === "POST") {
    const outcome = await runOpenApi(req, {
      operation: "syncSandboxFromTemplate",
      method: "POST",
      path: "/sandboxes/{id}/sync-template",
      arguments: { id },
      run: async (user) => {
        const body = await sandboxService.syncSandboxTemplate(
          user.username,
          id
        );
        return { status: 200, body };
      },
    });
    sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
    return true;
  }

  if (id && action === "commands" && method === "POST") {
    const raw = await readJsonBody(req);
    const args: RouteArgs = { id };
    if (
      raw &&
      typeof raw === "object" &&
      !Array.isArray(raw) &&
      "command" in raw
    ) {
      args.command = (raw as { command: unknown }).command;
    }
    const outcome = await runOpenApi(req, {
      operation: "runSandboxCommand",
      method: "POST",
      path: "/sandboxes/{id}/commands",
      arguments: args,
      run: async (user, token) => {
        const body = await sandboxService.runSandboxCommand(
          user.username,
          token,
          id,
          raw
        );
        return { status: 200, body };
      },
    });
    sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
    return true;
  }

  if (id && action === "artifacts" && method === "GET") {
    const url = new URL(req.url ?? "/", "http://localhost");
    const path = url.searchParams.get("path") ?? "";
    const outcome = await runOpenApi(req, {
      operation: "getSandboxArtifact",
      method: "GET",
      path: "/sandboxes/{id}/artifacts",
      arguments: { id, path },
      run: async (user, token) => {
        const opened = await sandboxService.getSandboxArtifact(
          user.username,
          token,
          id,
          path
        );
        if (opened.kind === "stream") {
          return {
            status: opened.response.status,
            body: undefined,
            stream: opened.response,
          };
        }
        return {
          status: opened.response.status,
          body: opened.response.body as unknown,
        };
      },
    });
    if (outcome.stream) {
      await pipeWebStream(res, outcome.stream);
      return true;
    }
    sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
    return true;
  }

  if (segments[0] === "fs" && segments.length === 2 && method === "POST") {
    const op = segments[1]!;
    const raw = await readJsonBody(req);
    const body =
      raw && typeof raw === "object" && !Array.isArray(raw)
        ? (raw as RouteArgs)
        : {};
    const sandboxId =
      typeof body.sandbox_id === "string" ? body.sandbox_id.trim() : "";
    if (!sandboxId) {
      sendJson(res, jsonOk({ error: "缺少参数 sandbox_id" }, { status: 400 }));
      return true;
    }

    const runners: Record<
      string,
      {
        operation: string;
        run: (
          user: PublicUser,
          token: string
        ) => Promise<{ status: number; body: unknown }>;
      }
    > = {
      read_file: {
        operation: "fsRead",
        run: async (user, token) => ({
          status: 200,
          body: await sandboxService.fsRead(
            user.username,
            token,
            sandboxId,
            raw
          ),
        }),
      },
      write_file: {
        operation: "fsWrite",
        run: async (user, token) => ({
          status: 200,
          body: await sandboxService.fsWrite(
            user.username,
            token,
            sandboxId,
            raw
          ),
        }),
      },
      edit_file: {
        operation: "fsEdit",
        run: async (user, token) => ({
          status: 200,
          body: await sandboxService.fsEdit(
            user.username,
            token,
            sandboxId,
            raw
          ),
        }),
      },
      delete_file: {
        operation: "fsDelete",
        run: async (user, token) => ({
          status: 200,
          body: await sandboxService.fsDelete(
            user.username,
            token,
            sandboxId,
            raw
          ),
        }),
      },
      grep_file: {
        operation: "fsGrep",
        run: async (user, token) => ({
          status: 200,
          body: await sandboxService.fsGrep(
            user.username,
            token,
            sandboxId,
            raw
          ),
        }),
      },
      glob_file: {
        operation: "fsGlob",
        run: async (user, token) => ({
          status: 200,
          body: await sandboxService.fsGlob(
            user.username,
            token,
            sandboxId,
            raw
          ),
        }),
      },
      exec: {
        operation: "fsExec",
        run: async (user, token) => ({
          status: 200,
          body: await sandboxService.fsExec(
            user.username,
            token,
            sandboxId,
            raw
          ),
        }),
      },
    };

    const runner = runners[op];
    if (!runner) return false;

    const outcome = await runAudited(req, {
      operation: runner.operation,
      method: "POST",
      path: `/fs/${op}`,
      // 保证调用日志能抽出 sandboxId（body 可能只有 sandbox_id）
      arguments: { ...body, sandbox_id: sandboxId, id: sandboxId },
      run: runner.run,
    });
    sendJson(res, jsonOk(outcome.body, { status: outcome.status }));
    return true;
  }

  return false;
}

export async function handleOpenApiHttp(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const rawPath = (req.url ?? "/").split("?")[0] ?? "/";

  if (rawPath === "/api/openapi.json" && req.method === "GET") {
    sendJson(res, jsonOk(openApiDocument()));
    return true;
  }

  if (rawPath === "/api/openapi" || rawPath.startsWith("/api/openapi/")) {
    const subPath =
      rawPath === "/api/openapi" ? "/" : rawPath.slice("/api/openapi".length);
    const handled = await dispatchOpenApi(req, res, subPath);
    if (!handled) {
      sendJson(res, jsonOk({ error: "未找到接口" }, { status: 404 }));
    }
    return true;
  }

  return false;
}
