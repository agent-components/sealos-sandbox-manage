import { AsyncLocalStorage } from "node:async_hooks";
import { findUserByToken, type PublicUser } from "./users";
import { AuthError } from "../sealos/errors";
import { resolveOpenApiActor } from "../tokens/token.service";
import {
  ACCESS_TOKEN_PREFIX,
  resolveOAuthAccessToken,
} from "../oauth/oauth.service";
import {
  getDefaultRegion,
  resolveRegionForSandbox,
  type RegionCredentials,
} from "../sealos/regions";

/**
 * 请求级鉴权上下文。
 *
 * 写入：只能通过 bindAuthRequest / bindBearerToken。
 * 读取：requireUser / optionalUser / requireSessionUser / requireAdmin 只读 ALS，
 * 不再接受 Request 参数，避免 `requireUser(new Request(...))` 冲掉登录态。
 */
const authRequest = new AsyncLocalStorage<Request>();

/** 显式绑定本请求的鉴权上下文。业务代码不要再传 Request 给 require*。 */
export function bindAuthRequest(req: Request) {
  authRequest.enterWith(req);
}

function bearerToken(header: string | null): string | null {
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match?.[1] ?? null;
}

function tokenFromStore(): string | null {
  const current = authRequest.getStore() ?? null;
  if (!current) return null;
  return bearerToken(current.headers.get("authorization"));
}

/** 默认区域的 kubeconfig（兼容旧调用）。优先 DB，空库回退 env。 */
export async function resolveKubeconfig(): Promise<string> {
  const region = await getDefaultRegion();
  return region.kubeconfig;
}

export async function resolveDefaultRegion(): Promise<RegionCredentials> {
  return getDefaultRegion();
}

export async function resolveSandboxRegion(
  sandboxId: string
): Promise<RegionCredentials> {
  return resolveRegionForSandbox(sandboxId);
}

export type RequestUser = PublicUser;

/**
 * 要求已登录的平台用户：`Authorization: Bearer <users.token>`。
 * 令牌、账单、调用日志走这条路径。只读 ALS，不接受 Request。
 */
export async function requireSessionUser(): Promise<PublicUser> {
  const secret = tokenFromStore();
  if (!secret) throw new AuthError("请先登录");
  const session = await findUserByToken(secret);
  if (!session) throw new AuthError("请先登录");
  return session;
}

/** 要求系统管理员（public.users.role = ADMIN）。 */
export async function requireAdmin(): Promise<PublicUser> {
  const session = await requireSessionUser();
  if (session.role !== "ADMIN") {
    throw new AuthError("需要系统管理员权限", 403);
  }
  return session;
}

/**
 * 沙箱等业务身份：`Authorization: Bearer` 可为登录会话或访问令牌。
 * OpenAPI 入口只签发访问令牌；控制台 tRPC 仍用登录会话。
 * 只读 ALS；调用前须 bindBearerToken / bindAuthRequest。
 */
export async function requireUser(): Promise<RequestUser> {
  const user = await optionalUser();
  if (user) return user;
  throw new AuthError("请先登录");
}

/** 与 requireUser 相同解析规则，未登录时返回 null。 */
export async function optionalUser(): Promise<RequestUser | null> {
  const secret = tokenFromStore();
  if (!secret) return null;

  const session = await findUserByToken(secret);
  if (session) return session;

  if (secret.startsWith(ACCESS_TOKEN_PREFIX)) {
    const oauth = await resolveOAuthAccessToken(secret);
    return oauth.ok ? oauth.user : null;
  }

  const actor = await resolveOpenApiActor(secret);
  return actor?.user ?? null;
}
