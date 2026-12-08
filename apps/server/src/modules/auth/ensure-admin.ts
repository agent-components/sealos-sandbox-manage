import { Prisma } from "@sealos-sandbox-manage/prisma";
import { db as prisma } from "../../infrastructure/database";
import { hashPassword } from "./password";

type AdminSeed = {
  account: string;
  password: string;
};

/** 两个都空则跳过。只填其中一个视为配置错误。 */
function readAdminSeed(): AdminSeed | null {
  const account = process.env.ADMIN_ACCOUNT?.trim() ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!account && !password) return null;
  if (!account || !password) {
    throw new Error("ADMIN_ACCOUNT 与 ADMIN_PASSWORD 需要同时设置");
  }
  return { account, password };
}

/**
 * 按环境变量创建管理员。账号已存在时不改密码。
 * 未配置时跳过，便于接到已有用户的数据库。
 */
export async function ensureAdminFromEnv(): Promise<void> {
  const seed = readAdminSeed();
  if (!seed) return;
  await ensureAdmin(seed.account, seed.password);
}

async function ensureAdmin(
  account: string,
  password: string
): Promise<"created" | "exists"> {
  const existing = await prisma.user.findUnique({
    where: { account },
    select: { id: true },
  });
  if (existing) return "exists";

  try {
    await prisma.user.create({
      data: {
        account,
        password: await hashPassword(password),
        displayName: "管理员",
        role: "ADMIN",
        status: "ACTIVE",
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return "exists";
    }
    throw error;
  }

  console.log(`已创建管理员 ${account}`);
  return "created";
}
