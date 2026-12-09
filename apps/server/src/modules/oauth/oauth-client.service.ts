import { db } from "../../infrastructure/database";
import { OAUTH_SCOPES, OAUTH_SCOPE_GROUPS } from "./scopes";
import type { UpsertOAuthClientInput } from "./oauth-client.schema";

export class OAuthClientError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "OAuthClientError";
    this.status = status;
  }
}

function prismaCode(error: unknown): string {
  if (!error || typeof error !== "object") return "";
  return "code" in error && typeof error.code === "string" ? error.code : "";
}

function normalizeScopes(values: string[]): string[] {
  const picked = new Set(values);
  return OAUTH_SCOPES.filter((scope) => picked.has(scope));
}

/** 授权范围目录，供管理页勾选。 */
export function oauthScopeCatalog() {
  return {
    scopes: [...OAUTH_SCOPES],
    groups: OAUTH_SCOPE_GROUPS,
  };
}

type OAuthClientRow = {
  id: string;
  clientId: string;
  name: string;
  description: string | null;
  redirectUris: string[];
  allowedScopes: string[];
  isPublic: boolean;
  enabled: boolean;
  createdAt: Date;
  updatedAt: Date;
};

function serialize(row: OAuthClientRow) {
  return {
    id: row.id,
    clientId: row.clientId,
    name: row.name,
    description: row.description,
    redirectUris: row.redirectUris,
    allowedScopes: row.allowedScopes,
    isPublic: row.isPublic,
    enabled: row.enabled,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listOAuthClients() {
  const rows = await db.oauthClient.findMany({
    orderBy: { createdAt: "desc" },
  });
  return { list: rows.map(serialize) };
}

export async function upsertOAuthClient(input: UpsertOAuthClientInput) {
  const allowedScopes = normalizeScopes(input.allowedScopes);
  if (allowedScopes.length === 0) {
    throw new OAuthClientError("请至少选择一个授权范围");
  }

  const redirectUris = [
    ...new Set(input.redirectUris.map((uri) => uri.trim()).filter(Boolean)),
  ];
  if (redirectUris.length === 0) {
    throw new OAuthClientError("请至少填写一个回调地址");
  }

  const data = {
    name: input.name,
    description: input.description?.trim() || null,
    redirectUris,
    allowedScopes,
    isPublic: input.isPublic,
    enabled: input.enabled,
  };

  try {
    if (input.id) {
      const row = await db.oauthClient.update({
        where: { id: input.id },
        data,
      });
      return serialize(row);
    }

    const row = await db.oauthClient.create({
      data: { clientId: input.clientId, ...data },
    });
    return serialize(row);
  } catch (error) {
    if (error instanceof OAuthClientError) throw error;
    if (prismaCode(error) === "P2025") {
      throw new OAuthClientError("应用不存在", 404);
    }
    if (prismaCode(error) === "P2002") {
      throw new OAuthClientError("client_id 已存在", 409);
    }
    throw error;
  }
}

/** 删除应用，并清理它的授权、授权码与令牌，避免残留可用凭证。 */
export async function removeOAuthClient(id: string) {
  const client = await db.oauthClient.findUnique({
    where: { id },
    select: { clientId: true },
  });
  if (!client) throw new OAuthClientError("应用不存在", 404);

  await db.$transaction([
    db.oauthAccessToken.deleteMany({ where: { clientId: client.clientId } }),
    db.oauthRefreshToken.deleteMany({ where: { clientId: client.clientId } }),
    db.oauthAuthorizationCode.deleteMany({
      where: { clientId: client.clientId },
    }),
    db.oauthGrant.deleteMany({ where: { clientId: client.clientId } }),
    db.oauthClient.delete({ where: { id } }),
  ]);
}
