import { z } from "zod";
import { RegionIdSchema } from "@/domains/sealos/region-catalog";
import { CPU_OPTIONS, MEMORY_OPTIONS } from "@/domains/sealos/resources";

export const SandboxStateSchema = z.enum([
  "starting",
  "running",
  "stopped",
  "error",
]);

export type SandboxState = z.infer<typeof SandboxStateSchema>;

export const ResourceSpecSchema = z.object({
  cpu: z
    .number()
    .refine((v) => (CPU_OPTIONS as readonly number[]).includes(v), {
      message: "CPU 档位无效",
    }),
  memoryGi: z.number().refine((v) => MEMORY_OPTIONS.some((m) => m.gi === v), {
    message: "内存档位无效",
  }),
  diskGi: z.number().int().min(1).max(1000),
});

/** 以字母或数字开头，其余可为字母、数字、点、下划线、连字符 */
const tagPattern = /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,31}$/u;

export const TagSchema = z
  .string()
  .trim()
  .min(1, "标签不能为空")
  .max(32, "单个标签最长 32 个字符")
  .regex(tagPattern, {
    message: "标签须以字母或数字开头，只能包含字母、数字、.、_、-",
  });

export const TagsSchema = z
  .array(TagSchema)
  .max(20, "最多 20 个标签")
  .transform((tags) => {
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const tag of tags) {
      if (seen.has(tag)) continue;
      seen.add(tag);
      unique.push(tag);
    }
    return unique;
  });

export type SandboxTags = z.infer<typeof TagsSchema>;

/** 空闲自动关机的等待分钟数，至少 5 分钟 */
export const IdleMinutesSchema = z
  .number()
  .int("等待时长须为整数分钟")
  .min(5, "等待时长至少 5 分钟")
  .max(10080, "等待时长最长 7 天");

export const SandboxPortSchema = z.object({
  number: z.number().int(),
  protocol: z.enum(["http", "grpc", "ws", "tcp", "udp", "sctp"]).optional(),
  isPublic: z.boolean().optional(),
  publicAddress: z.string().nullable(),
  privateAddress: z.string().nullable(),
});

export type SandboxPort = z.infer<typeof SandboxPortSchema>;

export const SandboxEnvSchema = z.object({
  name: z.string(),
  value: z.string().default(""),
});

export const SandboxStorageSchema = z.object({
  name: z.string().optional(),
  path: z.string(),
  size: z.string().optional(),
});

export const SandboxConfigMapSchema = z.object({
  path: z.string(),
  value: z.string().default(""),
});

export const SandboxLaunchCommandSchema = z.object({
  command: z.string().optional(),
  args: z.array(z.string()).optional(),
});

export const SandboxImageRegistrySchema = z.object({
  username: z.string().optional(),
  serverAddress: z.string().optional(),
  /** 仅表示是否配置了密码，不回传明文 */
  hasPassword: z.boolean().optional(),
});

export type SandboxEnv = z.infer<typeof SandboxEnvSchema>;
export type SandboxStorage = z.infer<typeof SandboxStorageSchema>;
export type SandboxConfigMap = z.infer<typeof SandboxConfigMapSchema>;

export const SandboxSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  state: SandboxStateSchema,
  cpu: z.number(),
  memoryGi: z.number(),
  diskGi: z.number(),
  replicas: z.number().int().min(1).default(1),
  publicUrl: z.string().nullable(),
  ports: z.array(SandboxPortSchema).default([]),
  env: z.array(SandboxEnvSchema).default([]),
  storage: z.array(SandboxStorageSchema).default([]),
  configMap: z.array(SandboxConfigMapSchema).default([]),
  launchCommand: SandboxLaunchCommandSchema.optional(),
  image: z.string().optional(),
  imageRegistry: SandboxImageRegistrySchema.nullable().optional(),
  templateId: z.string().optional(),
  regionId: RegionIdSchema.optional(),
  regionName: z.string().optional(),
  tags: z.array(z.string()).default([]),
  autoShutdown: z.boolean().default(false),
  idleMinutes: IdleMinutesSchema.default(5),
  ideEnabled: z.boolean().default(false),
  desktopEnabled: z.boolean().default(false),
  /** 本次进入 running 的时间；未运行时为空 */
  runningStartedAt: z.string().nullable().optional(),
  inflight: z.number().int().min(0).default(0),
  lastActivityAt: z.string().optional(),
  createdAt: z.string().optional(),
  upTime: z.string().optional(),
});

export type Sandbox = z.infer<typeof SandboxSchema>;

export const CreateSandboxEnvSchema = z.object({
  name: z.string().min(1).max(128),
  value: z.string().max(4096).default(""),
});
