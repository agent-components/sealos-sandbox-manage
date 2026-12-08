import { useEffect, useState } from "react";
import { cn } from "@/shared/lib/cn";
import {
  consoleHairline,
  consoleLinkButton,
  consoleSurface,
} from "@/shared/ui/console/control";
import { McpDocs } from "./McpDocs";
import {
  isOpenApiDocument,
  listOperations,
  resolveSchema,
  schemaComponents,
  schemaType,
  type ApiOperation,
  type JsonSchema,
  type OpenApiDocument,
  type OpenApiMedia,
} from "./model";

function prose(text: string) {
  return text.replace(/`([^`]+)`/g, "$1");
}

function GitHubIcon() {
  return (
    <svg
      className="size-[18px] shrink-0"
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

const PARAMETER_IN: Record<string, string> = {
  path: "路径",
  query: "查询",
  header: "请求头",
  cookie: "Cookie",
};

type DocsLane = "openapi" | "mcp";

function laneTab(selected: boolean) {
  return cn(
    "min-h-9 cursor-pointer rounded-console-sm border-0 px-3.5 text-[13px] leading-5",
    "transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
    "active:scale-[0.98]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
    selected
      ? "bg-console-panel font-semibold text-console-text"
      : "bg-transparent font-medium text-console-muted hover:text-console-text",
  );
}

export function ApiDocsPage() {
  const [lane, setLane] = useState<DocsLane>("openapi");

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <header className="flex shrink-0 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="m-0 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-console-text">
            接口文档
          </h1>
          <a
            href="/api/llm.txt"
            target="_blank"
            rel="noreferrer"
            className={consoleLinkButton}
          >
            全文文档
          </a>
          <a
            href="https://github.com/agent-components/sealos-sandbox-manage"
            target="_blank"
            rel="noreferrer"
            className={cn(consoleLinkButton, "gap-1.5 px-2.5")}
          >
            <GitHubIcon />
            GitHub
          </a>
        </div>
        <div
          role="tablist"
          aria-label="接口分档"
          className="inline-flex w-fit gap-0.5 rounded-console-sm bg-black/[0.04] p-1 dark:bg-white/[0.07]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={lane === "openapi"}
            className={laneTab(lane === "openapi")}
            onClick={() => setLane("openapi")}
          >
            OpenAPI
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={lane === "mcp"}
            className={laneTab(lane === "mcp")}
            onClick={() => setLane("mcp")}
          >
            MCP
          </button>
        </div>
      </header>
      {lane === "openapi" ? <OpenApiDocs /> : <McpDocs />}
    </div>
  );
}

function OpenApiDocs() {
  const [doc, setDoc] = useState<OpenApiDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeId, setActiveId] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/openapi.json");
        if (!response.ok) throw new Error("加载接口文档失败");
        const body: unknown = await response.json();
        if (!isOpenApiDocument(body)) throw new Error("加载接口文档失败");
        if (cancelled) return;
        setDoc(body);
        setActiveId(listOperations(body)[0]?.id ?? "");
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "加载接口文档失败");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading && !doc) {
    return (
      <div className="flex min-h-[280px] items-center justify-center text-[15px] text-console-muted">
        加载中…
      </div>
    );
  }

  if (error && !doc) {
    return (
      <div className="flex min-h-[280px] items-center justify-center text-[15px] text-console-danger">
        {error}
      </div>
    );
  }

  if (!doc) return null;

  const operations = listOperations(doc);
  const active = operations.find((item) => item.id === activeId) ?? operations[0];
  const components = schemaComponents(doc);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {doc.info?.description ? (
        <p className="m-0 max-w-[640px] shrink-0 text-[15px] leading-6 text-console-muted">
          {prose(doc.info.description)}
        </p>
      ) : null}

      <div className="grid min-h-0 flex-1 grid-cols-[248px_minmax(0,1fr)] items-stretch gap-4 max-[960px]:grid-cols-1">
        <nav
          className={cn(consoleSurface, "flex min-h-0 flex-col gap-0.5 overflow-auto py-2")}
          aria-label="接口列表"
        >
          {operations.map((item) => {
            const selected = item.id === active?.id;
            return (
              <button
                key={item.id}
                type="button"
                className={cn(
                  "mx-1 flex min-h-11 w-[calc(100%-8px)] cursor-pointer items-center gap-2 rounded-console-sm border-0 px-3 text-left",
                  selected
                    ? "bg-console-accent-muted text-console-accent"
                    : "bg-transparent text-console-text hover:bg-black/[0.04] dark:hover:bg-white/[0.06]",
                )}
                aria-current={selected ? "page" : undefined}
                onClick={() => setActiveId(item.id)}
              >
                <span
                  className={cn(
                    "w-14 shrink-0 font-console-mono text-[11px]",
                    selected ? "text-console-accent" : methodTone(item.method),
                  )}
                >
                  {item.method}
                </span>
                <span className="min-w-0 truncate text-[13px] leading-5">
                  {item.summary}
                </span>
              </button>
            );
          })}
        </nav>

        {active ? (
          <article
            className={cn(consoleSurface, "min-h-0 overflow-auto px-5 py-5")}
            aria-label={active.summary}
          >
            <OperationDetail operation={active} components={components} />
          </article>
        ) : null}
      </div>
    </div>
  );
}

function methodTone(method: string) {
  if (method === "GET") return "text-console-accent";
  if (method === "DELETE") return "text-console-danger";
  return "text-console-muted";
}

function OperationDetail({
  operation,
  components,
}: {
  operation: ApiOperation;
  components: Record<string, JsonSchema>;
}) {
  const parameters = operation.parameters.filter((item) => item.name);
  const requestEntries = Object.entries(operation.requestBody?.content ?? {});

  return (
    <div className="flex max-w-[640px] flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h2 className="m-0 text-[22px] font-semibold leading-[1.15] tracking-[-0.02em] text-console-text">
          {operation.summary}
        </h2>
        <p className="m-0 font-console-mono text-[13px] leading-5 break-all">
          <span className={methodTone(operation.method)}>{operation.method}</span>
          <span className="text-console-text"> {operation.href}</span>
        </p>
        {operation.description ? (
          <p className="m-0 text-[13px] leading-6 text-console-muted">
            {prose(operation.description)}
          </p>
        ) : null}
      </header>

      {parameters.length > 0 ? (
        <section className="flex flex-col">
          <h3 className="m-0 mb-1 text-[13px] font-medium text-console-muted">参数</h3>
          {parameters.map((item) => {
            const schema = resolveSchema(item.schema, components);
            const where = PARAMETER_IN[item.in ?? ""] ?? item.in ?? "";
            return (
              <FieldLine
                key={`${item.in}-${item.name}`}
                name={item.name ?? ""}
                type={[where, schemaType(schema)].filter(Boolean).join(" · ")}
                description={prose(item.description || schema.description || "")}
                required={item.required}
              />
            );
          })}
        </section>
      ) : null}

      {requestEntries.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-[13px] font-medium text-console-muted">请求体</h3>
          {requestEntries.map(([mediaType, media]) => (
            <div
              key={mediaType}
              className="overflow-hidden rounded-console-md bg-black/[0.03] px-3.5 py-2.5 dark:bg-white/[0.05]"
            >
              <div className="mb-1 font-console-mono text-[11px] text-console-muted">
                {mediaType}
              </div>
              <MediaBlock media={media} components={components} />
            </div>
          ))}
        </section>
      ) : null}

      {operation.responses.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h3 className="m-0 text-[13px] font-medium text-console-muted">响应</h3>
          {operation.responses.map((response) => {
            const bodies = Object.entries(response.content ?? {});
            return (
              <div
                key={response.status}
                className="overflow-hidden rounded-console-md bg-black/[0.03] dark:bg-white/[0.05]"
              >
                <div className="flex flex-col gap-1 px-3.5 py-2.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span
                      className={cn(
                        "font-console-mono text-[15px] font-semibold",
                        response.status.startsWith("2")
                          ? "text-console-accent"
                          : "text-console-danger",
                      )}
                    >
                      {response.status}
                    </span>
                    {bodies.length > 0 ? (
                      <span className="font-console-mono text-[11px] text-console-muted">
                        {bodies.map(([mediaType]) => mediaType).join("、")}
                      </span>
                    ) : null}
                  </div>
                  {response.description ? (
                    <p className="m-0 text-[13px] leading-5 text-console-text">
                      {prose(response.description)}
                    </p>
                  ) : null}
                </div>
                {bodies.length > 0 ? (
                  <div className="flex flex-col gap-2 px-3.5 pb-3">
                    {bodies.map(([mediaType, media]) => (
                      <MediaBlock
                        key={`${response.status}-${mediaType}`}
                        media={media}
                        components={components}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ) : null}
    </div>
  );
}

function FieldLine({
  name,
  type,
  description,
  required,
  depth = 0,
}: {
  name: string;
  type: string;
  description: string;
  required?: boolean;
  depth?: number;
}) {
  return (
    <div className={cn("py-2", consoleHairline, depth === 1 && "pl-3", depth === 2 && "pl-6")}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 font-console-mono text-[13px] break-all text-console-text">
          {name}
          {required ? <span className="text-console-danger"> *</span> : null}
        </span>
        {type ? (
          <span className="shrink-0 text-right font-console-mono text-[11px] text-console-muted">
            {type}
          </span>
        ) : null}
      </div>
      {description ? (
        <p className="m-0 mt-0.5 text-[13px] leading-5 text-console-muted">{description}</p>
      ) : null}
    </div>
  );
}

function MediaBlock({
  media,
  components,
}: {
  media: OpenApiMedia;
  components: Record<string, JsonSchema>;
}) {
  const schema = resolveSchema(media.schema, components);
  const example =
    media.example !== undefined ? JSON.stringify(media.example, null, 2) : "";

  return (
    <div className="flex flex-col gap-2">
      <SchemaFields schema={schema} components={components} />
      {example ? (
        <pre className="m-0 overflow-auto rounded-console-sm bg-console-panel px-3.5 py-3 font-console-mono text-xs leading-relaxed text-console-text">
          {example}
        </pre>
      ) : null}
    </div>
  );
}

function SchemaFields({
  schema,
  components,
  depth = 0,
}: {
  schema: JsonSchema;
  components: Record<string, JsonSchema>;
  depth?: number;
}) {
  const resolved = resolveSchema(schema, components);
  const properties = Object.entries(resolved.properties ?? {});
  if (properties.length === 0) {
    const type = schemaType(resolved);
    if (!type && !resolved.description) return null;
    return (
      <p className="m-0 font-console-mono text-[13px] text-console-muted">
        {prose([type, resolved.description].filter(Boolean).join(" · "))}
      </p>
    );
  }

  const required = new Set(resolved.required ?? []);

  return (
    <div>
      {properties.map(([name, property]) => {
        const field = resolveSchema(property, components);
        const nested = Object.keys(field.properties ?? {}).length > 0;
        const items = resolveSchema(field.items, components);
        const itemFields = Object.keys(items.properties ?? {}).length > 0;
        return (
          <div key={name}>
            <FieldLine
              name={name}
              type={schemaType(field)}
              description={prose(field.description || "")}
              required={required.has(name)}
              depth={depth}
            />
            {nested && depth < 2 ? (
              <SchemaFields schema={field} components={components} depth={depth + 1} />
            ) : null}
            {itemFields && depth < 2 ? (
              <SchemaFields schema={items} components={components} depth={depth + 1} />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
