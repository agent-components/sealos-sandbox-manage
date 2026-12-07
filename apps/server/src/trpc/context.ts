import type { CreateHTTPContextOptions } from "@trpc/server/adapters/standalone";
import type { PrismaClient } from "@sealos-sandbox-manage/prisma";
import { findUserByToken, type PublicUser } from "../modules/auth/users";
import { readBearerToken } from "../modules/auth/token";
import { bindBearerToken } from "../modules/auth/bind-request";
import { db } from "../infrastructure/database";

export type Context = {
  db: PrismaClient;
  user: PublicUser | null;
  token: string | null;
};

export async function createContext({
  req,
}: CreateHTTPContextOptions): Promise<Context> {
  const token = readBearerToken(req);
  // 在 tRPC 入口绑定 ALS，业务侧 requireUser() 只读上下文，不再传 Request
  bindBearerToken(token);
  const user = token ? await findUserByToken(token) : null;
  return { db, user, token };
}
