import type { Template } from "@/domains/template/schema";

/** 合并环境变量：沙箱已有同名变量保持不变，只补上模板里沙箱没有的项。 */
export function mergeEnvWithTemplate(
  appEnv: Array<{ name: string; value?: string }> | undefined,
  templateEnv: Template["env"] | undefined
): { name: string; value: string }[] {
  const envMap = new Map<string, string>();
  for (const item of appEnv ?? []) {
    const name = item.name?.trim();
    if (!name) continue;
    envMap.set(name, item.value ?? "");
  }
  for (const item of templateEnv ?? []) {
    const name = item.name.trim();
    if (!name || envMap.has(name)) continue;
    envMap.set(name, item.value ?? "");
  }
  return [...envMap.entries()].map(([name, value]) => ({ name, value }));
}
