import { useEffect, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { consoleHairline, consoleSurface } from "@/shared/ui/console/control";
import { schemaType, type JsonSchema } from "./model";

type McpMethod = {
  name: string;
  description: string;
};

type McpTool = {
  name: string;
  summary: string;
  description: string;
  inputSchema: JsonSchema;
};

type McpDocument = {
  info?: { description?: string };
  endpoint?: { method?: string; path?: string };
  transport?: string;
  protocolVersions?: string[];
  sandboxHeader?: string;
  methods?: McpMethod[];
  tools?: McpTool[];
  sandboxTools?: McpTool[];
};

type DocsMode = "default" | "sandbox";

const CONNECT_ID = "connect";

function isMcpDocument(value: unknown): value is McpDocument {
  return value !== null && typeof value === "object" && "tools" in value;
}

function modeTab(selected: boolean) {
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

export function McpDocs() {
  const [doc, setDoc] = useState<McpDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<DocsMode>("default");
  const [activeId, setActiveId] = useState(CONNECT_ID);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/mcp.json");
        if (!response.ok) throw new Error("加载 MCP 文档失败");
        const body: unknown = await response.json();
        if (!isMcpDocument(body)) throw new Error("加载 MCP 文档失败");
        if (cancelled) return;
        setDoc(body);
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "加载 MCP 文档失败");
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

  const tools = mode === "sandbox" ? (doc.sandboxTools ?? []) : (doc.tools ?? []);
  const activeTool = tools.find((item) => item.name === activeId);
  const headerName = doc.sandboxHeader ?? "x-sandbox-id";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        {doc.info?.description ? (
          <p className="m-0 max-w-[640px] text-[15px] leading-6 text-console-muted">
            {doc.info.description}
          </p>
        ) : (
          <span />
        )}
        <div
          role="tablist"
          aria-label="MCP 形态"
          className="inline-flex w-fit gap-0.5 rounded-console-sm bg-black/[0.04] p-1 dark:bg-white/[0.07]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "default"}
            className={modeTab(mode === "default")}
            onClick={() => {
              setMode("default");
              setActiveId(CONNECT_ID);
            }}
          >
            默认
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "sandbox"}
            className={modeTab(mode === "sandbox")}
            onClick={() => {
              setMode("sandbox");
              setActiveId(CONNECT_ID);
            }}
          >
            {headerName}
          </button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[248px_minmax(0,1fr)] items-stretch gap-4 max-[960px]:grid-cols-1">
        <nav
          className={cn(consoleSurface, "flex min-h-0 flex-col gap-0.5 overflow-auto py-2")}
          aria-label="MCP 文档"
        >
          <NavButton
            selected={activeId === CONNECT_ID}
            label="接入"
            onClick={() => setActiveId(CONNECT_ID)}
          />
          {tools.map((item) => (
            <NavButton
              key={item.name}
              selected={item.name === activeId}
              label={item.summary}
              onClick={() => setActiveId(item.name)}
            />
          ))}
        </nav>

        <article
          className={cn(consoleSurface, "min-h-0 overflow-auto px-5 py-5")}
          aria-label={activeTool?.summary ?? "接入"}
        >
          {activeTool ? (
            <ToolDetail tool={activeTool} />
          ) : (
            <ConnectDetail doc={doc} mode={mode} />
          )}
        </article>
      </div>
    </div>
  );
}

function NavButton({
  selected,
  label,
  onClick,
}: {
  selected: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        "mx-1 flex min-h-11 w-[calc(100%-8px)] cursor-pointer items-center rounded-console-sm border-0 px-3 text-left text-[13px] leading-5",
        selected
          ? "bg-console-accent-muted text-console-accent"
          : "bg-transparent text-console-text hover:bg-black/[0.04] dark:hover:bg-white/[0.06]",
      )}
      aria-current={selected ? "page" : undefined}
      onClick={onClick}
    >
      <span className="min-w-0 truncate">{label}</span>
    </button>
  );
}

