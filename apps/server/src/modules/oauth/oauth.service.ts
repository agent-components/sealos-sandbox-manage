import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "@sealos-sandbox-manage/prisma";
import { db } from "../../infrastructure/database";
import type { PublicUser, UserRole } from "../auth/users";
import { bootstrapClientConfig, oauthConfig } from "./oauth.config";
import { isOAuthScope, OAUTH_SCOPES, type OAuthScope } from "./scopes";

export const ACCESS_TOKEN_PREFIX = "sbo_";
export const REFRESH_TOKEN_PREFIX = "sbr_";

/** OAuth 协议错误：error/error_description 按 RFC 6749，code 供客户端分支判断。 */
export class OAuthRequestError extends Error {
  status: number;
  error: string;
  code: string;

  constructor(error: string, description: string, status = 400, code = error) {
    super(description);
    this.name = "OAuthRequestError";
    this.status = status;
    this.error = error;
    this.code = code;
  }
}

export type TokenPayload = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  scope: string[];
};

type GrantScope = {
  grantId: string;
  clientId: string;
  account: string;
  scope: string[];
};

type IssueTokenOptions = GrantScope & { rotatedFrom?: string };

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function base64urlSha256(value: string): string {
  return createHash("sha256").update(value).digest("base64url");
}

function randomToken(prefix: string): string {
  return `${prefix}${randomBytes(32).toString("base64url")}`;
}

function expiresIn(seconds: number): Date {
  return new Date(Date.now() + seconds * 1000);
}

function normalizeScopes(values: string[]): OAuthScope[] {
  const picked = new Set(values);
  return OAUTH_SCOPES.filter((scope) => picked.has(scope));
}

export async function findClient(clientId: string) {
  if (!clientId.trim()) return null;
  return db.oauthClient.findUnique({ where: { clientId: clientId.trim() } });
}

/** 注册回调：精确匹配；回环地址允许任意端口，但 host/path 必须一致。 */
export function isRedirectUriAllowed(
  client: { redirectUris: string[] },
  redirectUri: string
): boolean {
  if (!redirectUri.trim()) return false;
  if (client.redirectUris.includes(redirectUri)) return true;
  if (!oauthConfig.allowLoopback) return false;

  let target: URL;
  try {
    target = new URL(redirectUri);
  } catch {
    return false;
  }
  if (target.protocol !== "http:") return false;
  if (target.hostname !== "127.0.0.1" && target.hostname !== "localhost") {
    return false;
  }

  return client.redirectUris.some((registered) => {
    try {
      const uri = new URL(registered);
      return (
        uri.protocol === "http:" &&
        uri.hostname === target.hostname &&
        uri.pathname === target.pathname
      );
    } catch {
      return false;
    }
  });
}

function buildRedirect(
  redirectUri: string,
  params: Record<string, string | undefined>
): string {
  const url = new URL(redirectUri);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) url.searchParams.set(key, value);
  }
  return url.toString();
}

export type ConsentInput = {
  clientId: string;
  redirectUri: string;
  scope: string[];
  state: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  decision: "approve" | "deny";
};

/** 授权页展示信息：只暴露应用名称与已校验的 scope，不泄露敏感配置。 */
export type AuthorizationInfo = {
  clientId: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  scopes: OAuthScope[];
};

async function requireEnabledClient(clientId: string) {
  const client = await findClient(clientId);
  if (!client || !client.enabled) {
    throw new OAuthRequestError(
      "invalid_client",
      "应用不存在或已被禁用",
      400,
      "CLIENT_DISABLED"
    );
  }
  return client;
}

function assertRedirectUri(
  client: { redirectUris: string[] },
  redirectUri: string
): void {
  if (!isRedirectUriAllowed(client, redirectUri)) {
    throw new OAuthRequestError(
      "invalid_request",
      "回调地址未注册",
      400,
      "REDIRECT_URI_MISMATCH"
    );
  }
}

function normalizedState(state: string): string {
  const value = state.trim();
  if (!value || value.length < 8 || value.length > 512) {
    throw new OAuthRequestError(
      "invalid_request",
      "state 缺失或长度不合法",
      400,
      "STATE_INVALID"
    );
  }
  return value;
}

function assertPkce(codeChallenge: string, method: string): void {
  if (method !== "S256") {
    throw new OAuthRequestError(
      "invalid_request",
      "仅支持 code_challenge_method=S256",
      400,
      "PKCE_METHOD_UNSUPPORTED"
    );
  }
  if (codeChallenge.length < 43 || codeChallenge.length > 128) {
    throw new OAuthRequestError(
      "invalid_request",
      "code_challenge 不合法",
      400,
      "PKCE_CHALLENGE_INVALID"
    );
  }
}

