import { randomBytes } from "node:crypto";
import type { PublicUser } from "../auth/users";
import { findUserByToken } from "../auth/users";
import { db } from "../../infrastructure/database";
import { hashApiToken } from "./hash";
import { API_PERMISSIONS, normalizePermissions } from "./permissions";

const TOKEN_LIMIT = 20;

export class TokenError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "TokenError";
    this.status = status;
  }
}

function isNameConflict(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code =
    "code" in error && typeof error.code === "string" ? error.code : "";
  const message = error instanceof Error ? error.message : "";
  const meta = "meta" in error ? error.meta : undefined;
  const targetValue =
    meta && typeof meta === "object" && meta !== null && "target" in meta
      ? meta.target
      : undefined;
  const target = Array.isArray(targetValue)
    ? targetValue.map(String).join(" ")
    : typeof targetValue === "string"
    ? targetValue
    : "";
  if (
    message.includes("api_tokens_account_name_key") ||
    target.includes("api_tokens_account_name_key") ||
    (code === "P2002" && target.includes("name"))
  ) {
    return true;
  }
  if ("cause" in error && error.cause) return isNameConflict(error.cause);
  return false;
}

export function listPermissionCatalog() {
  return API_PERMISSIONS.map((item) => ({ ...item }));
}

export async function listTokens(account: string, current = 1, pageSize = 10) {
  const where = { account };
  const [total, rows] = await Promise.all([
    db.apiToken.count({ where }),
    db.apiToken.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (current - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        prefix: true,
        permissions: true,
        createdAt: true,
        lastUsedAt: true,
      },
    }),
  ]);

  return {
    list: rows.map((row) => ({
      id: row.id,
      name: row.name,
      prefix: row.prefix,
      permissions: normalizePermissions(row.permissions),
      createdAt: row.createdAt.toISOString(),
      lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
    })),
    total,
  };
}

export async function createToken(
  account: string,
  name: string,
  permissions: string[]
) {
  const allowed = normalizePermissions(permissions);
  if (allowed.length === 0) throw new TokenError("请选择权限", 400);
  const token = randomBytes(32).toString("hex");
  try {
    const row = await db.$transaction(async (tx) => {
      const count = await tx.apiToken.count({ where: { account } });
      if (count >= TOKEN_LIMIT) {
        throw new TokenError("令牌数量已达上限", 400);
      }
      return tx.apiToken.create({
        data: {
          account,
          name,
          token,
          tokenHash: hashApiToken(token),
          prefix: token.slice(0, 8),
          permissions: allowed,
        },
        select: {
          id: true,
          name: true,
          prefix: true,
          permissions: true,
          createdAt: true,
        },
      });
    });
    return {
      id: row.id,
      name: row.name,
      prefix: row.prefix,
      permissions: normalizePermissions(row.permissions),
      token,
      createdAt: row.createdAt.toISOString(),
    };
  } catch (error) {
    if (error instanceof TokenError) throw error;
    if (isNameConflict(error)) throw new TokenError("名称已存在", 409);
    throw error;
  }
}

/** 再次取出明文，供控制台复制。 */
export async function copyToken(account: string, id: string) {
  const row = await db.apiToken.findFirst({
    where: { id, account },
    select: { token: true },
  });
  if (!row) throw new TokenError("令牌不存在", 404);
  return { token: row.token };
}

export async function updateTokenPermissions(
  account: string,
  id: string,
  permissions: string[]
) {
  const allowed = normalizePermissions(permissions);
  if (allowed.length === 0) throw new TokenError("请选择权限", 400);
  const result = await db.apiToken.updateMany({
    where: { id, account },
    data: { permissions: allowed },
  });
  if (result.count === 0) throw new TokenError("令牌不存在", 404);
  return { permissions: allowed };
}

export async function deleteToken(account: string, id: string) {
  const result = await db.apiToken.deleteMany({ where: { id, account } });
  if (result.count === 0) throw new TokenError("令牌不存在", 404);
}

export type OpenApiActor = {
  user: PublicUser;
  apiToken: boolean;
  permissions: string[];
};

/** 登录会话不限接口；访问令牌只带自己的 permissions。 */
export async function resolveOpenApiActor(
  secret: string
): Promise<OpenApiActor | null> {
  const session = await findUserByToken(secret);
  if (session) return { user: session, apiToken: false, permissions: [] };
  if (!/^[a-f0-9]{64}$/i.test(secret)) return null;

  const row = await db.apiToken.findUnique({
    where: { tokenHash: hashApiToken(secret) },
    select: { account: true, permissions: true },
  });
  if (!row) return null;
  const user = await db.user.findFirst({
    where: { account: row.account, status: "ACTIVE" },
    select: { account: true, displayName: true, role: true },
  });
  if (!user?.account) return null;
  const displayName = user.displayName?.trim();
  return {
    user: {
      username: user.account,
      displayName: displayName || user.account,
      role: user.role === "ADMIN" ? "ADMIN" : "USER",
    },
    apiToken: true,
    permissions: row.permissions,
  };
}

export function noteApiTokenUse(secret: string) {
  void db.apiToken
    .updateMany({
      where: { tokenHash: hashApiToken(secret) },
      data: { lastUsedAt: new Date() },
    })
    .catch(() => undefined);
}
