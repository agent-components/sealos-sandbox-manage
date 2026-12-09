import { PRODUCT_NAME } from "../../infrastructure/product";
import { CPU_OPTIONS, MEMORY_OPTIONS } from "../sealos/resources";

const cpuSchema = {
  type: "number",
  enum: [...CPU_OPTIONS],
  description: "CPU 核数档位",
} as const;

const memorySchema = {
  type: "number",
  enum: MEMORY_OPTIONS.map((item) => item.gi),
  description: "内存 Gi。0.125 表示 128M，0.5 表示 512M",
} as const;

const idleMinutesSchema = {
  type: "integer",
  minimum: 5,
  maximum: 10080,
  description:
    "空闲等待分钟数，至少 5。超时后自动关机（OpenAPI/REST 活动均计入）",
} as const;

const sandboxSchema = {
  type: "object",
  required: [
    "id",
    "state",
    "cpu",
    "memoryGi",
    "diskGi",
    "publicUrl",
    "tags",
    "autoShutdown",
    "idleMinutes",
    "inflight",
  ],
  properties: {
    id: { type: "string" },
    name: { type: "string" },
    state: {
      type: "string",
      enum: ["starting", "running", "stopped", "error"],
      description: "沙箱状态",
    },
    cpu: { type: "number" },
    memoryGi: { type: "number" },
    diskGi: { type: "number" },
    publicUrl: { type: ["string", "null"] },
    replicas: {
      type: "integer",
      minimum: 1,
      description: "实例数",
    },
    ports: {
      type: "array",
      items: {
        type: "object",
        required: ["number", "publicAddress", "privateAddress"],
        properties: {
          number: { type: "integer", description: "容器端口" },
          protocol: {
            type: "string",
            enum: ["http", "grpc", "ws", "tcp", "udp", "sctp"],
          },
          isPublic: { type: "boolean" },
          publicAddress: {
            type: ["string", "null"],
            description: "公网地址",
          },
          privateAddress: {
            type: ["string", "null"],
            description: "内网地址",
          },
        },
      },
    },
    env: {
      type: "array",
      items: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string" },
          value: { type: "string" },
        },
      },
    },
    storage: {
      type: "array",
      items: {
        type: "object",
        required: ["path"],
        properties: {
          name: {
            type: "string",
            description:
              "卷名。由挂载路径生成，例如 /home/workspace → vn-homevn-workspace",
          },
          path: { type: "string" },
          size: { type: "string", description: "如 3Gi" },
        },
      },
    },
    configMap: {
      type: "array",
      items: {
        type: "object",
        required: ["path"],
        properties: {
          path: { type: "string" },
          value: { type: "string" },
        },
      },
    },
    launchCommand: {
      type: "object",
      properties: {
        command: { type: "string" },
        args: { type: "array", items: { type: "string" } },
      },
    },
    image: { type: "string" },
    imageRegistry: {
      type: ["object", "null"],
      properties: {
        username: { type: "string" },
        serverAddress: { type: "string" },
        hasPassword: {
          type: "boolean",
          description: "是否配置了仓库密码（不回传明文）",
        },
      },
    },
    templateId: { type: "string" },
    tags: { type: "array", items: { type: "string" } },
    autoShutdown: {
      type: "boolean",
      description: "空闲超时后是否自动关机",
    },
    idleMinutes: idleMinutesSchema,
    inflight: {
      type: "integer",
      minimum: 0,
      description: "进行中的 API 请求数",
    },
    lastActivityAt: {
      type: "string",
      description:
        "上次活跃时间（ISO 8601）。API 调用成功、开机，以及修改自动关机配置时更新",
    },
    createdAt: { type: "string" },
    upTime: { type: "string" },
  },
} as const;

const errorSchema = {
  type: "object",
  required: ["error"],
  properties: {
    error: { type: "string" },
    details: {},
  },
} as const;

const sandboxResponse = {
  type: "object",
  required: ["sandbox"],
  properties: { sandbox: sandboxSchema },
} as const;

const sandboxId = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string" },
  description: "沙箱 ID",
} as const;

const userAuth = [{ bearerAuth: [] }];