function validatedScope(
  client: { allowedScopes: string[] },
  requested: string[]
): OAuthScope[] {
  if (requested.some((scope) => !isOAuthScope(scope))) {
    throw new OAuthRequestError(
      "invalid_scope",
      "存在不支持的授权范围",
      400,
      "SCOPE_UNKNOWN"
    );
  }
  const allowed = client.allowedScopes.filter(isOAuthScope);
  const scope = normalizeScopes(requested);
  if (scope.some((item) => !allowed.includes(item))) {
    throw new OAuthRequestError(
      "invalid_scope",
      "应用未被允许申请该授权范围",
      400,
      "SCOPE_NOT_ALLOWED"
    );
  }
  return scope;
}

export async function getAuthorizationInfo(input: {
  clientId: string;
  redirectUri: string;
  scope: string[];
  state: string;
  codeChallenge: string;
  codeChallengeMethod: string;
}): Promise<AuthorizationInfo> {
  const client = await requireEnabledClient(input.clientId);
  assertRedirectUri(client, input.redirectUri);
  normalizedState(input.state);
  assertPkce(input.codeChallenge, input.codeChallengeMethod);
  const scopes = validatedScope(client, input.scope);
  return {
    clientId: client.clientId,
    name: client.name,
    description: client.description,
    logoUrl: client.logoUrl,
    scopes,
  };
}

/** 用户同意/拒绝授权，返回应跳转的地址（带 code 或 error）。 */
export async function createConsent(
  account: string,
  input: ConsentInput
): Promise<string> {
  const client = await requireEnabledClient(input.clientId);
  assertRedirectUri(client, input.redirectUri);

  const state = normalizedState(input.state);

  if (input.decision === "deny") {
    return buildRedirect(input.redirectUri, {
      error: "access_denied",
      state,
    });
  }

  assertPkce(input.codeChallenge, input.codeChallengeMethod);
  const scope = validatedScope(client, input.scope);

  const code = randomBytes(32).toString("base64url");

  await db.$transaction(async (tx) => {
    await tx.oauthGrant.upsert({
      where: { clientId_account: { clientId: client.clientId, account } },
      update: { scope, revokedAt: null },
      create: { clientId: client.clientId, account, scope },
    });
    await tx.oauthAuthorizationCode.create({
      data: {
        codeHash: sha256(code),
        clientId: client.clientId,
        account,
        redirectUri: input.redirectUri,
        codeChallenge: input.codeChallenge,
        codeChallengeMethod: "S256",
        scope,
        expiresAt: expiresIn(oauthConfig.codeTtlSec),
      },
    });
  });

  return buildRedirect(input.redirectUri, { code, state });
}

async function issueTokens(
  tx: Prisma.TransactionClient,
  options: IssueTokenOptions
): Promise<TokenPayload> {
  const accessToken = randomToken(ACCESS_TOKEN_PREFIX);
  const refreshToken = randomToken(REFRESH_TOKEN_PREFIX);
  const now = new Date();

  await tx.oauthAccessToken.create({
    data: {
      tokenHash: sha256(accessToken),
      prefix: accessToken.slice(0, 8),
      grantId: options.grantId,
      clientId: options.clientId,
      account: options.account,
      scope: options.scope,
      expiresAt: new Date(now.getTime() + oauthConfig.accessTokenTtlSec * 1000),
    },
  });

  await tx.oauthRefreshToken.create({
    data: {
      tokenHash: sha256(refreshToken),
      grantId: options.grantId,
      clientId: options.clientId,
      account: options.account,
      scope: options.scope,
      rotatedFrom: options.rotatedFrom ?? null,
      expiresAt: new Date(now.getTime() + oauthConfig.refreshTokenTtlSec * 1000),
    },
  });

  return {
    accessToken,
    refreshToken,
    expiresIn: oauthConfig.accessTokenTtlSec,
    scope: options.scope,
  };
}

