import { ApiOutlined } from "@ant-design/icons";
import { App as AntdApp, FloatButton } from "antd";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { trpc } from "@/api/trpc";
import { McpConnectModal } from "@/app/components/McpConnectModal";
import { useLogin } from "@/domains/auth/useLogin";
import { getAppMode } from "@/domains/runtime/embed";
import {
  ConsoleLayout,
  ConsolePlaceholder,
  consoleMenuKeyFromPath,
  CONSOLE_HOME_KEY,
  type ConsoleMenuKey,
  type ConsoleProfileItem,
} from "@/layouts/console";
import { BillingConsolePage } from "@/pages/billing/BillingConsolePage";
import { EmbeddedBlockedPage } from "@/pages/login/EmbeddedBlockedPage";
import { LoginPage } from "@/pages/login/LoginPage";
import { OverviewPage } from "@/pages/overview/OverviewPage";
import { SandboxListPage } from "@/pages/sandboxes/SandboxListPage";
import { SandboxesConsolePage } from "@/pages/sandboxes/SandboxesConsolePage";
import { SystemSettingsPage } from "@/pages/settings/SystemSettingsPage";
import { TemplateListPage } from "@/pages/templates/TemplateListPage";
import { TemplatesConsolePage } from "@/pages/templates/TemplatesConsolePage";

type EmbeddedMenuKey = "sandboxes" | "templates";

const EMBEDDED_ROUTES: EmbeddedMenuKey[] = ["sandboxes", "templates"];