const createSandboxBody = {
  type: "object",
  required: ["templateId"],
  properties: {
    templateId: { type: "string", minLength: 1, description: "模板 ID" },
    regionId: {
      type: "string",
      enum: ["gzg", "hzh", "bja"],
      description:
        "可选。区域 ID（gzg 广州 / hzh 杭州 / bja 北京）。省略时使用「系统设置」中的默认区域",
    },
    name: {
      type: "string",
      minLength: 1,
      maxLength: 48,
      pattern: "^[a-z0-9]([a-z0-9-]*[a-z0-9])?$",
      description:
        "省略时由服务端生成。小写字母、数字和连字符，首尾为字母或数字",
    },
    cpu: cpuSchema,
    memoryGi: memorySchema,
    diskGi: {
      type: "integer",
      minimum: 1,
      maximum: 1000,
      description: "磁盘 Gi",
    },
    env: {
      type: "array",
      items: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 128 },
          value: { type: "string", maxLength: 4096, default: "" },
        },
      },
    },
    tags: {
      type: "array",
      maxItems: 20,
      items: {
        type: "string",
        minLength: 1,
        maxLength: 32,
        pattern: "^[\\p{L}\\p{N}][\\p{L}\\p{N}._-]{0,31}$",
      },
    },
    autoShutdown: {
      type: "boolean",
      description: "省略时使用模板配置。空闲超时后是否自动关机",
    },
    idleMinutes: {
      ...idleMinutesSchema,
      description: "省略时使用模板配置。空闲等待分钟数，至少 5",
    },
  },
} as const;

const templatePortItem = {
  type: "object",
  required: ["number"],
  properties: {
    number: { type: "integer", minimum: 1, maximum: 65535 },
    protocol: {
      type: "string",
      enum: ["http", "grpc", "ws", "tcp", "udp", "sctp"],
      default: "http",
    },
    isPublic: { type: "boolean", default: true },
  },
} as const;

const templateEnvItem = {
  type: "object",
  required: ["name"],
  properties: {
    name: { type: "string", minLength: 1, maxLength: 128 },
    value: { type: "string", maxLength: 4096, default: "" },
  },
} as const;

const templateStorageItem = {
  type: "object",
  required: ["path", "size"],
  properties: {
    name: {
      type: "string",
      maxLength: 63,
      description: "可选。服务端会按挂载路径重写卷名",
    },
    path: { type: "string", minLength: 1, maxLength: 256 },
    size: {
      type: "string",
      pattern: "^\\d+(\\.\\d+)?(Gi|Ti)$",
      description: "如 3Gi、1Ti",
    },
  },
} as const;

const templateConfigMapItem = {
  type: "object",
  required: ["path"],
  properties: {
    path: { type: "string", minLength: 1, maxLength: 256 },
    value: { type: "string", default: "" },
  },
} as const;

const createTemplateBody = {
  type: "object",
  required: ["name", "image"],
  properties: {
    id: {
      type: "string",
      minLength: 1,
      maxLength: 48,
      pattern: "^[a-z0-9]([a-z0-9-]*[a-z0-9])?$",
      description:
        "可选。省略时由服务端生成。小写字母、数字和连字符，首尾为字母或数字",
    },
    name: { type: "string", minLength: 1, maxLength: 64 },
    description: { type: "string", maxLength: 200 },
    image: { type: "string", minLength: 1, maxLength: 256 },
    imageRegistry: {
      type: ["object", "null"],
      description: "私有镜像仓库账号；创建时需提供完整凭据",
      properties: {
        username: { type: "string", minLength: 1 },
        password: { type: "string", minLength: 1 },
        serverAddress: { type: "string", minLength: 1 },
      },
      required: ["username", "password", "serverAddress"],
    },
    launchCommand: {
      type: "object",
      properties: {
        command: { type: "string", maxLength: 512 },
        args: { type: "array", items: { type: "string", maxLength: 512 } },
      },
    },
    cpu: { ...cpuSchema, default: 0.5 },
    memoryGi: { ...memorySchema, default: 0.5 },
    replicas: { type: "integer", minimum: 1, maximum: 20, default: 1 },
    autoShutdown: {
      type: "boolean",
      default: false,
      description: "空闲超时后是否自动关机",
    },
    idleMinutes: { ...idleMinutesSchema, default: 5 },
    ports: {
      type: "array",
      minItems: 1,
      items: templatePortItem,
      default: [{ number: 80, protocol: "http", isPublic: true }],
    },
    env: { type: "array", items: templateEnvItem, default: [] },
    storage: { type: "array", items: templateStorageItem, default: [] },
    configMap: { type: "array", items: templateConfigMapItem, default: [] },
  },
} as const;

