import type { IncomingMessage, ServerResponse } from "node:http";
import { findUserByToken } from "../auth/users";
import { readBearerToken } from "../auth/token";
import { oauthConfig } from "./oauth.config";
import {
  ACCESS_TOKEN_PREFIX,
  OAuthRequestError,
  createConsent,
  exchangeAuthorizationCode,
  getAuthorizationInfo,
  refreshAccessToken,
  resolveOAuthAccessToken,
  revokeOAuthToken,
} from "./oauth.service";
import { OAUTH_SCOPES, OAUTH_SCOPE_GROUPS } from "./scopes";

const maxBodyBytes = 256_000;

const jsonHeaders = { "content-type": "application/json; charset=utf-8" };
const noStoreHeaders = {
  ...jsonHeaders,
  "cache-control": "no-store",
  pragma: "no-cache",
};

async function readRawBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
    size += buffer.length;
    if (size > maxBodyBytes) {
      throw new OAuthRequestError(
        "invalid_request",
        "请求体过大",
        413,
        "BODY_TOO_LARGE"
      );
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function contentType(req: IncomingMessage): string {
  return String(req.headers["content-type"] ?? "").toLowerCase();
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const raw = (await readRawBody(req)).trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new OAuthRequestError(
      "invalid_request",
      "请求体不是合法 JSON",
      400,
      "BODY_INVALID"
    );
  }
}

async function readParams(req: IncomingMessage): Promise<Record<string, string>> {
  const raw = await readRawBody(req);
  if (contentType(req).includes("application/json")) {
    let parsed: unknown;
    try {
      parsed = raw.trim() ? (JSON.parse(raw) as unknown) : {};
    } catch {
      throw new OAuthRequestError(
        "invalid_request",
        "请求体不是合法 JSON",
        400,
        "BODY_INVALID"
      );
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "string") result[key] = value;
      else if (typeof value === "number") result[key] = String(value);
    }
    return result;
  }
  return Object.fromEntries(new URLSearchParams(raw));
}

function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string> = jsonHeaders
): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    ...headers,
    "content-length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function sendOAuthError(res: ServerResponse, error: unknown): void {
  if (error instanceof OAuthRequestError) {
    sendJson(res, error.status, {
      error: error.error,
      error_description: error.message,
      code: error.code,
    });
    return;
  }
  console.error(error);
  sendJson(res, 500, {
    error: "server_error",
    error_description: "服务器内部错误",
    code: "SERVER_ERROR",
  });
}

/** 控制台会话令牌（public.users.token），不是 OAuth access token。 */
async function requireConsoleUser(req: IncomingMessage) {
  const token = readBearerToken(req);
  const user = token ? await findUserByToken(token) : null;
  if (!user) {
    throw new OAuthRequestError(
      "invalid_token",
      "请先登录控制台",
      401,
      "SESSION_REQUIRED"
    );
  }
  return user;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asScopeList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }
  if (typeof value === "string") {
    return value.split(/\s+/).filter(Boolean);
  }
  return [];
}

function sendToken(
  res: ServerResponse,
  payload: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    scope: string[];
  }
): void {
  sendJson(
    res,
    200,
    {
      access_token: payload.accessToken,
      token_type: "Bearer",
      expires_in: payload.expiresIn,
      refresh_token: payload.refreshToken,
      scope: payload.scope.join(" "),
    },
    noStoreHeaders
  );
}

async function handleConsent(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const user = await requireConsoleUser(req);
  const raw = await readJsonBody(req);
  const body =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const decision = body.decision === "deny" ? "deny" : "approve";
  const redirectUrl = await createConsent(user.username, {
    clientId: asString(body.clientId).trim(),
    redirectUri: asString(body.redirectUri),
    scope: asScopeList(body.scope),
    state: asString(body.state),
    codeChallenge: asString(body.codeChallenge),
    codeChallengeMethod: asString(body.codeChallengeMethod) || "S256",
    decision,
  });
  sendJson(res, 200, { redirectUrl }, noStoreHeaders);
}

async function handleAuthorizeInfo(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const url = new URL(req.url ?? "/", "http://localhost");
  const info = await getAuthorizationInfo({
    clientId: url.searchParams.get("client_id") ?? "",
    redirectUri: url.searchParams.get("redirect_uri") ?? "",
    scope: (url.searchParams.get("scope") ?? "").split(/\s+/).filter(Boolean),
    state: url.searchParams.get("state") ?? "",
    codeChallenge: url.searchParams.get("code_challenge") ?? "",
    codeChallengeMethod:
      url.searchParams.get("code_challenge_method") ?? "S256",
  });
  sendJson(res, 200, info);
}