function embeddedMenuKeyFromPath(pathname: string): EmbeddedMenuKey {
  const key = pathname.replace(/^\//, "") as EmbeddedMenuKey;
  return EMBEDDED_ROUTES.includes(key) ? key : "sandboxes";
}

function PageSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div style={{ color: "var(--ant-color-text-secondary)", fontSize: 14 }}>
          加载中…
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

/**
 * 应用壳：鉴权门控、standalone / embedded 双模式路由、全局浮层。
 * 页面内容只从 pages/* 组装，不在此写业务表单逻辑。
 */
export function Shell() {
  const appMode = useMemo(() => getAppMode(), []);
  const embedded = appMode === "embedded";
  const { session, error, pending, succeeded, ready, login, logout } =
    useLogin();
  const [menuKey, setMenuKey] = useState<ConsoleMenuKey | EmbeddedMenuKey>(
    () => {
      if (typeof window === "undefined") {
        return embedded ? "sandboxes" : CONSOLE_HOME_KEY;
      }
      return embedded
        ? embeddedMenuKeyFromPath(window.location.pathname)
        : consoleMenuKeyFromPath(window.location.pathname);
    },
  );
  const [mcpOpen, setMcpOpen] = useState(false);
  const [mcpEnabled, setMcpEnabled] = useState(false);
  const [openSandboxViewId, setOpenSandboxViewId] = useState<string | null>(
    null,
  );
  const [pendingSandboxCreate, setPendingSandboxCreate] = useState<{
    templateId: string | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    trpc.auth.config
      .query(undefined, { context: { silent: true } })
      .then((config) => {
        if (!cancelled) setMcpEnabled(config.mcpEnabled);
      })
      .catch(() => {
        // 读取失败按关闭处理。
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.appMode = appMode;
  }, [appMode]);

  const navigateConsole = useCallback((key: ConsoleMenuKey) => {
    setMenuKey(key);
    if (window.location.pathname !== `/${key}`) {
      window.history.replaceState(null, "", `/${key}${window.location.search}`);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !session || embedded) return;
    const params = new URLSearchParams(window.location.search);
    const view = params.get("view");
    if (!view) return;
    setMenuKey("sandboxes");
    setOpenSandboxViewId(view);
    params.delete("view");
    const qs = params.toString();
    window.history.replaceState(null, "", `/sandboxes${qs ? `?${qs}` : ""}`);
  }, [embedded, session]);

  useEffect(() => {
    if (embedded || typeof window === "undefined" || !session) return;
    const key = consoleMenuKeyFromPath(window.location.pathname);
    if (key === "settings" && session.role !== "ADMIN") {
      navigateConsole(CONSOLE_HOME_KEY);
      return;
    }
    if (window.location.pathname !== `/${key}`) {
      window.history.replaceState(null, "", `/${key}${window.location.search}`);
    }
    setMenuKey(key);
  }, [embedded, navigateConsole, session]);

  const profileItems = useMemo((): ConsoleProfileItem[] => {
    const items: ConsoleProfileItem[] = [
      ...(mcpEnabled
        ? [
            {
              key: "mcp",
              label: "接入 MCP",
              onClick: () => setMcpOpen(true),
            },
          ]
        : []),
      {
        key: "billing",
        label: "用量账单",
        onClick: () => navigateConsole("billing"),
      },
    ];
    return items;
  }, [mcpEnabled, navigateConsole]);

  if (!ready) {
    return null;
  }

  if (!session) {
    if (embedded) {
      return (
        <EmbeddedBlockedPage message={error || "请从 Harness Admin 打开"} />
      );
    }
    return (
      <AntdApp>
        <LoginPage
          error={error}
          pending={pending}
          succeeded={succeeded}
          onLogin={login}
        />
      </AntdApp>
    );
  }

  const goTemplates = () => {
    setMenuKey("templates");
    window.history.replaceState(
      null,
      "",
      `/templates${window.location.search}`,
    );
  };

  const shellModals = (
    <McpConnectModal open={mcpOpen} onClose={() => setMcpOpen(false)} />
  );

  if (embedded) {
    const embeddedKey = embeddedMenuKeyFromPath(`/${menuKey}`);
    let content: ReactNode = null;
    if (embeddedKey === "sandboxes") {
      content = (
        <SandboxListPage
          initialViewSandboxId={openSandboxViewId}
          onConsumedInitialView={() => setOpenSandboxViewId(null)}
          onNavigateTemplates={goTemplates}
        />
      );
    } else if (embeddedKey === "templates") {
      content = <TemplateListPage />;
    } else {
      content = (
        <SandboxListPage
          initialViewSandboxId={openSandboxViewId}
          onConsumedInitialView={() => setOpenSandboxViewId(null)}
          onNavigateTemplates={goTemplates}
        />
      );
    }

    return (
      <>
        <div className="box-border h-full min-h-full overflow-auto p-6">
          <PageSuspense>{content}</PageSuspense>
        </div>
        {mcpEnabled ? (
          <FloatButton
            icon={<ApiOutlined />}
            tooltip="接入 MCP"
            onClick={() => setMcpOpen(true)}
            style={{ insetInlineStart: 24, insetInlineEnd: "auto" }}
          />
        ) : null}
        {shellModals}
      </>
    );
  }

  const activeKey = menuKey as ConsoleMenuKey;
  let consoleContent: ReactNode;
  if (activeKey === "overview") {
    consoleContent = (
      <OverviewPage
        onNavigate={navigateConsole}
        onCreateSandbox={(templateId) => {
          setPendingSandboxCreate({ templateId });
          navigateConsole("sandboxes");
        }}
      />
    );
  } else if (activeKey === "sandboxes") {
    consoleContent = (
      <SandboxesConsolePage
        initialViewSandboxId={openSandboxViewId}
        initialCreate={pendingSandboxCreate}
        onConsumedInitialView={() => setOpenSandboxViewId(null)}
        onConsumedInitialCreate={() => setPendingSandboxCreate(null)}
        onNavigateTemplates={() => navigateConsole("templates")}
      />
    );
  } else if (activeKey === "templates") {
    consoleContent = <TemplatesConsolePage />;
  } else if (activeKey === "billing") {
    consoleContent = <BillingConsolePage />;
  } else if (activeKey === "settings") {
    consoleContent =
      session.role === "ADMIN" ? (
        <SystemSettingsPage />
      ) : (
        <OverviewPage
          onNavigate={navigateConsole}
          onCreateSandbox={(templateId) => {
            setPendingSandboxCreate({ templateId });
            navigateConsole("sandboxes");
          }}
        />
      );
  } else {
    consoleContent = <ConsolePlaceholder activeKey={activeKey} />;
  }

  return (
    <>
      <ConsoleLayout
        activeKey={activeKey}
        username={session.username}
        displayName={session.displayName || session.username}
        profileItems={profileItems}
        onOpenSystemSettings={
          session.role === "ADMIN"
            ? () => navigateConsole("settings")
            : undefined
        }
        onNavigate={navigateConsole}
        onLogout={() => void logout()}
      >
        {consoleContent}
      </ConsoleLayout>
      {shellModals}
    </>
  );
}