const updateTemplateBody = {
  type: "object",
  description: "只提交要修改的字段，未出现的字段保持不变",
  properties: {
    name: createTemplateBody.properties.name,
    description: createTemplateBody.properties.description,
    image: createTemplateBody.properties.image,
    imageRegistry: createTemplateBody.properties.imageRegistry,
    launchCommand: createTemplateBody.properties.launchCommand,
    cpu: cpuSchema,
    memoryGi: memorySchema,
    replicas: { type: "integer", minimum: 1, maximum: 20 },
    autoShutdown: {
      type: "boolean",
      description: "空闲超时后是否自动关机",
    },
    idleMinutes: idleMinutesSchema,
    ports: { type: "array", minItems: 1, items: templatePortItem },
    env: { type: "array", items: templateEnvItem },
    storage: { type: "array", items: templateStorageItem },
    configMap: { type: "array", items: templateConfigMapItem },
  },
} as const;

const templateCreatedSchema = {
  type: "object",
  required: [
    "id",
    "name",
    "image",
    "cpu",
    "memoryGi",
    "replicas",
    "autoShutdown",
    "idleMinutes",
    "ports",
    "env",
    "storage",
    "configMap",
    "owner",
  ],
  properties: {
    id: { type: "string" },
    name: { type: "string" },
    description: { type: ["string", "null"] },
    image: { type: "string" },
    imageRegistry: {
      type: ["object", "null"],
      properties: {
        username: { type: "string" },
        serverAddress: { type: "string" },
        hasPassword: {
          type: "boolean",
          description: "是否配置了仓库密码（不回传明文）",
        },
      },
    },
    launchCommand: {
      type: ["object", "null"],
      properties: {
        command: { type: "string" },
        args: { type: "array", items: { type: "string" } },
      },
    },
    cpu: { type: "number" },
    memoryGi: { type: "number" },
    replicas: { type: "integer" },
    autoShutdown: { type: "boolean" },
    idleMinutes: idleMinutesSchema,
    ports: { type: "array", items: templatePortItem },
    env: { type: "array", items: templateEnvItem },
    storage: { type: "array", items: templateStorageItem },
    configMap: { type: "array", items: templateConfigMapItem },
    owner: { type: "string" },
    createdAt: { type: ["string", "null"] },
    updatedAt: { type: ["string", "null"] },
  },
} as const;

const templateResponse = {
  type: "object",
  required: ["template"],
  properties: { template: templateCreatedSchema },
} as const;

function errors(
  ...codes: Array<400 | 401 | 403 | 404 | 409 | 413 | 500 | 504>
) {
  const text: Record<number, string> = {
    400: "参数校验失败",
    401: "未登录",
    403: "无权访问该沙箱",
    404: "沙箱不存在",
    409: "沙箱未在运行",
    413: "命令输出超过 1MB",
    500: "服务器错误",
    504: "命令执行超时",
  };
  return Object.fromEntries(
    codes.map((code) => [
      String(code),
      {
        description: text[code],
        content: { "application/json": { schema: errorSchema } },
      },
    ])
  );
}

/**
 * 沙箱 OpenAPI 文档。
 * `servers.url` 为 `/api/openapi`（路径定义仍相对于 `/api/v1` 资源前缀）。
 */
