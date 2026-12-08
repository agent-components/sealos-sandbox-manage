import { openApiDocument } from "../openapi/document";
import { mcpDocument } from "../mcp/document";

type JsonSchema = {
  type?: string | string[];
  enum?: unknown[];
  const?: unknown;
  description?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  $ref?: string;
  allOf?: JsonSchema[];
  format?: string;
  example?: unknown;
};

type OpenApiMedia = { schema?: JsonSchema; example?: unknown };
type OpenApiParam = {
  name?: string;
  in?: string;
  required?: boolean;
  description?: string;
  schema?: JsonSchema;
};
type OpenApiOp = {
  operationId?: string;
  summary?: string;
  description?: string;
  parameters?: OpenApiParam[];
  requestBody?: {
    required?: boolean;
    content?: Record<string, OpenApiMedia>;
  };
  responses?: Record<
    string,
    { description?: string; content?: Record<string, OpenApiMedia> }
  >;
};

const METHODS = ["get", "post", "put", "patch", "delete"] as const;

/** 公开全文文档：OpenAPI + MCP，供 AI / 机器直接阅读。 */
export function apiDocsMarkdown(): string {
  const openapi = openApiDocument() as unknown as {
    info?: { title?: string; version?: string; description?: string };
    servers?: Array<{ url?: string }>;
    paths?: Record<string, Record<string, OpenApiOp>>;
    components?: { schemas?: Record<string, JsonSchema> };
  };
  const mcp = mcpDocument();
  const server =
    openapi.servers?.[0]?.url?.replace(/\/$/, "") ?? "/api/openapi";
  const components = openapi.components?.schemas ?? {};
  const lines: string[] = [];

  lines.push(`# ${openapi.info?.title ?? "API"}`);
  if (openapi.info?.version) lines.push(`版本：${openapi.info.version}`);
  lines.push("");
  lines.push(
    "本文档为公开全文，无需鉴权即可获取。机器可读源：`GET /api/openapi.json`、`GET /api/mcp.json`、`GET /api/docs`。"
  );
  lines.push("");

  lines.push("## OpenAPI");
  if (openapi.info?.description) {
    lines.push(openapi.info.description.replace(/`([^`]+)`/g, "$1"));
    lines.push("");
  }
  lines.push(`基础路径：\`${server}\``);
  lines.push("认证：请求头 `Authorization: Bearer <登录令牌或访问令牌>`");
  lines.push("");

  for (const [path, item] of Object.entries(openapi.paths ?? {})) {
    for (const method of METHODS) {
      const op = item[method];
      if (!op) continue;
      const href = `${server}${path}`;
      lines.push(`### ${op.summary ?? op.operationId ?? path}`);
      lines.push(`\`${method.toUpperCase()} ${href}\``);
      if (op.description) {
        lines.push("");
        lines.push(op.description.replace(/`([^`]+)`/g, "$1"));
      }
      const params = (op.parameters ?? []).filter((p) => p.name);
      if (params.length) {
        lines.push("");
        lines.push("参数：");
        for (const param of params) {
          const schema = resolveSchema(param.schema, components);
          const bits = [
            param.required ? "必填" : "可选",
            param.in,
            schemaType(schema),
          ].filter(Boolean);
          lines.push(
            `- \`${param.name}\`（${bits.join(" · ")}）${
              param.description || schema.description
                ? `：${param.description || schema.description}`
                : ""
            }`
          );
        }
      }
      const bodyEntries = Object.entries(op.requestBody?.content ?? {});
      if (bodyEntries.length) {
        lines.push("");
        lines.push(`请求体${op.requestBody?.required ? "（必填）" : ""}：`);
        for (const [mediaType, media] of bodyEntries) {
          lines.push(`- 类型：\`${mediaType}\``);
          appendSchema(
            lines,
            resolveSchema(media.schema, components),
            components,
            1
          );
          if (media.example !== undefined) {
            lines.push("  示例：");
            lines.push("  ```json");
            lines.push(indent(JSON.stringify(media.example, null, 2), 2));
            lines.push("  ```");
          }
        }
      }
      const responses = Object.entries(op.responses ?? {});
      if (responses.length) {
        lines.push("");
        lines.push("响应：");
        for (const [status, response] of responses) {
          lines.push(
            `- \`${status}\`${
              response.description ? `：${response.description}` : ""
            }`
          );
          for (const [mediaType, media] of Object.entries(
            response.content ?? {}
          )) {
            lines.push(`  - \`${mediaType}\``);
            appendSchema(
              lines,
              resolveSchema(media.schema, components),
              components,
              2
            );
            if (media.example !== undefined) {
              lines.push("    示例：");
              lines.push("    ```json");
              lines.push(indent(JSON.stringify(media.example, null, 2), 4));
              lines.push("    ```");
            }
          }
        }
      }
      lines.push("");
    }
  }

  lines.push("## MCP");
  if (mcp.info?.description) {
    lines.push(mcp.info.description);
    lines.push("");
  }
  lines.push(`端点：\`${mcp.endpoint.method} ${mcp.endpoint.path}\``);
  lines.push(`传输：${mcp.transport}`);
  lines.push(
    `协议版本：${mcp.protocolVersions.join("、")}（默认 ${
      mcp.defaultProtocolVersion
    }）`
  );
  lines.push(`沙箱内形态请求头：\`${mcp.sandboxHeader}\``);
  lines.push("");

  lines.push("### 方法");
  for (const method of mcp.methods) {
    lines.push(`- \`${method.name}\`：${method.description}`);
  }
  lines.push("");

  lines.push("### 默认工具");
  lines.push("未带 `x-sandbox-id` 时，`tools/list` 返回下列工具。");
  lines.push("");
  for (const tool of mcp.tools) {
    appendMcpTool(lines, tool);
  }

  lines.push("### 沙箱内工具（x-sandbox-id）");
  lines.push(
    "请求头带 `x-sandbox-id` 时，仅返回下列工具；参数中不含 `sandbox_id`，由服务端注入。"
  );
  lines.push("");
  for (const tool of mcp.sandboxTools) {
    appendMcpTool(lines, tool);
  }

  return `${lines.join("\n").trim()}\n`;
}

