import { useEffect, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { consoleHairline, consoleSurface } from "@/shared/ui/console/control";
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

const PARAMETER_IN: Record<string, string> = {
  path: "路径",
  query: "查询",
  header: "请求头",
  cookie: "Cookie",
};

export function ApiDocsPage() {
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
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      <header className="flex shrink-0 flex-col gap-2.5">
        <h1 className="m-0 text-[28px] font-semibold leading-8 tracking-[-0.03em] text-console-text">
          接口文档
        </h1>
        {doc.info?.description ? (
          <p className="m-0 max-w-[720px] text-[15px] leading-6 text-console-muted">
            {prose(doc.info.description)}
          </p>
        ) : null}
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[240px_minmax(0,1fr)] items-stretch gap-4 max-[960px]:grid-cols-1">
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
                    "w-12 shrink-0 font-console-mono text-[11px]",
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
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h2 className="m-0 text-[22px] font-semibold leading-[1.15] tracking-[-0.02em] text-console-text">
          {operation.summary}
        </h2>
        <p className="m-0 font-console-mono text-[13px] leading-5 break-all text-console-accent">
          <span className={methodTone(operation.method)}>{operation.method}</span>
          <span className="text-console-text"> {operation.href}</span>
        </p>
        {operation.description ? (
          <p className="m-0 max-w-[720px] text-[13px] leading-6 text-console-muted">
            {prose(operation.description)}
          </p>
        ) : null}
      </header>

      {parameters.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-[13px] font-medium text-console-muted">参数</h3>
          <div>
            {parameters.map((item) => {
              const schema = resolveSchema(item.schema, components);
              const where = PARAMETER_IN[item.in ?? ""] ?? item.in ?? "";
              return (
                <div
                  key={`${item.in}-${item.name}`}
                  className={cn(
                    "grid grid-cols-[minmax(140px,200px)_minmax(0,1fr)] items-start gap-3 py-2.5",
                    consoleHairline,
                  )}
                >
                  <div className="min-w-0">
                    <div className="font-console-mono text-[13px] break-all text-console-text">
                      {item.name}
                      {item.required ? (
                        <span className="text-console-danger"> *</span>
                      ) : null}
                    </div>
                    <div className="mt-0.5 font-console-mono text-[11px] text-console-muted">
                      {[where, schemaType(schema)].filter(Boolean).join(" · ")}
                    </div>
                  </div>
                  <p className="m-0 text-[13px] leading-5 text-console-muted">
                    {prose(item.description || schema.description || "")}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {requestEntries.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h3 className="m-0 text-[13px] font-medium text-console-muted">请求体</h3>
          {requestEntries.map(([mediaType, media]) => (
            <MediaBlock
              key={mediaType}
              mediaType={mediaType}
              media={media}
              components={components}
            />
          ))}
        </section>
      ) : null}

      {operation.responses.length > 0 ? (
        <section className="flex flex-col gap-4">
          <h3 className="m-0 text-[13px] font-medium text-console-muted">响应</h3>
          {operation.responses.map((response) => (
            <div key={response.status} className="flex flex-col gap-3">
              <div className="flex items-baseline gap-3">
                <span className="font-console-mono text-[13px] text-console-text">
                  {response.status}
                </span>
                <span className="text-[13px] leading-5 text-console-muted">
                  {prose(response.description)}
                </span>
              </div>
              {Object.entries(response.content ?? {}).map(([mediaType, media]) => (
                <MediaBlock
                  key={`${response.status}-${mediaType}`}
                  mediaType={mediaType}
                  media={media}
                  components={components}
                />
              ))}
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}

function MediaBlock({
  mediaType,
  media,
  components,
}: {
  mediaType: string;
  media: OpenApiMedia;
  components: Record<string, JsonSchema>;
}) {
  const schema = resolveSchema(media.schema, components);
  const example =
    media.example !== undefined ? JSON.stringify(media.example, null, 2) : "";

  return (
    <div className="flex flex-col gap-2">
      <div className="font-console-mono text-[11px] text-console-muted">{mediaType}</div>
      <SchemaFields schema={schema} components={components} />
      {example ? (
        <pre className="m-0 overflow-auto rounded-console-md bg-black/[0.04] px-3.5 py-3 font-console-mono text-xs leading-relaxed text-console-text dark:bg-white/[0.06]">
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
    <div className={cn(depth > 0 && "pl-3")}>
      {properties.map(([name, property]) => {
        const field = resolveSchema(property, components);
        const nested = Object.keys(field.properties ?? {}).length > 0;
        const itemFields = Object.keys(
          resolveSchema(field.items, components).properties ?? {},
        ).length;
        return (
          <div key={name} className={cn("py-2.5", consoleHairline)}>
            <div className="grid grid-cols-[minmax(140px,200px)_minmax(0,1fr)] items-start gap-3">
              <div className="min-w-0">
                <div className="font-console-mono text-[13px] break-all text-console-text">
                  {name}
                  {required.has(name) ? (
                    <span className="text-console-danger"> *</span>
                  ) : null}
                </div>
                <div className="mt-0.5 font-console-mono text-[11px] text-console-muted">
                  {schemaType(field)}
                </div>
              </div>
              <p className="m-0 text-[13px] leading-5 text-console-muted">
                {prose(field.description || "")}
              </p>
            </div>
            {nested && depth < 3 ? (
              <SchemaFields schema={field} components={components} depth={depth + 1} />
            ) : null}
            {itemFields > 0 && depth < 3 ? (
              <SchemaFields
                schema={resolveSchema(field.items, components)}
                components={components}
                depth={depth + 1}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