export function openApiDocument() {
  return {
    openapi: "3.1.0",
    info: {
      title: PRODUCT_NAME,
      version: "0.1.0",
      description:
        "查看、创建、更新与删除模板（列表为摘要，详情含全部配置）；查看、创建、删除沙箱，关机、开机，以及在运行中的沙箱内执行命令。认证为 `Authorization: Bearer` 访问令牌（控制台「令牌」页创建），并受令牌权限约束。",
    },
    servers: [{ url: "/api/openapi" }],
    paths: {
      "/templates": {
        get: {
          operationId: "listTemplates",
          summary: "查看可用模板",
          description:
            "返回模板摘要：id、名称、镜像，以及默认 CPU、内存和磁盘。完整配置请调用 getTemplate。",
          security: userAuth,
          parameters: [
            {
              name: "q",
              in: "query",
              description: "匹配模板 ID、名称或镜像，不区分大小写",
              schema: { type: "string" },
            },
            {
              name: "current",
              in: "query",
              description: "页码，从 1 开始。未传 pageSize 时忽略，返回全部",
              schema: { type: "integer", minimum: 1, default: 1 },
            },
            {
              name: "pageSize",
              in: "query",
              description: "每页条数，最大 100。省略时返回全部匹配结果",
              schema: { type: "integer", minimum: 1, maximum: 100 },
            },
          ],
          responses: {
            "200": {
              description:
                "可用模板。list 为当前页，total 为符合筛选条件的总数",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["list", "total"],
                    properties: {
                      list: {
                        type: "array",
                        items: {
                          type: "object",
                          required: [
                            "id",
                            "name",
                            "image",
                            "cpu",
                            "memoryGi",
                            "diskGi",
                          ],
                          properties: {
                            id: { type: "string" },
                            name: { type: "string" },
                            description: { type: "string", nullable: true },
                            image: { type: "string" },
                            cpu: { type: "number" },
                            memoryGi: { type: "number" },
                            diskGi: { type: "integer" },
                            owner: { type: "string" },
                            ownerName: { type: "string", nullable: true },
                          },
                        },
                      },
                      total: { type: "integer", minimum: 0 },
                    },
                  },
                },
              },
            },
            ...errors(401, 500),
          },
        },
        post: {
          operationId: "createTemplate",
          summary: "创建模板",
          description:
            "创建模板。id 可省略，由服务端生成。镜像仓库密码仅写入服务端，响应中不回传明文。",
          security: userAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: createTemplateBody,
                example: {
                  name: "dev",
                  image: "nginx:alpine",
                  cpu: 0.5,
                  memoryGi: 0.5,
                  ports: [{ number: 80, protocol: "http", isPublic: true }],
                  storage: [{ path: "/data", size: "3Gi" }],
                },
              },
            },
          },
          responses: {
            "201": {
              description: "已创建",
              content: { "application/json": { schema: templateResponse } },
            },
            "409": {
              description: "模板 ID 已存在",
              content: { "application/json": { schema: errorSchema } },
            },
            ...errors(400, 401, 500),
          },
        },
      },
      "/templates/{id}": {
        get: {
          operationId: "getTemplate",
          summary: "查看模板详情",
          description:
            "返回模板的全部配置：镜像、仓库账号（密码不回传明文）、启动命令、资源、端口、环境变量、目录映射、文件映射和空闲关机。非创建人看不到仓库用户名。",
          security: userAuth,
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
              description: "模板 ID",
            },
          ],
          responses: {
            "200": {
              description: "模板详情",
              content: { "application/json": { schema: templateResponse } },
            },
            "404": {
              description: "模板不存在",
              content: { "application/json": { schema: errorSchema } },
            },
            ...errors(401, 500),
          },
        },
        patch: {
          operationId: "updateTemplate",
          summary: "更新模板",
          description:
            "部分更新模板。只写入请求里出现的字段，其余保持不变。镜像仓库密码不回传明文。只有创建人可以修改。",
          security: userAuth,
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
              description: "模板 ID",
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": { schema: updateTemplateBody },
            },
          },
          responses: {
            "200": {
              description: "已更新",
              content: { "application/json": { schema: templateResponse } },
            },
            "403": {
              description: "只有创建人可以修改模板",
              content: { "application/json": { schema: errorSchema } },
            },
            "404": {
              description: "模板不存在",
              content: { "application/json": { schema: errorSchema } },
            },
            ...errors(400, 401, 500),
          },
        },
        delete: {
          operationId: "deleteTemplate",
          summary: "删除模板",
          description:
            "删除模板。仍有关联沙箱时拒绝，需先删除这些沙箱。只有创建人可以删除。",
          security: userAuth,
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" },
              description: "模板 ID",
            },
          ],
          responses: {
            "200": {
              description: "已删除",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["ok"],
                    properties: { ok: { type: "boolean", const: true } },
                  },
                },
              },
            },
            "403": {
              description: "只有创建人可以删除模板",
              content: { "application/json": { schema: errorSchema } },
            },
            "404": {
              description: "模板不存在",
              content: { "application/json": { schema: errorSchema } },
            },
            "409": {
              description: "仍有关联沙箱，需先删除这些沙箱",
              content: { "application/json": { schema: errorSchema } },
            },
            ...errors(401, 500),
          },
        },
      },
      "/sandboxes": {
        get: {
          operationId: "listSandboxes",
          summary: "查看沙箱列表",
          description:
            "以数据库中的沙箱记录为准。列表中的 state 从 Sealos 补充；其余字段来自数据库与关联模板。详情请调用 getSandbox。",
          security: userAuth,
          parameters: [
            {
              name: "tag",
              in: "query",
              description: "精确标签，可重复。需同时包含全部标签",
              schema: { type: "array", items: { type: "string" } },
              style: "form",
              explode: true,
            },
            {
              name: "q",
              in: "query",
              description:
                "标签关键词，空格或逗号分隔，每个词都要能在某个标签中找到",
              schema: { type: "string" },
            },
            {
              name: "keyword",
              in: "query",
              description: "匹配沙箱 ID、模板镜像或模板名称，不区分大小写",
              schema: { type: "string" },
            },
            {
              name: "state",
              in: "query",
              description:
                "按 Sealos 状态筛选；Sealos 上不存在的沙箱视为 error",
              schema: {
                type: "string",
                enum: ["starting", "running", "stopped", "error"],
              },
            },
            {
              name: "templateId",
              in: "query",
              description: "按模板 ID 精确筛选",
              schema: { type: "string" },
            },
            {
              name: "current",
              in: "query",
              description:
                "页码，从 1 开始。也接受别名 page。未传 pageSize 时忽略，返回全部",
              schema: { type: "integer", minimum: 1, default: 1 },
            },
            {
              name: "pageSize",
              in: "query",
              description:
                "每页条数，最大 100。也接受别名 limit。省略时返回全部匹配结果",
              schema: { type: "integer", minimum: 1, maximum: 100 },
            },
          ],
          responses: {
            "200": {
              description:
                "当前用户数据库中的沙箱列表（state 来自 Sealos）。list 为当前页，total 为符合筛选条件的总数",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["list", "total"],
                    properties: {
                      list: { type: "array", items: sandboxSchema },
                      total: { type: "integer", minimum: 0 },
                    },
                  },
                },
              },
            },
            ...errors(400, 401, 500),
          },
        },
        post: {
          operationId: "createSandbox",
          summary: "创建沙箱",
          security: userAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: createSandboxBody,
                example: {
                  templateId: "dev",
                  cpu: 0.5,
                  memoryGi: 0.5,
                  diskGi: 3,
                },
              },
            },
          },
          responses: {
            "201": {
              description: "已创建",
              content: { "application/json": { schema: sandboxResponse } },
            },
            ...errors(400, 401, 500),
          },
        },
      },
      "/sandboxes/{id}": {
        get: {
          operationId: "getSandbox",
          summary: "查看沙箱状态",
          security: userAuth,
          parameters: [sandboxId],
          responses: {
            "200": {
              description: "沙箱状态与详情。状态在 sandbox.state",
              content: { "application/json": { schema: sandboxResponse } },
            },
            ...errors(401, 403, 404, 500),
          },
        },
        delete: {
          operationId: "deleteSandbox",
          summary: "删除沙箱",
          security: userAuth,
          parameters: [sandboxId],
          responses: {
            "200": {
              description: "已删除",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["ok"],
                    properties: { ok: { type: "boolean", const: true } },
                  },
                },
              },
            },
            ...errors(401, 403, 404, 500),
          },
        },
      },
      "/sandboxes/{id}/sync-template": {
        post: {
          operationId: "syncSandboxFromTemplate",
          summary: "从关联模板更新沙箱",
          description:
            "立即按模板最新配置更新该沙箱对应的 Sealos 应用（控制台详情页则是先应用到表单，点保存配置时通过 PATCH applyTemplate 触发）。CPU/内存/磁盘/实例数保持不变；环境变量与模板合并，同名以沙箱为准；镜像、运行命令、端口、目录映射、文件映射、空闲关机等以模板为准。",
          security: userAuth,
          parameters: [sandboxId],
          responses: {
            "200": {
              description: "更新后的沙箱",
              content: { "application/json": { schema: sandboxResponse } },
            },
            ...errors(400, 401, 403, 404, 500),
          },
        },
      },
      "/sandboxes/{id}/stop": {
        post: {
          operationId: "stopSandbox",
          summary: "关机",
          security: userAuth,
          parameters: [sandboxId],
          responses: {
            "200": {
              description: "关机后的沙箱",
              content: { "application/json": { schema: sandboxResponse } },
            },
            ...errors(401, 403, 404, 500),
          },
        },
      },
      "/sandboxes/{id}/commands": {
        post: {
          operationId: "runSandboxCommand",
          summary: "在沙箱内执行命令",
          description:
            "通过 Pod exec 在容器里执行 `/bin/sh -c`。沙箱已停止时会先开机再执行。命令结束后返回退出码与输出；非零退出码仍是 HTTP 200，`ok` 为 false。请求超时约 60 秒。",
          security: userAuth,
          parameters: [sandboxId],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["command"],
                  properties: {
                    command: {
                      type: "string",
                      minLength: 1,
                      maxLength: 16384,
                      description: "交给 /bin/sh -c 的命令",
                    },
                  },
                },
                example: { command: "echo hello" },
              },
            },
          },
          responses: {
            "200": {
              description: "命令已执行。ok 表示退出码是否为 0",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["ok", "exitCode", "stdout", "stderr"],
                    properties: {
                      ok: { type: "boolean" },
                      exitCode: { type: "integer" },
                      stdout: { type: "string" },
                      stderr: { type: "string" },
                    },
                  },
                  example: {
                    ok: true,
                    exitCode: 0,
                    stdout: "1920 1080\n",
                    stderr: "",
                  },
                },
              },
            },
            ...errors(400, 401, 403, 404, 409, 413, 500, 504),
          },
        },
      },
      "/sandboxes/{id}/artifacts": {
        get: {
          operationId: "getSandboxArtifact",
          summary: "获取沙箱内的文件",
          description:
            "读取运行中沙箱里的绝对路径。HTML、JavaScript、CSS、JSON、Markdown、XML、源代码等文本文件以对应的文本类型流式返回原文。图片返回 JSON，`encoding` 为 base64，`data` 为文件内容。其他文件以 `application/octet-stream` 附件流下载。单文件不超过 32MB。",
          security: userAuth,
          parameters: [
            sandboxId,
            {
              name: "path",
              in: "query",
              required: true,
              description: "沙箱内的绝对路径，例如 /tmp/ogb-panel.jpg",
              schema: { type: "string", minLength: 1, maxLength: 4096 },
            },
          ],
          responses: {
            "200": {
              description: "文本流、图片 base64，或附件流",
              content: {
                "text/plain": {
                  schema: { type: "string" },
                },
                "text/html": {
                  schema: { type: "string" },
                },
                "text/javascript": {
                  schema: { type: "string" },
                },
                "text/css": {
                  schema: { type: "string" },
                },
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["path", "mediaType", "encoding", "data"],
                    properties: {
                      path: { type: "string" },
                      mediaType: { type: "string" },
                      encoding: { type: "string", const: "base64" },
                      data: { type: "string", description: "图片的 base64" },
                    },
                  },
                },
                "application/octet-stream": {
                  schema: {
                    type: "string",
                    contentMediaType: "application/octet-stream",
                  },
                },
              },
            },
            ...errors(400, 401, 403, 404, 409, 413, 500),
          },
        },
      },
      "/sandboxes/{id}/resume": {
        post: {
          operationId: "resumeSandbox",
          summary: "开机",
          security: userAuth,
          parameters: [sandboxId],
          responses: {
            "200": {
              description: "开机后的沙箱",
              content: { "application/json": { schema: sandboxResponse } },
            },
            ...errors(401, 403, 404, 500),
          },
        },
      },
      "/billing": {
        get: {
          operationId: "getBilling",
          summary: "用量账单",
          description:
            "按每个沙箱所属区域汇总当前用户的 CPU、内存、存储卷与公网端口用量及费用。区域为广州、杭州、北京；沙箱没有有效区域时归入广州，区域未配置单价时使用内置默认单价。不含外网流量；不计功能上线前的历史用量。省略 from/to 时默认本月月初至当前时刻。",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              name: "from",
              in: "query",
              description: "区间起点（含），ISO 8601",
              schema: { type: "string", format: "date-time" },
            },
            {
              name: "to",
              in: "query",
              description: "区间终点，ISO 8601",
              schema: { type: "string", format: "date-time" },
            },
          ],
          responses: {
            "200": {
              description: "区间合计；先按区域、再按沙箱明细",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["from", "to", "total", "regions"],
                    properties: {
                      from: { type: "string", format: "date-time" },
                      to: { type: "string", format: "date-time" },
                      total: { $ref: "#/components/schemas/BillingUsage" },
                      regions: {
                        type: "array",
                        items: {
                          allOf: [
                            { $ref: "#/components/schemas/BillingUsage" },
                            {
                              type: "object",
                              required: ["regionId", "regionName", "sandboxes"],
                              properties: {
                                regionId: {
                                  type: "string",
                                  enum: ["gzg", "hzh", "bja"],
                                },
                                regionName: { type: "string" },
                                sandboxes: {
                                  type: "array",
                                  items: {
                                    allOf: [
                                      {
                                        $ref: "#/components/schemas/BillingUsage",
                                      },
                                      {
                                        type: "object",
                                        required: [
                                          "sandboxId",
                                          "regionId",
                                          "regionName",
                                        ],
                                        properties: {
                                          sandboxId: { type: "string" },
                                          regionId: {
                                            type: "string",
                                            enum: ["gzg", "hzh", "bja"],
                                          },
                                          regionName: { type: "string" },
                                        },
                                      },
                                    ],
                                  },
                                },
                              },
                            },
                          ],
                        },
                      },
                    },
                  },
                },
              },
            },
            ...errors(400, 401, 500),
          },
        },
      },
    },
    components: {
      schemas: {
        BillingUsage: {
          type: "object",
          required: [
            "cpuCoreHours",
            "memoryGiHours",
            "storageGiHours",
            "portHours",
            "cpuCost",
            "memoryCost",
            "storageCost",
            "portCost",
            "totalCost",
          ],
          properties: {
            cpuCoreHours: { type: "number", description: "核·小时" },
            memoryGiHours: { type: "number", description: "GB·小时" },
            storageGiHours: { type: "number", description: "GB·小时" },
            portHours: { type: "number", description: "公网端口·小时" },
            cpuCost: { type: "number", description: "元，保留 4 位小数" },
            memoryCost: { type: "number", description: "元，保留 4 位小数" },
            storageCost: { type: "number", description: "元，保留 4 位小数" },
            portCost: { type: "number", description: "元，保留 4 位小数" },
            totalCost: { type: "number", description: "元，保留 4 位小数" },
          },
        },
      },
      securitySchemes: {
        oauth2: {
          type: "oauth2",
          description: "应用通过 OAuth 2.0 授权码 + PKCE 获取的访问令牌。",
          flows: {
            authorizationCode: {
              authorizationUrl: "/oauth/authorize",
              tokenUrl: "/oauth/token",
              scopes: {
                "sandbox:read": "查看沙箱",
                "sandbox:write": "创建、启停、删除沙箱",
                "sandbox:exec": "在沙箱内执行命令",
                "fs:read": "读取沙箱文件",
                "fs:write": "修改沙箱文件",
                "fs:exec": "执行脚本",
                "template:read": "查看模板",
                "template:write": "管理模板",
                "billing:read": "查看用量与账单",
              },
            },
          },
        },
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          description:
            "控制台「令牌」页创建的访问令牌（用于脚本/CI；应用请使用 OAuth 授权）。",
        },
      },
    },
  };
}