function ConnectDetail({
  doc,
  mode,
}: {
  doc: McpDocument;
  mode: DocsMode;
}) {
  const method = doc.endpoint?.method ?? "POST";
  const path = doc.endpoint?.path ?? "/api/mcp";
  const versions = doc.protocolVersions ?? [];
  const headerName = doc.sandboxHeader ?? "x-sandbox-id";

  return (
    <div className="flex max-w-[640px] flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h2 className="m-0 text-[22px] font-semibold leading-[1.15] tracking-[-0.02em] text-console-text">
          接入
        </h2>
        <p className="m-0 font-console-mono text-[13px] leading-5 break-all">
          <span className="text-console-accent">{method}</span>
          <span className="text-console-text"> {path}</span>
        </p>
        {doc.transport ? (
          <p className="m-0 text-[13px] leading-6 text-console-muted">{doc.transport}</p>
        ) : null}
        {mode === "sandbox" ? (
          <p className="m-0 font-console-mono text-[13px] leading-5 text-console-text">
            {headerName}
          </p>
        ) : null}
      </header>

      {versions.length > 0 ? (
        <section className="flex flex-col gap-1">
          <h3 className="m-0 text-[13px] font-medium text-console-muted">协议版本</h3>
          <p className="m-0 font-console-mono text-[13px] leading-6 text-console-text">
            {versions.join("、")}
          </p>
        </section>
      ) : null}

      {(doc.methods ?? []).length > 0 ? (
        <section className="flex flex-col gap-3">
          <h3 className="m-0 text-[13px] font-medium text-console-muted">方法</h3>
          {doc.methods?.map((item) => (
            <div
              key={item.name}
              className="overflow-hidden rounded-console-md bg-black/[0.03] px-3.5 py-2.5 dark:bg-white/[0.05]"
            >
              <p className="m-0 font-console-mono text-[13px] font-semibold text-console-text">
                {item.name}
              </p>
              {item.description ? (
                <p className="m-0 mt-1 text-[13px] leading-6 text-console-muted">
                  {item.description}
                </p>
              ) : null}
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}

function ToolDetail({ tool }: { tool: McpTool }) {
  const schema = tool.inputSchema ?? {};
  const properties = Object.entries(schema.properties ?? {});
  const required = new Set(schema.required ?? []);

  return (
    <div className="flex max-w-[640px] flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h2 className="m-0 text-[22px] font-semibold leading-[1.15] tracking-[-0.02em] text-console-text">
          {tool.summary}
        </h2>
        <p className="m-0 font-console-mono text-[13px] leading-5 break-all text-console-text">
          {tool.name}
        </p>
        {tool.description ? (
          <p className="m-0 text-[13px] leading-6 whitespace-pre-line text-console-muted">
            {tool.description}
          </p>
        ) : null}
      </header>

      {properties.length > 0 ? (
        <section className="flex flex-col">
          <h3 className="m-0 mb-1 text-[13px] font-medium text-console-muted">参数</h3>
          {properties.map(([name, property]) => (
            <SchemaField
              key={name}
              name={name}
              schema={property}
              required={required.has(name)}
            />
          ))}
        </section>
      ) : null}
    </div>
  );
}

function SchemaField({
  name,
  schema,
  required,
  depth = 0,
}: {
  name: string;
  schema: JsonSchema;
  required?: boolean;
  depth?: number;
}) {
  const nested = Object.entries(schema.properties ?? {});
  const items = schema.items;
  const itemFields = Object.entries(items?.properties ?? {});

  return (
    <div>
      <div className={cn("py-2", consoleHairline, depth === 1 && "pl-3", depth === 2 && "pl-6")}>
        <div className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 font-console-mono text-[13px] break-all text-console-text">
            {name}
            {required ? <span className="text-console-danger"> *</span> : null}
          </span>
          {schemaType(schema) ? (
            <span className="shrink-0 text-right font-console-mono text-[11px] text-console-muted">
              {schemaType(schema)}
            </span>
          ) : null}
        </div>
        {schema.description ? (
          <p className="m-0 mt-0.5 text-[13px] leading-5 text-console-muted">
            {schema.description}
          </p>
        ) : null}
      </div>
      {depth < 2
        ? nested.map(([childName, child]) => (
          <SchemaField
            key={childName}
            name={childName}
            schema={child}
            required={schema.required?.includes(childName)}
            depth={depth + 1}
          />
        ))
        : null}
      {depth < 2
        ? itemFields.map(([childName, child]) => (
          <SchemaField
            key={childName}
            name={childName}
            schema={child}
            required={items?.required?.includes(childName)}
            depth={depth + 1}
          />
        ))
        : null}
    </div>
  );
}
