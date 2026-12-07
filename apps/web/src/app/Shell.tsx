import { App as AntdApp } from "antd";
import { Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { trpc } from "@/api/trpc";
import { McpConnectModal } from "@/app/components/McpConnectModal";
import { useLogin } from "@/domains/auth/useLogin";
import {
  ConsoleLayout,
  ConsolePlaceholder,
  consoleMenuKeyFromPath,
  CONSOLE_HOME_KEY,
  type ConsoleMenuKey,
  type ConsoleProfileItem,
} from "@/layouts/console";
import { BillingConsolePage } from "@/pages/billing/BillingConsolePage";
import { LoginPage } from "@/pages/login/LoginPage";
import { OverviewPage } from "@/pages/overview/OverviewPage";
import { SandboxesConsolePage } from "@/pages/sandboxes/SandboxesConsolePage";
import { SystemSettingsPage } from "@/pages/settings/SystemSettingsPage";
import { TemplatesConsolePage } from "@/pages/templates/TemplatesConsolePage";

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

/** 应用壳：鉴权门控、控制台路由、全局浮层。 */
export function Shell() {
  const { session, error, pending, succeeded, ready, login, logout } =
    useLogin();
  const [menuKey, setMenuKey] = useState<ConsoleMenuKey>(() => {
    if (typeof window === "undefined") return CONSOLE_HOME_KEY;
    return consoleMenuKeyFromPath(window.location.pathname);
  });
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

  const navigateConsole = useCallback((key: ConsoleMenuKey) => {
    setMenuKey(key);
    if (window.location.pathname !== `/${key}`) {
      window.history.replaceState(null, "", `/${key}${window.location.search}`);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !session) return;
    const params = new URLSearchParams(window.location.search);
    const view = params.get("view");
    if (!view) return;
    setMenuKey("sandboxes");
    setOpenSandboxViewId(view);
    params.delete("view");
    const qs = params.toString();
    window.history.replaceState(null, "", `/sandboxes${qs ? `?${qs}` : ""}`);
  }, [session]);

  useEffect(() => {
    if (typeof window === "undefined" || !session) return;
    const key = consoleMenuKeyFromPath(window.location.pathname);
    if (key === "settings" && session.role !== "ADMIN") {
      navigateConsole(CONSOLE_HOME_KEY);
      return;
    }
    if (window.location.pathname !== `/${key}`) {
      window.history.replaceState(null, "", `/${key}${window.location.search}`);
    }
    setMenuKey(key);
  }, [navigateConsole, session]);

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

  let consoleContent: ReactNode;
  if (menuKey === "overview") {
    consoleContent = (
      <OverviewPage
        onNavigate={navigateConsole}
        onCreateSandbox={(templateId) => {
          setPendingSandboxCreate({ templateId });
          navigateConsole("sandboxes");
        }}
      />
    );
  } else if (menuKey === "sandboxes") {
    consoleContent = (
      <SandboxesConsolePage
        initialViewSandboxId={openSandboxViewId}
        initialCreate={pendingSandboxCreate}
        onConsumedInitialView={() => setOpenSandboxViewId(null)}
        onConsumedInitialCreate={() => setPendingSandboxCreate(null)}
        onNavigateTemplates={() => navigateConsole("templates")}
      />
    );
  } else if (menuKey === "templates") {
    consoleContent = <TemplatesConsolePage />;
  } else if (menuKey === "billing") {
    consoleContent = <BillingConsolePage />;
  } else if (menuKey === "settings") {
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
    consoleContent = <ConsolePlaceholder activeKey={menuKey} />;
  }

  return (
    <>
      <ConsoleLayout
        activeKey={menuKey}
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
        <PageSuspense>{consoleContent}</PageSuspense>
      </ConsoleLayout>
      <McpConnectModal open={mcpOpen} onClose={() => setMcpOpen(false)} />
    </>
  );
}