async function handleToken(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const params = await readParams(req);
  const clientId = asString(params.client_id).trim();
  const grantType = asString(params.grant_type).trim();

  if (!clientId) {
    throw new OAuthRequestError(
      "invalid_request",
      "缺少 client_id",
      400,
      "CLIENT_ID_REQUIRED"
    );
  }

  if (grantType === "authorization_code") {
    const code = asString(params.code);
    const redirectUri = asString(params.redirect_uri);
    const codeVerifier = asString(params.code_verifier);
    if (!code || !redirectUri || !codeVerifier) {
      throw new OAuthRequestError(
        "invalid_request",
        "缺少 code、redirect_uri 或 code_verifier",
        400,
        "PARAMS_MISSING"
      );
    }
    const payload = await exchangeAuthorizationCode({
      code,
      clientId,
      redirectUri,
      codeVerifier,
    });
    sendToken(res, payload);
    return;
  }

  if (grantType === "refresh_token") {
    const refreshToken = asString(params.refresh_token);
    if (!refreshToken) {
      throw new OAuthRequestError(
        "invalid_request",
        "缺少 refresh_token",
        400,
        "PARAMS_MISSING"
      );
    }
    const payload = await refreshAccessToken({
      refreshToken,
      clientId,
      scope: params.scope ? asScopeList(params.scope) : undefined,
    });
    sendToken(res, payload);
    return;
  }

  throw new OAuthRequestError(
    "unsupported_grant_type",
    "不支持的 grant_type",
    400,
    "GRANT_UNSUPPORTED"
  );
}

async function handleRevoke(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const params = await readParams(req);
  const token = asString(params.token);
  if (!token) {
    throw new OAuthRequestError(
      "invalid_request",
      "缺少 token",
      400,
      "PARAMS_MISSING"
    );
  }
  await revokeOAuthToken({
    token,
    clientId: params.client_id ? asString(params.client_id) : undefined,
  });
  res.writeHead(200, { "content-length": "0", ...noStoreHeaders });
  res.end();
}

async function handleUserInfo(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  const token = readBearerToken(req);
  if (!token || !token.startsWith(ACCESS_TOKEN_PREFIX)) {
    throw new OAuthRequestError(
      "invalid_token",
      "缺少访问令牌",
      401,
      "TOKEN_INVALID"
    );
  }
  const resolved = await resolveOAuthAccessToken(token);
  if (!resolved.ok) {
    throw new OAuthRequestError(
      "invalid_token",
      resolved.reason === "expired" ? "访问令牌已过期" : "访问令牌无效",
      401,
      resolved.reason === "expired" ? "TOKEN_EXPIRED" : "TOKEN_INVALID"
    );
  }
  sendJson(res, 200, {
    sub: resolved.user.username,
    name: resolved.user.displayName,
  });
}

function handleMetadata(req: IncomingMessage, res: ServerResponse): void {
  const host = req.headers.host ?? "localhost";
  const origin = oauthConfig.issuer || `http://${host}`;
  sendJson(res, 200, {
    issuer: origin,
    authorization_endpoint: `${origin}/oauth/authorize`,
    token_endpoint: `${origin}/oauth/token`,
    revocation_endpoint: `${origin}/oauth/revoke`,
    userinfo_endpoint: `${origin}/oauth/userinfo`,
    scopes_supported: [...OAUTH_SCOPES],
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
  });
}

export async function handleOAuthHttp(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  if (!oauthConfig.enabled) return false;
  const method = req.method ?? "GET";
  const rawPath = (req.url ?? "/").split("?")[0] ?? "/";

  const route =
    method === "POST" && rawPath === "/api/oauth/consent"
      ? handleConsent
      : method === "POST" && rawPath === "/oauth/token"
        ? handleToken
        : method === "POST" && rawPath === "/oauth/revoke"
          ? handleRevoke
          : method === "GET" && rawPath === "/oauth/userinfo"
            ? handleUserInfo
            : null;

  if (route) {
    try {
      await route(req, res);
    } catch (error) {
      sendOAuthError(res, error);
    }
    return true;
  }

  if (method === "GET" && rawPath === "/api/oauth/authorize-info") {
    try {
      await handleAuthorizeInfo(req, res);
    } catch (error) {
      sendOAuthError(res, error);
    }
    return true;
  }

  if (method === "GET" && rawPath === "/api/oauth/scopes") {
    sendJson(res, 200, { groups: OAUTH_SCOPE_GROUPS });
    return true;
  }

  if (
    method === "GET" &&
    (rawPath === "/.well-known/oauth-authorization-server" ||
      rawPath === "/.well-known/openid-configuration")
  ) {
    handleMetadata(req, res);
    return true;
  }

  return false;
}
