import type { Sandbox } from "./schema";
import type { SandboxRecordDoc } from "./record";
import { isRegionId, regionName } from "../sealos/region-catalog";
import { DEFAULT_RESOURCES } from "../sealos/resources";
import { primaryDiskGi, type Template } from "../templates/schema";

/** 用数据库记录 + 模板填充列表项（含已同步的 state）。 */
export function sandboxFromRecord(
  record: SandboxRecordDoc,
  template?: Template | null
): Sandbox {
  const regionId = isRegionId(record.regionId) ? record.regionId : undefined;
  return {
    id: record.sandboxId,
    name: record.sandboxId,
    state: record.state,
    cpu: template?.cpu ?? DEFAULT_RESOURCES.cpu,
    memoryGi: template?.memoryGi ?? DEFAULT_RESOURCES.memoryGi,
    diskGi: template
      ? primaryDiskGi(template.storage)
      : DEFAULT_RESOURCES.diskGi,
    replicas: Math.max(1, template?.replicas ?? 1),
    publicUrl: null,
    ports: [],
    env: [],
    storage: [],
    configMap: [],
    image: template?.image,
    templateId: record.templateId || undefined,
    regionId,
    regionName: regionId ? regionName(regionId) : undefined,
    tags: record.tags,
    autoShutdown: record.autoShutdown,
    idleMinutes: record.idleMinutes,
    ideEnabled: record.ideEnabled,
    desktopEnabled: record.desktopEnabled,
    runningStartedAt: record.runningStartedAt
      ? record.runningStartedAt.toISOString()
      : null,
    inflight: record.inflight,
    lastActivityAt: record.lastActivityAt.toISOString(),
    createdAt: record.createdAt.toISOString(),
  };
}
