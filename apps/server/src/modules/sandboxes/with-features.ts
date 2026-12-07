import { db as prisma } from "../../infrastructure/database";
import type { Sandbox } from "./schema";
import { deriveSandboxFeatures, type SandboxFeatures } from "./features";
import { setSandboxFeatures } from "./record";

export async function withSandboxFeatures(
  owner: string,
  sandboxes: Sandbox[]
): Promise<Sandbox[]> {
  if (sandboxes.length === 0) return sandboxes;
  const rows = await prisma.sandboxRecord.findMany({
    where: {
      owner,
      sandboxId: { in: sandboxes.map((sandbox) => sandbox.id) },
    },
    select: {
      sandboxId: true,
      ideEnabled: true,
      desktopEnabled: true,
    },
  });
  const byId = new Map(rows.map((row) => [row.sandboxId, row]));
  return sandboxes.map((sandbox) => {
    const row = byId.get(sandbox.id);
    return {
      ...sandbox,
      ideEnabled: row?.ideEnabled ?? sandbox.ideEnabled ?? false,
      desktopEnabled: row?.desktopEnabled ?? sandbox.desktopEnabled ?? false,
    };
  });
}

/** 用当前 app 配置写回能力标记；已有沙箱兜底与更新后同步共用。 */
export async function syncSandboxFeaturesFromApp(
  sandboxId: string,
  ports: Parameters<typeof deriveSandboxFeatures>[0],
  env: Parameters<typeof deriveSandboxFeatures>[1]
): Promise<SandboxFeatures> {
  const features = deriveSandboxFeatures(ports, env);
  await setSandboxFeatures(sandboxId, features);
  return features;
}