export async function exchangeAuthorizationCode(input: {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier: string;
}): Promise<TokenPayload> {
  const client = await findClient(input.clientId);
  if (!client || !client.enabled) {
    throw new OAuthRequestError(
      "invalid_client",
      "应用不存在或已被禁用",
      400,
      "CLIENT_DISABLED"
    );
  }

  const record = await db.oauthAuthorizationCode.findUnique({
    where: { codeHash: sha256(input.code) },
  });
  if (!record) {
    throw new OAuthRequestError(
      "invalid_grant",
      "授权码无效",
      400,
      "CODE_INVALID"
    );
  }
  if (record.consumedAt) {
    const grant = await db.oauthGrant.findUnique({
      where: {
        clientId_account: {
          clientId: record.clientId,
          account: record.account,
        },
      },
      select: { id: true },
    });
    if (grant) await revokeGrant(grant.id);
    throw new OAuthRequestError(
      "invalid_grant",
      "授权码已被使用",
      400,
      "CODE_REUSED"
    );
  }
  if (record.expiresAt.getTime() <= Date.now()) {
    throw new OAuthRequestError(
      "invalid_grant",
      "授权码已过期",
      400,
      "CODE_EXPIRED"
    );
  }
  if (record.clientId !== input.clientId) {
    throw new OAuthRequestError(
      "invalid_grant",
      "client_id 与授权请求不一致",
      400,
      "CLIENT_MISMATCH"
    );
  }
  if (record.redirectUri !== input.redirectUri) {
    throw new OAuthRequestError(
      "invalid_grant",
      "redirect_uri 与授权请求不一致",
      400,
      "REDIRECT_URI_MISMATCH"
    );
  }
  if (record.codeChallengeMethod !== "S256") {
    throw new OAuthRequestError(
      "invalid_grant",
      "不支持的 PKCE 方法",
      400,
      "PKCE_METHOD_UNSUPPORTED"
    );
  }
  if (base64urlSha256(input.codeVerifier) !== record.codeChallenge) {
    throw new OAuthRequestError(
      "invalid_grant",
      "code_verifier 校验失败",
      400,
      "PKCE_MISMATCH"
    );
  }

  return db.$transaction(async (tx) => {
    const consumed = await tx.oauthAuthorizationCode.updateMany({
      where: { id: record.id, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    if (consumed.count === 0) {
      throw new OAuthRequestError(
        "invalid_grant",
        "授权码已被使用",
        400,
        "CODE_REUSED"
      );
    }

    const grant = await tx.oauthGrant.upsert({
      where: {
        clientId_account: {
          clientId: record.clientId,
          account: record.account,
        },
      },
      update: { scope: record.scope, revokedAt: null },
      create: {
        clientId: record.clientId,
        account: record.account,
        scope: record.scope,
      },
    });

    return issueTokens(tx, {
      grantId: grant.id,
      clientId: record.clientId,
      account: record.account,
      scope: record.scope,
    });
  });
}

export async function refreshAccessToken(input: {
  refreshToken: string;
  clientId: string;
  scope?: string[];
}): Promise<TokenPayload> {
  const client = await findClient(input.clientId);
  if (!client || !client.enabled) {
    throw new OAuthRequestError(
      "invalid_client",
      "应用不存在或已被禁用",
      400,
      "CLIENT_DISABLED"
    );
  }

  const record = await db.oauthRefreshToken.findUnique({
    where: { tokenHash: sha256(input.refreshToken) },
  });
  if (!record || record.clientId !== input.clientId) {
    throw new OAuthRequestError(
      "invalid_grant",
      "刷新令牌无效",
      400,
      "REFRESH_TOKEN_INVALID"
    );
  }
  if (record.revokedAt) {
    // 已轮换/已撤销的令牌再次出现，视为重放，整条授权作废
    await revokeGrant(record.grantId);
    throw new OAuthRequestError(
      "invalid_grant",
      "刷新令牌已失效",
      400,
      "REFRESH_TOKEN_REUSED"
    );
  }
  if (record.expiresAt.getTime() <= Date.now()) {
    throw new OAuthRequestError(
      "invalid_grant",
      "刷新令牌已过期",
      400,
      "REFRESH_TOKEN_EXPIRED"
    );
  }

  const grant = await db.oauthGrant.findUnique({
    where: { id: record.grantId },
  });
  if (!grant || grant.revokedAt) {
    throw new OAuthRequestError(
      "invalid_grant",
      "授权已被撤销",
      400,
      "GRANT_REVOKED"
    );
  }

  let scope = record.scope.filter(isOAuthScope);
  if (input.scope && input.scope.length > 0) {
    const requested = normalizeScopes(input.scope);
    if (requested.some((item) => !scope.includes(item))) {
      throw new OAuthRequestError(
        "invalid_scope",
        "刷新令牌不能扩大授权范围",
        400,
        "SCOPE_EXPANDED"
      );
    }
    scope = requested;
  }

  const rotated = await db.$transaction(async (tx) => {
    const updated = await tx.oauthRefreshToken.updateMany({
      where: { id: record.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (updated.count === 0) return null;
    return issueTokens(tx, {
      grantId: record.grantId,
      clientId: record.clientId,
      account: record.account,
      scope,
      rotatedFrom: record.id,
    });
  });

  if (!rotated) {
    await revokeGrant(record.grantId);
    throw new OAuthRequestError(
      "invalid_grant",
      "刷新令牌已失效",
      400,
      "REFRESH_TOKEN_REUSED"
    );
  }
  return rotated;
}

/** 撤销单个令牌；未知令牌按 RFC 7009 静默成功。 */
export async function revokeOAuthToken(input: {
  token: string;
  clientId?: string;
}): Promise<void> {
  const tokenHash = sha256(input.token);

  const access = await db.oauthAccessToken.findUnique({
    where: { tokenHash },
    select: { grantId: true, clientId: true },
  });
  if (access) {
    if (!input.clientId || access.clientId === input.clientId) {
      await revokeGrant(access.grantId);
    }
    return;
  }

  const refresh = await db.oauthRefreshToken.findUnique({
    where: { tokenHash },
    select: { grantId: true, clientId: true },
  });
  if (refresh) {
    if (!input.clientId || refresh.clientId === input.clientId) {
      await revokeGrant(refresh.grantId);
    }
  }
}

export async function revokeGrant(grantId: string): Promise<void> {
  const now = new Date();
  await db.$transaction([
    db.oauthGrant.updateMany({
      where: { id: grantId, revokedAt: null },
      data: { revokedAt: now },
    }),
    db.oauthAccessToken.updateMany({
      where: { grantId, revokedAt: null },
      data: { revokedAt: now },
    }),
    db.oauthRefreshToken.updateMany({
      where: { grantId, revokedAt: null },
      data: { revokedAt: now },
    }),
  ]);
}

export type OAuthTokenResolution =
  | { ok: true; user: PublicUser; scopes: string[] }
  | { ok: false; reason: "invalid" | "expired" };

export async function resolveOAuthAccessToken(
  secret: string
): Promise<OAuthTokenResolution> {
  if (!secret.startsWith(ACCESS_TOKEN_PREFIX)) {
    return { ok: false, reason: "invalid" };
  }
  const row = await db.oauthAccessToken.findUnique({
    where: { tokenHash: sha256(secret) },
    select: {
      account: true,
      clientId: true,
      scope: true,
      revokedAt: true,
      expiresAt: true,
    },
  });
  if (!row || row.revokedAt) return { ok: false, reason: "invalid" };
  if (row.expiresAt.getTime() <= Date.now()) {
    return { ok: false, reason: "expired" };
  }

  const client = await db.oauthClient.findUnique({
    where: { clientId: row.clientId },
    select: { enabled: true },
  });
  if (!client?.enabled) return { ok: false, reason: "invalid" };

  const user = await db.user.findFirst({
    where: { account: row.account, status: "ACTIVE" },
    select: { account: true, displayName: true, role: true },
  });
  if (!user?.account) return { ok: false, reason: "invalid" };

  const displayName = user.displayName?.trim();
  return {
    ok: true,
    user: {
      username: user.account,
      displayName: displayName || user.account,
      role: (user.role === "ADMIN" ? "ADMIN" : "USER") as UserRole,
    },
    scopes: row.scope,
  };
}

export function noteOAuthTokenUse(secret: string): void {
  void db.oauthAccessToken
    .updateMany({
      where: { tokenHash: sha256(secret) },
      data: { lastUsedAt: new Date() },
    })
    .catch(() => undefined);
}

/** 服务启动时按环境变量初始化客户端；不配置则什么都不做。 */
export async function ensureOAuthClientFromEnv(): Promise<void> {
  const config = bootstrapClientConfig();
  if (!config) return;
  const allowed = config.allowedScopes.filter(isOAuthScope);
  const allowedScopes = allowed.length > 0 ? allowed : [...OAUTH_SCOPES];

  await db.oauthClient.upsert({
    where: { clientId: config.clientId },
    update: {
      name: config.name,
      description: config.description,
      redirectUris: config.redirectUris,
      allowedScopes,
      enabled: true,
    },
    create: {
      clientId: config.clientId,
      name: config.name,
      description: config.description,
      redirectUris: config.redirectUris,
      allowedScopes,
    },
  });
}
