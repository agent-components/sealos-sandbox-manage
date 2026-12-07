import { randomBytes } from "node:crypto";
import { db } from "../../infrastructure/database";
import { hashApiToken } from "./hash";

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
      createdAt: row.createdAt.toISOString(),
      lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
    })),
    total,
  };
}

/** 明文令牌只出现在这次返回值里。 */
export async function createToken(account: string, name: string) {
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
          tokenHash: hashApiToken(token),
          prefix: token.slice(0, 8),
        },
        select: { id: true, name: true, prefix: true, createdAt: true },
      });
    });
    return {
      id: row.id,
      name: row.name,
      prefix: row.prefix,
      token,
      createdAt: row.createdAt.toISOString(),
    };
  } catch (error) {
    if (error instanceof TokenError) throw error;
    if (isNameConflict(error)) throw new TokenError("名称已存在", 409);
    throw error;
  }
}

export async function deleteToken(account: string, id: string) {
  const result = await db.apiToken.deleteMany({ where: { id, account } });
  if (result.count === 0) throw new TokenError("令牌不存在", 404);
}