function appendMcpTool(
  lines: string[],
  tool: {
    name: string;
    summary: string;
    description: string;
    inputSchema: unknown;
  }
) {
  lines.push(`#### ${tool.summary}`);
  lines.push(`工具名：\`${tool.name}\``);
  if (tool.description) {
    lines.push("");
    lines.push(tool.description);
  }
  const schema = (tool.inputSchema ?? {}) as JsonSchema;
  const properties = Object.entries(schema.properties ?? {});
  if (properties.length) {
    const required = new Set(schema.required ?? []);
    lines.push("");
    lines.push("参数：");
    for (const [name, property] of properties) {
      appendField(lines, name, property, required.has(name), 0);
    }
  }
  lines.push("");
}

function appendField(
  lines: string[],
  name: string,
  schema: JsonSchema,
  required: boolean,
  depth: number
) {
  const pad = "  ".repeat(depth);
  const bits = [required ? "必填" : "可选", schemaType(schema)].filter(Boolean);
  lines.push(
    `${pad}- \`${name}\`（${bits.join(" · ")}）${
      schema.description ? `：${schema.description}` : ""
    }`
  );
  if (depth >= 2) return;
  for (const [child, childSchema] of Object.entries(schema.properties ?? {})) {
    appendField(
      lines,
      child,
      childSchema,
      (schema.required ?? []).includes(child),
      depth + 1
    );
  }
  const items = schema.items;
  if (items?.properties) {
    for (const [child, childSchema] of Object.entries(items.properties)) {
      appendField(
        lines,
        child,
        childSchema,
        (items.required ?? []).includes(child),
        depth + 1
      );
    }
  }
}

function appendSchema(
  lines: string[],
  schema: JsonSchema,
  components: Record<string, JsonSchema>,
  indentLevel: number
) {
  const pad = "  ".repeat(indentLevel);
  const resolved = resolveSchema(schema, components);
  const properties = Object.entries(resolved.properties ?? {});
  if (!properties.length) {
    const type = schemaType(resolved);
    if (type || resolved.description) {
      lines.push(
        `${pad}- ${[type, resolved.description].filter(Boolean).join(" · ")}`
      );
    }
    return;
  }
  const required = new Set(resolved.required ?? []);
  for (const [name, property] of properties) {
    const field = resolveSchema(property, components);
    const bits = [
      required.has(name) ? "必填" : "可选",
      schemaType(field),
    ].filter(Boolean);
    lines.push(
      `${pad}- \`${name}\`（${bits.join(" · ")}）${
        field.description ? `：${field.description}` : ""
      }`
    );
    if (indentLevel < 3 && field.properties) {
      appendSchema(lines, field, components, indentLevel + 1);
    }
    if (indentLevel < 3 && field.items?.properties) {
      appendSchema(lines, field.items, components, indentLevel + 1);
    }
  }
}

function resolveSchema(
  schema: JsonSchema | undefined,
  components: Record<string, JsonSchema>,
  seen = new Set<string>()
): JsonSchema {
  if (!schema) return {};
  if (schema.$ref) {
    const name = schema.$ref.split("/").pop() ?? "";
    if (!name || seen.has(name)) return { description: schema.description };
    const target = components[name];
    if (!target) return schema;
    const next = new Set(seen);
    next.add(name);
    const resolved = resolveSchema(target, components, next);
    return {
      ...resolved,
      description: schema.description || resolved.description,
    };
  }
  if (schema.allOf?.length) {
    const parts = schema.allOf.map((part) =>
      resolveSchema(part, components, seen)
    );
    const properties: Record<string, JsonSchema> = {};
    const required: string[] = [];
    for (const part of parts) {
      Object.assign(properties, part.properties);
      if (part.required) required.push(...part.required);
    }
    return {
      type: "object",
      properties,
      required,
      description: [schema.description, ...parts.map((p) => p.description)]
        .filter(Boolean)
        .join(" "),
    };
  }
  return schema;
}

function schemaType(schema: JsonSchema | undefined): string {
  if (!schema) return "";
  if (schema.const !== undefined) return String(schema.const);
  const types = Array.isArray(schema.type)
    ? schema.type
    : schema.type
    ? [schema.type]
    : [];
  if (schema.enum?.length) {
    const values = schema.enum.map((item) => String(item)).join(" | ");
    return types.length ? `${types.join(" | ")} · ${values}` : values;
  }
  if (types.includes("array") || schema.items) {
    const item = schemaType(schema.items);
    return item ? `${item}[]` : "array";
  }
  if (types.length) {
    return schema.format
      ? `${types.join(" | ")} · ${schema.format}`
      : types.join(" | ");
  }
  if (schema.properties) return "object";
  return "";
}

function indent(text: string, spaces: number) {
  const pad = " ".repeat(spaces);
  return text
    .split("\n")
    .map((line) => `${pad}${line}`)
    .join("\n");
}
