import { harnessTools, type HarnessTool } from "../harness/tools.http";

/** 请求头带 x-sandbox-id 时，只暴露这些工具。 */
export const SANDBOX_SCOPED_TOOL_NAMES = [
  "read_file",
  "write_file",
  "edit_file",
  "delete_file",
  "grep_file",
  "glob_file",
  "exec",
] as const;

export type SandboxScopedToolName = (typeof SANDBOX_SCOPED_TOOL_NAMES)[number];

const scopedNameSet = new Set<string>(SANDBOX_SCOPED_TOOL_NAMES);

/** Agent 可见的说明：不出现 sandbox_id / 目标沙箱。 */
const scopedCopy: Record<
  SandboxScopedToolName,
  { description: string; fields?: Record<string, string> }
> = {
  read_file: {
    description: [
      "读取文件，返回带行号内容。",
      "图片/二进制文件整文件返回。",
      "不要用 exec 读文件。",
    ].join("\n"),
    fields: {
      path: "绝对路径，必须以 / 开头",
    },
  },
  write_file: {
    description: [
      "创建或覆盖文件。",
      "已有文件优先用 edit_file 做精确替换，避免整文件重写。",
      "会自动创建父目录。",
    ].join("\n"),
    fields: {
      path: "绝对路径，必须以 / 开头",
    },
  },
  edit_file: {
    description: [
      "在文件中做精确字符串替换。",
      "默认要求被替换的原文唯一匹配。",
    ].join("\n"),
    fields: {
      path: "绝对路径，必须以 / 开头",
    },
  },
  delete_file: {
    description: "删除普通文件。不能删目录。",
    fields: {
      path: "绝对路径，必须以 / 开头",
    },
  },
  grep_file: {
    description: [
      "按正则搜索文件内容。",
      "精确字符串/符号搜索请用本工具，不要用 exec 调 grep/rg。",
    ].join("\n"),
    fields: {
      path: "搜索的文件或目录绝对路径，默认 /",
    },
  },
  glob_file: {
    description: [
      "按 glob 模式查找文件路径。",
      "结果按修改时间从新到旧排列，最多 200 条。",
    ].join("\n"),
  },
  exec: {
    description: [
      "执行 shell 命令。",
      "读/写/搜文件请用 read_file、write_file、edit_file、grep_file、glob_file，不要用本工具代替。",
      "已停止时会先开机。单路输出上限 1MB。",
    ].join("\n"),
  },
};

export function isSandboxScopedToolName(
  name: string
): name is SandboxScopedToolName {
  return scopedNameSet.has(name);
}

export function sandboxScopedHarnessTools(): HarnessTool[] {
  return harnessTools.filter((tool) => isSandboxScopedToolName(tool.name));
}

/** 去掉 sandbox_id，并换成对 agent 无感的说明。 */
export function toSandboxScopedTool(tool: HarnessTool) {
  const name = tool.name as SandboxScopedToolName;
  const copy = scopedCopy[name];
  return {
    name: tool.name,
    description: copy?.description ?? tool.description,
    inputSchema: stripSandboxId(tool.inputSchema, copy?.fields),
  };
}

export function listSandboxScopedMcpTools() {
  return sandboxScopedHarnessTools().map(toSandboxScopedTool);
}

function stripSandboxId(
  schema: Record<string, unknown> | undefined,
  fieldDescriptions?: Record<string, string>
): Record<string, unknown> {
  const base = schema
    ? structuredClone(schema)
    : { type: "object", properties: {} };
  const properties =
    base.properties &&
    typeof base.properties === "object" &&
    !Array.isArray(base.properties)
      ? (base.properties as Record<string, unknown>)
      : {};
  delete properties.sandbox_id;

  if (fieldDescriptions) {
    for (const [key, description] of Object.entries(fieldDescriptions)) {
      const field = properties[key];
      if (field && typeof field === "object" && !Array.isArray(field)) {
        (field as Record<string, unknown>).description = description;
      }
    }
  }

  const required = Array.isArray(base.required)
    ? base.required.filter((item) => item !== "sandbox_id")
    : undefined;

  return {
    ...base,
    properties,
    ...(required ? { required } : {}),
  };
}
