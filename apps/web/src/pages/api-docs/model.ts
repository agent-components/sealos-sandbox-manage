export type JsonSchema = {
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
  nullable?: boolean;
};

export type OpenApiParameter = {
  name?: string;
  in?: string;
  required?: boolean;
  description?: string;
  schema?: JsonSchema;
};

export type OpenApiMedia = {
  schema?: JsonSchema;
  example?: unknown;
};

export type OpenApiOperation = {
  operationId?: string;
  summary?: string;
  description?: string;
  parameters?: OpenApiParameter[];
  requestBody?: {
    required?: boolean;
    content?: Record<string, OpenApiMedia>;
  };
  responses?: Record<
    string,
    { description?: string; content?: Record<string, OpenApiMedia> }
  >;
  security?: Array<Record<string, unknown[]>>;
};

export type OpenApiDocument = {
  info?: { title?: string; description?: string; version?: string };
  servers?: Array<{ url?: string }>;
  paths?: Record<string, Record<string, OpenApiOperation>>;
  components?: {
    schemas?: Record<string, JsonSchema>;
    securitySchemes?: Record<string, { description?: string }>;
  };
};

export type ApiOperation = {
  id: string;
  method: string;
  path: string;
  href: string;
  summary: string;
  description: string;
  parameters: OpenApiParameter[];
  requestBody?: OpenApiOperation["requestBody"];
  responses: Array<{
    status: string;
    description: string;
    content?: Record<string, OpenApiMedia>;
  }>;
};

const METHODS = ["get", "post", "put", "patch", "delete"] as const;

export function isOpenApiDocument(value: unknown): value is OpenApiDocument {
  return Boolean(value) && typeof value === "object" && "paths" in value;
}

export function listOperations(doc: OpenApiDocument): ApiOperation[] {
  const server = doc.servers?.[0]?.url?.replace(/\/$/, "") ?? "";
  const operations: ApiOperation[] = [];
  for (const [path, item] of Object.entries(doc.paths ?? {})) {
    for (const method of METHODS) {
      const operation = item[method];
      if (!operation) continue;
      operations.push({
        id: operation.operationId || `${method} ${path}`,
        method: method.toUpperCase(),
        path,
        href: `${server}${path}`,
        summary: operation.summary || path,
        description: operation.description || "",
        parameters: operation.parameters ?? [],
        requestBody: operation.requestBody,
        responses: Object.entries(operation.responses ?? {}).map(
          ([status, response]) => ({
            status,
            description: response.description || "",
            content: response.content,
          }),
        ),
      });
    }
  }
  return operations;
}

export function schemaComponents(doc: OpenApiDocument) {
  return doc.components?.schemas ?? {};
}

export function resolveSchema(
  schema: JsonSchema | undefined,
  components: Record<string, JsonSchema>,
  seen = new Set<string>(),
): JsonSchema {
  if (!schema) return {};
  if (schema.$ref) {
    const name = schema.$ref.split("/").pop() ?? "";
    if (!name || seen.has(name)) return { description: schema.description };
    const target = components[name];
    if (!target) return schema;
    const nextSeen = new Set(seen);
    nextSeen.add(name);
    const resolved = resolveSchema(target, components, nextSeen);
    return {
      ...resolved,
      description: schema.description || resolved.description,
    };
  }
  if (schema.allOf?.length) {
    const parts = schema.allOf.map((part) =>
      resolveSchema(part, components, seen),
    );
    const properties: Record<string, JsonSchema> = {};
    const required: string[] = [];
    for (const part of parts) {
      Object.assign(properties, part.properties);
      if (part.required) required.push(...part.required);
    }
    const description = [schema.description, ...parts.map((part) => part.description)]
      .filter(Boolean)
      .join(" ");
    return deepen(
      {
        type: "object",
        properties,
        required,
        description,
      },
      components,
      seen,
    );
  }
  return deepen(schema, components, seen);
}

function deepen(
  schema: JsonSchema,
  components: Record<string, JsonSchema>,
  seen: Set<string>,
): JsonSchema {
  const properties = schema.properties
    ? Object.fromEntries(
        Object.entries(schema.properties).map(([name, property]) => [
          name,
          resolveSchema(property, components, seen),
        ]),
      )
    : undefined;
  const items = schema.items
    ? resolveSchema(schema.items, components, seen)
    : undefined;
  return { ...schema, properties, items };
}

export function schemaType(schema: JsonSchema | undefined): string {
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
    return schema.format ? `${types.join(" | ")} · ${schema.format}` : types.join(" | ");
  }
  if (schema.properties) return "object";
  return "";
}
