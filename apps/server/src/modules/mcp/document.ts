import { harnessTools } from "../harness/tools.http";
import {
  listSandboxScopedMcpTools,
  sandboxScopedHarnessTools,
} from "./sandbox-scope";

const fieldCopy: Record<string, string> = {
  "Sandbox ID": "沙箱 ID",
  "Template ID": "模板 ID",
  "Template ID to create from": "用来创建沙箱的模板 ID",
  "Region: gzg (Guangzhou), hzh (Hangzhou), or bja (Beijing). Defaults to cluster setting.":
    "区域：gzg 广州、hzh 杭州、bja 北京。省略时使用系统设置中的默认区域",
  "Sandbox name. Auto-generated if omitted.": "沙箱名称。省略时自动生成",
  "CPU cores": "CPU 核数",
  "Memory in GiB": "内存 Gi",
  "Disk size in GiB": "磁盘 Gi",
  "Environment variable name": "环境变量名",
  "Environment variable value": "环境变量值",
  "Extra environment variables": "额外环境变量",
  "Tags for filtering": "用于筛选的标签",
  "Match template id, name, or image": "匹配模板 id、名称或镜像",
  "Page number (1-based)": "页码，从 1 开始",
  "Page size. Omit to return all matches.": "每页条数。省略时返回全部",
  "Require all of these exact tags": "必须同时包含这些标签",
  "Tag keyword search (space or comma separated)": "标签关键词，空格或逗号分隔",
  "Match sandbox id, template image, or template name":
    "匹配沙箱 id、模板镜像或模板名称",
  "Filter by sandbox state": "按沙箱状态筛选",
  "Filter by template ID": "按模板 ID 筛选",
};

function localizeSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => localizeSchema(item));
  if (!value || typeof value !== "object") return value;
  const record = value as Record<string, unknown>;
  const next: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(record)) {
    if (key === "description" && typeof item === "string") {
      next[key] = fieldCopy[item] ?? item;
      continue;
    }
    next[key] = localizeSchema(item);
  }
  return next;
}

const protocolVersions = ["2024-11-05", "2025-03-26", "2025-06-18"] as const;

/** 英文工具说明改成文档用语；已是中文的说明沿用工具定义。 */
const copy: Record<string, { summary: string; description?: string }> = {
  list_templates: {
    summary: "查看可用模板",
    description:
      "列出可用于创建沙箱的模板。返回 id、名称、镜像，以及默认 CPU、内存和磁盘。完整配置请用 get_template。",
  },
  get_template: {
    summary: "查看模板详情",
    description:
      "按 id 返回模板的全部配置：镜像、仓库账号（密码不回传明文）、启动命令、资源、端口、环境变量、目录映射、文件映射和空闲关机。非创建人看不到仓库用户名。",
  },
  create_template: {
    summary: "创建模板",
    description:
      "创建模板。id 可省略，由服务端生成。返回创建结果，镜像仓库密码不回传明文。",
  },
  update_template: {
    summary: "更新模板",
    description:
      "部分更新模板。只写入提交的字段，其余保持不变。镜像仓库密码不回传明文。只有创建人可以修改。",
  },
  delete_template: {
    summary: "删除模板",
    description:
      "删除模板。仍有关联沙箱时会拒绝，需先删除这些沙箱。只有创建人可以删除。",
  },
  list: {
    summary: "查看沙箱列表",
    description: "列出当前用户的沙箱。返回 id、状态、资源和公网地址。",
  },
  create: {
    summary: "创建沙箱",
    description: "从模板创建沙箱。",
  },
  get: {
    summary: "查看沙箱状态",
    description: "查看沙箱详情，包括状态、资源、端口和公网地址。",
  },
  delete: {
    summary: "删除沙箱",
    description: "永久删除沙箱及其云资源。",
  },
  sync_from_template: {
    summary: "从关联模板更新沙箱",
    description:
      "将关联模板应用到该沙箱（镜像、命令、端口、挂载、空闲关机）。保留当前 CPU、内存、磁盘和副本数；合并环境变量时，同名项以沙箱上的值为准。",
  },
  stop: {
    summary: "关机",
    description: "停止运行中的沙箱以释放计算资源。磁盘数据保留。",
  },
  resume: {
    summary: "开机",
    description: "启动已停止的沙箱，使其重新可访问。",
  },
  read_file: { summary: "获取沙箱内的文件" },
  write_file: { summary: "写入文件" },
  edit_file: { summary: "编辑文件" },
  delete_file: { summary: "删除文件" },
  grep_file: { summary: "搜索文件内容" },
  glob_file: { summary: "查找文件" },
  exec: { summary: "在沙箱内执行命令" },
};

function toolEntry(
  tool: {
    name: string;
    description?: string;
    inputSchema?: Record<string, unknown>;
  },
  descriptionOverride?: string
) {
  const text = copy[tool.name];
  return {
    name: tool.name,
    summary: text?.summary ?? tool.name,
    description:
      descriptionOverride ?? text?.description ?? tool.description ?? "",
    inputSchema: localizeSchema(
      tool.inputSchema ?? { type: "object", properties: {} }
    ),
  };
}

/** 控制台 MCP 文档。工具参数与 harness 工具定义一致。 */
export function mcpDocument() {
  const scoped = listSandboxScopedMcpTools();
  return {
    info: {
      title: "MCP",
      description:
        "无状态 JSON-RPC 2.0。请求头 Authorization: Bearer，使用控制台「令牌」页创建的访问令牌。若请求头带 x-sandbox-id，仅提供文件与命令工具，且参数中不含 sandbox_id。",
    },
    endpoint: { method: "POST" as const, path: "/api/mcp" },
    transport:
      "不使用会话。GET 与 DELETE 不可用。不支持批量请求。无 id 的通知返回 202 且无正文。请求体上限 1MB。非 initialize 请求若携带不支持的 mcp-protocol-version，返回 400。",
    protocolVersions: [...protocolVersions],
    defaultProtocolVersion: "2025-06-18",
    sandboxHeader: "x-sandbox-id",
    methods: [
      {
        name: "initialize",
        description:
          "协商协议版本，返回工具能力与服务信息。客户端给出的版本不在支持列表内时，使用 2025-06-18。说明中会列出当前形态下的工具名，并要求读、写、搜文件使用专用工具，不要用 exec 代替。",
      },
      {
        name: "ping",
        description: "保活。结果为空对象。",
      },
      {
        name: "tools/list",
        description:
          "返回当前形态下的工具。未带 x-sandbox-id 时为全量工具；带 x-sandbox-id 时仅文件与命令工具，且 schema 不含 sandbox_id。带 cursor 时返回空列表。",
      },
      {
        name: "tools/call",
        description:
          "调用工具。参数为 name 与 arguments。带 x-sandbox-id 时由服务端注入目标沙箱，arguments 中无需也不应依赖 sandbox_id。结果是一段文本，内容为对应接口的响应；HTTP 状态大于等于 400 时 isError 为 true。未知工具同样以 isError 返回。",
      },
    ],
    tools: harnessTools.map((tool) => toolEntry(tool)),
    sandboxTools: sandboxScopedHarnessTools().map((tool) => {
      const scopedTool = scoped.find((item) => item.name === tool.name);
      return toolEntry(
        {
          name: tool.name,
          description: scopedTool?.description,
          inputSchema: scopedTool?.inputSchema,
        },
        scopedTool?.description
      );
    }),
  };
}
