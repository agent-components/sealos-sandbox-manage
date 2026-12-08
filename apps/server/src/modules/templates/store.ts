import { Prisma } from "@sealos-sandbox-manage/prisma";
import { db as prisma } from "../../infrastructure/database";
import { assignStorageNames } from "../sealos/storage-name";
import type {
  Template,
  TemplateConfigMap,
  TemplateEnv,
  TemplatePort,
  TemplateStorage,
} from "./schema";

type TemplateRow = {
  id: string;
  name: string;
  description: string | null;
  image: string;
  imageRegistry: Prisma.JsonValue | null;
  launchCommand: Prisma.JsonValue | null;
  cpu: number;
  memoryGi: number;
  replicas: number;
  autoShutdown: boolean;
  idleMinutes: number;
  ports: Prisma.JsonValue;
  env: Prisma.JsonValue;
  storage: Prisma.JsonValue;
  configMap: Prisma.JsonValue;
  owner: string;
  createdAt: Date;
  updatedAt: Date;
};

function asJsonArray<T>(value: Prisma.JsonValue | null | undefined): T[] {
  if (value == null) return [];
  if (Array.isArray(value)) return value as T[];
  return [];
}

function toTemplate(row: TemplateRow): Template {
  const ports = asJsonArray<TemplatePort>(row.ports);
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    image: row.image,
    imageRegistry: (row.imageRegistry as Template["imageRegistry"]) ?? null,
    launchCommand:
      (row.launchCommand as Template["launchCommand"]) ?? undefined,
    cpu: row.cpu,
    memoryGi: row.memoryGi,
    replicas: row.replicas ?? 1,
    autoShutdown: row.autoShutdown ?? false,
    idleMinutes:
      typeof row.idleMinutes === "number" && row.idleMinutes >= 5
        ? row.idleMinutes
        : 5,
    ports: ports.length
      ? ports
      : [{ number: 80, protocol: "http", isPublic: true }],
    env: asJsonArray<TemplateEnv>(row.env),
    storage: assignStorageNames(asJsonArray<TemplateStorage>(row.storage)),
    configMap: asJsonArray<TemplateConfigMap>(row.configMap),
    owner: row.owner ?? "",
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

/** 非创建人看不到私有镜像账号；创建 / 同步沙箱仍用库里的完整记录。 */
export function redactTemplateForViewer(
  template: Template,
  viewer?: string
): Template {
  if (!viewer || template.owner === viewer) return template;
  const registry = template.imageRegistry;
  if (!registry) return template;
  return {
    ...template,
    imageRegistry: {
      serverAddress: registry.serverAddress,
      hasPassword: Boolean(registry.password || registry.hasPassword),
    },
  };
}

export async function listTemplates(viewer: string): Promise<Template[]> {
  const page = await listTemplatesPage({ viewer });
  return page.list;
}

export async function listTemplatesPage(opts?: {
  viewer?: string;
  q?: string;
  current?: number;
  pageSize?: number | null;
}): Promise<{ list: Template[]; total: number }> {
  const keyword = opts?.q?.trim();
  const parts: Prisma.TemplateWhereInput[] = [];
  if (keyword) {
    parts.push({
      OR: [
        { id: { contains: keyword, mode: "insensitive" } },
        { name: { contains: keyword, mode: "insensitive" } },
        { image: { contains: keyword, mode: "insensitive" } },
      ],
    });
  }
  const where: Prisma.TemplateWhereInput =
    parts.length === 0 ? {} : parts.length === 1 ? parts[0]! : { AND: parts };

  const total = await prisma.template.count({ where });
  const rows = await prisma.template.findMany({
    where,
    orderBy: { createdAt: "asc" },
    ...(opts?.pageSize != null
      ? {
          take: opts.pageSize,
          skip: (Math.max(opts.current ?? 1, 1) - 1) * opts.pageSize,
        }
      : {}),
  });
  const counts = rows.length
    ? await prisma.sandboxRecord.groupBy({
        by: ["templateId"],
        where: { templateId: { in: rows.map((row) => row.id) } },
        _count: { _all: true },
      })
    : [];
  const countById = new Map(
    counts.map((item) => [item.templateId, item._count._all])
  );
  const owners = [...new Set(rows.map((row) => row.owner).filter(Boolean))];
  const people = owners.length
    ? await prisma.user.findMany({
        where: { account: { in: owners } },
        select: { account: true, displayName: true },
      })
    : [];
  const nameByAccount = new Map(
    people.map((person) => [
      person.account,
      person.displayName?.trim() || person.account,
    ])
  );
  return {
    list: rows.map((row) => {
      const template = {
        ...toTemplate(row),
        sandboxCount: countById.get(row.id) ?? 0,
        ownerName: nameByAccount.get(row.owner) || row.owner || undefined,
      };
      return redactTemplateForViewer(template, opts?.viewer);
    }),
    total,
  };
}

export async function getTemplate(id: string): Promise<Template | null> {
  const row = await prisma.template.findUnique({ where: { id } });
  return row ? toTemplate(row) : null;
}

export async function getVisibleTemplate(
  id: string,
  viewer: string,
  opts?: { redact?: boolean }
): Promise<Template | null> {
  const template = await getTemplate(id);
  if (!template) return null;
  return opts?.redact ? redactTemplateForViewer(template, viewer) : template;
}

export async function createTemplate(
  input: Omit<Template, "createdAt" | "updatedAt">
): Promise<Template> {
  const row = await prisma.template.create({
    data: {
      id: input.id,
      name: input.name,
      description: input.description ?? null,
      image: input.image,
      imageRegistry:
        input.imageRegistry?.username &&
        input.imageRegistry.password &&
        input.imageRegistry.serverAddress
          ? toJson({
              username: input.imageRegistry.username,
              password: input.imageRegistry.password,
              serverAddress: input.imageRegistry.serverAddress,
            })
          : Prisma.JsonNull,
      launchCommand: input.launchCommand
        ? toJson(input.launchCommand)
        : Prisma.JsonNull,
      cpu: input.cpu,
      memoryGi: input.memoryGi,
      replicas: input.replicas ?? 1,
      autoShutdown: input.autoShutdown ?? false,
      idleMinutes: input.idleMinutes ?? 5,
      ports: toJson(input.ports),
      env: toJson(input.env ?? []),
      storage: toJson(input.storage ?? []),
      configMap: toJson(input.configMap ?? []),
      owner: input.owner ?? "",
    },
  });
  return toTemplate(row);
}

export async function updateTemplate(
  id: string,
  patch: Partial<Omit<Template, "id" | "createdAt" | "updatedAt">>
): Promise<Template | null> {
  const data: Prisma.TemplateUpdateInput = {};
  if (patch.name !== undefined) data.name = patch.name;
  if (patch.description !== undefined) data.description = patch.description;
  if (patch.image !== undefined) data.image = patch.image;
  if (patch.imageRegistry !== undefined) {
    data.imageRegistry =
      patch.imageRegistry == null
        ? Prisma.JsonNull
        : patch.imageRegistry.username &&
          patch.imageRegistry.password &&
          patch.imageRegistry.serverAddress
        ? toJson({
            username: patch.imageRegistry.username,
            password: patch.imageRegistry.password,
            serverAddress: patch.imageRegistry.serverAddress,
          })
        : Prisma.JsonNull;
  }
  if (patch.launchCommand !== undefined) {
    data.launchCommand =
      patch.launchCommand == null
        ? Prisma.JsonNull
        : toJson(patch.launchCommand);
  }
  if (patch.cpu !== undefined) data.cpu = patch.cpu;
  if (patch.memoryGi !== undefined) data.memoryGi = patch.memoryGi;
  if (patch.replicas !== undefined) data.replicas = patch.replicas;
  if (patch.autoShutdown !== undefined) data.autoShutdown = patch.autoShutdown;
  if (patch.idleMinutes !== undefined) data.idleMinutes = patch.idleMinutes;
  if (patch.ports !== undefined) data.ports = toJson(patch.ports);
  if (patch.env !== undefined) data.env = toJson(patch.env);
  if (patch.storage !== undefined) data.storage = toJson(patch.storage);
  if (patch.configMap !== undefined) data.configMap = toJson(patch.configMap);

  if (Object.keys(data).length === 0) {
    const existing = await prisma.template.findUnique({ where: { id } });
    return existing ? toTemplate(existing) : null;
  }

  try {
    const row = await prisma.template.update({ where: { id }, data });
    return toTemplate(row);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return null;
    }
    throw error;
  }
}

export async function countSandboxesForTemplate(id: string): Promise<number> {
  return prisma.sandboxRecord.count({ where: { templateId: id } });
}

export async function deleteTemplate(id: string): Promise<boolean> {
  const result = await prisma.template.deleteMany({ where: { id } });
  return result.count > 0;
}
