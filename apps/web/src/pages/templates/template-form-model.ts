import { formatEnvText } from "@/modules/env-text";
import {
  DEFAULT_RESOURCES,
  nearestCpu,
  nearestMemoryGi,
  type ResourceSpec,
} from "@/modules/sealos/resources";
import { sealosStorageName } from "@/modules/sealos/storage-name";
import type {
  Template,
  TemplatePort,
  TemplateStorage,
} from "@/modules/template/schema";
import { defaultTemplatePorts, primaryDiskGi } from "@/modules/template/schema";

export type PortDraft = TemplatePort & { key: string };
export type StorageDraft = TemplateStorage & { key: string };

export function portDraft(port: TemplatePort, index: number): PortDraft {
  return { ...port, key: `port-${index}` };
}

export function storageDraft(
  item: TemplateStorage,
  index: number
): StorageDraft {
  return { ...item, key: `storage-${index}` };
}

export function freshPortDraft(port: TemplatePort): PortDraft {
  return { ...port, key: `port-${crypto.randomUUID()}` };
}

export function freshStorageDraft(item: TemplateStorage): StorageDraft {
  return { ...item, key: `storage-${crypto.randomUUID()}` };
}

export function nextStoragePath(count: number): string {
  return count === 0 ? "/data" : `/data${count + 1}`;
}

export type TemplateFormState = {
  /** 仅创建时可选；留空则服务端生成 */
  createId: string;
  name: string;
  description: string;
  image: string;
  privateImage: boolean;
  registryUsername: string;
  registryPassword: string;
  registryServer: string;
  command: string;
  argsText: string;
  resources: ResourceSpec;
  replicas: number;
  autoShutdown: boolean;
  idleMinutes: number;
  ports: PortDraft[];
  envText: string;
  storage: StorageDraft[];
  configMap: Template["configMap"];
  isPublic: boolean;
};

export const emptyTemplateForm = (): TemplateFormState => ({
  createId: "",
  name: "",
  description: "",
  image: "",
  privateImage: false,
  registryUsername: "",
  registryPassword: "",
  registryServer: "",
  command: "",
  argsText: "",
  resources: { ...DEFAULT_RESOURCES },
  replicas: 1,
  autoShutdown: false,
  idleMinutes: 5,
  ports: defaultTemplatePorts().map(portDraft),
  envText: "",
  storage: [],
  configMap: [],
  isPublic: false,
});

export function templateFormFromTemplate(tpl: Template): TemplateFormState {
  return {
    createId: "",
    name: tpl.name,
    description: tpl.description ?? "",
    image: tpl.image,
    privateImage: !!tpl.imageRegistry,
    registryUsername: tpl.imageRegistry?.username ?? "",
    registryPassword: tpl.imageRegistry?.password ?? "",
    registryServer: tpl.imageRegistry?.serverAddress ?? "",
    command: tpl.launchCommand?.command ?? "",
    argsText: (tpl.launchCommand?.args ?? []).join(" "),
    resources: {
      cpu: nearestCpu(tpl.cpu),
      memoryGi: nearestMemoryGi(tpl.memoryGi),
      diskGi: primaryDiskGi(tpl.storage),
    },
    replicas: tpl.replicas ?? 1,
    autoShutdown: tpl.autoShutdown ?? false,
    idleMinutes: tpl.idleMinutes ?? 5,
    ports: (tpl.ports?.length ? tpl.ports : defaultTemplatePorts()).map(
      portDraft
    ),
    envText: formatEnvText(tpl.env ?? []),
    storage: (tpl.storage ?? []).map(storageDraft),
    configMap: tpl.configMap ?? [],
    isPublic: tpl.isPublic ?? false,
  };
}

export function templateFormToPayload(form: TemplateFormState) {
  const args = form.argsText.trim().split(/\s+/).filter(Boolean);

  return {
    name: form.name.trim(),
    description: form.description.trim() || undefined,
    image: form.image.trim(),
    imageRegistry: form.privateImage
      ? {
          username: form.registryUsername.trim(),
          password: form.registryPassword,
          serverAddress: form.registryServer.trim(),
        }
      : null,
    launchCommand: {
      ...(form.command.trim() ? { command: form.command.trim() } : {}),
      ...(args.length ? { args } : {}),
    },
    cpu: form.resources.cpu,
    memoryGi: form.resources.memoryGi,
    replicas: form.replicas,
    autoShutdown: form.autoShutdown,
    idleMinutes: form.idleMinutes,
    ports: form.ports.map(({ key: _key, ...port }) => port),
    storage: form.storage
      .filter((item) => item.path.trim())
      .map(({ key: _key, path, size }) => ({
        path: path.trim(),
        size,
        name: sealosStorageName(path),
      })),
    configMap: form.configMap
      .filter((c) => c.path.trim())
      .map((c) => ({ path: c.path.trim(), value: c.value ?? "" })),
  };
}

export const TEMPLATE_FORM_SECTIONS = [
  { key: "basic", label: "基本信息" },
  { key: "image", label: "镜像配置" },
  { key: "command", label: "运行命令" },
  { key: "resources", label: "资源配置" },
  { key: "network", label: "网络配置" },
  { key: "storage", label: "目录映射" },
  { key: "configMap", label: "文件映射" },
  { key: "env", label: "环境变量" },
] as const;

export type TemplateFormSectionKey =
  (typeof TEMPLATE_FORM_SECTIONS)[number]["key"];
