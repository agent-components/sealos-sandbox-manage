import { ApiOutlined } from '@ant-design/icons';
import { App as AntdApp, FloatButton } from 'antd';
import { Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { trpc } from '@/api/trpc';
import { AntdProvider } from '@/components/AntdProvider';
import {
  ConsoleLayout,
  ConsolePlaceholder,
  consoleMenuKeyFromPath,
  CONSOLE_HOME_KEY,
  type ConsoleMenuKey,
  type ConsoleProfileItem,
} from '@/layouts/console';
import { getAppMode } from '@/modules/runtime/embed';
import { useLogin } from '@/modules/auth/useLogin';
import { BillingModal } from './components/BillingModal';
import { ClusterSettingsModal } from './components/ClusterSettingsModal';
import { McpConnectModal } from './components/McpConnectModal';
import { SystemSettingsModal } from './components/SystemSettingsModal';
import { EmbeddedBlockedPage } from '@/pages/login/EmbeddedBlockedPage';
import { LoginPage } from '@/pages/login/LoginPage';
import { CallLogListPage } from '@/pages/call-logs/CallLogListPage';
import { OverviewPage } from '@/pages/overview/OverviewPage';
import { SandboxListPage } from '@/pages/sandboxes/SandboxListPage';
import { SandboxesConsolePage } from '@/pages/sandboxes/SandboxesConsolePage';
import { TemplateListPage } from '@/pages/templates/TemplateListPage';
import { TemplatesConsolePage } from '@/pages/templates/TemplatesConsolePage';

type EmbeddedMenuKey = 'sandboxes' | 'templates' | 'call-logs';

const EMBEDDED_ROUTES: EmbeddedMenuKey[] = ['sandboxes', 'templates', 'call-logs'];

function embeddedMenuKeyFromPath(pathname: string): EmbeddedMenuKey {
  const key = pathname.replace(/^\//, '') as EmbeddedMenuKey;
  return EMBEDDED_ROUTES.includes(key) ? key : 'sandboxes';
}

function PageSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div style={{ color: 'var(--ant-color-text-secondary)', fontSize: 14 }}>
          加载中…
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

function Shell() {
  const appMode = useMemo(() => getAppMode(), []);
  const embedded = appMode === 'embedded';
  const { session, error, pending, succeeded, ready, login, logout } = useLogin();
  const [menuKey, setMenuKey] = useState<ConsoleMenuKey | EmbeddedMenuKey>(() => {
    if (typeof window === 'undefined') {
      return embedded ? 'sandboxes' : CONSOLE_HOME_KEY;
    }
    return embedded
      ? embeddedMenuKeyFromPath(window.location.pathname)
      : consoleMenuKeyFromPath(window.location.pathname);
  });
  const [clusterOpen, setClusterOpen] = useState(false);
  const [systemOpen, setSystemOpen] = useState(false);
  const [billingOpen, setBillingOpen] = useState(false);
  const [mcpOpen, setMcpOpen] = useState(false);
  const [mcpEnabled, setMcpEnabled] = useState(false);
  const [openSandboxViewId, setOpenSandboxViewId] = useState<string | null>(null);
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
      window.history.replaceState(null, '', `/${key}${window.location.search}`);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !session || embedded) return;
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    if (!view) return;
    setMenuKey('sandboxes');
    setOpenSandboxViewId(view);
    params.delete('view');
    const qs = params.toString();
    window.history.replaceState(null, '', `/sandboxes${qs ? `?${qs}` : ''}`);
  }, [embedded, session]);

  useEffect(() => {
    if (embedded || typeof window === 'undefined') return;
    const key = consoleMenuKeyFromPath(window.location.pathname);
    if (window.location.pathname !== `/${key}`) {
      window.history.replaceState(null, '', `/${key}${window.location.search}`);
    }
    setMenuKey(key);
  }, [embedded, session]);

  const profileItems = useMemo((): ConsoleProfileItem[] => {
    const items: ConsoleProfileItem[] = [
      ...(mcpEnabled
        ? [
          {
            key: 'mcp',
            label: '接入 MCP',
            onClick: () => setMcpOpen(true),
          },
        ]
        : []),
      {
        key: 'billing',
        label: '用量账单',
        onClick: () => setBillingOpen(true),
      },
    ];
    if (session?.role === 'ADMIN') {
      items.unshift(
        {
          key: 'system-settings',
          label: '系统设置',
          onClick: () => setSystemOpen(true),
        },
        {
          key: 'cluster-settings',
          label: '集群设置',
          onClick: () => setClusterOpen(true),
        },
      );
    }
    return items;
  }, [mcpEnabled, session?.role]);

  if (!ready) {
    return null;
  }

  if (!session) {
    if (embedded) {
      return <EmbeddedBlockedPage message={error || '请从 Harness Admin 打开'} />;
    }
    return (
      <AntdApp>
        <LoginPage error={error} pending={pending} succeeded={succeeded} onLogin={login} />
      </AntdApp>
    );
  }

  const goTemplates = () => {
    setMenuKey('templates');
    window.history.replaceState(null, '', `/templates${window.location.search}`);
  };

  const shellModals = (
    <>
      <McpConnectModal open={mcpOpen} onClose={() => setMcpOpen(false)} />
      <BillingModal open={billingOpen} onClose={() => setBillingOpen(false)} />
      {session.role === 'ADMIN' ? (
        <>
          <ClusterSettingsModal open={clusterOpen} onClose={() => setClusterOpen(false)} />
          <SystemSettingsModal open={systemOpen} onClose={() => setSystemOpen(false)} />
        </>
      ) : null}
    </>
  );

  if (embedded) {
    const embeddedKey = embeddedMenuKeyFromPath(`/${menuKey}`);
    let content: ReactNode = null;
    if (embeddedKey === 'sandboxes') {
      content = (
        <SandboxListPage
          initialViewSandboxId={openSandboxViewId}
          onConsumedInitialView={() => setOpenSandboxViewId(null)}
          onNavigateTemplates={goTemplates}
        />
      );
    } else if (embeddedKey === 'templates') {
      content = <TemplateListPage />;
    } else {
      content = <CallLogListPage />;
    }

    return (
      <>
        <div className="app-embed">
          <PageSuspense>{content}</PageSuspense>
        </div>
        {mcpEnabled ? (
          <FloatButton
            icon={<ApiOutlined />}
            tooltip="接入 MCP"
            onClick={() => setMcpOpen(true)}
            style={{ insetInlineStart: 24, insetInlineEnd: 'auto' }}
          />
        ) : null}
        {shellModals}
      </>
    );
  }

  const activeKey = menuKey as ConsoleMenuKey;
  let consoleContent: ReactNode;
  if (activeKey === 'overview') {
    consoleContent = (
      <OverviewPage
        onNavigate={navigateConsole}
        onCreateSandbox={(templateId) => {
          setPendingSandboxCreate({ templateId });
          navigateConsole('sandboxes');
        }}
      />
    );
  } else if (activeKey === 'sandboxes') {
    consoleContent = (
      <SandboxesConsolePage
        initialViewSandboxId={openSandboxViewId}
        initialCreate={pendingSandboxCreate}
        onConsumedInitialView={() => setOpenSandboxViewId(null)}
        onConsumedInitialCreate={() => setPendingSandboxCreate(null)}
        onNavigateTemplates={() => navigateConsole('templates')}
      />
    );
  } else if (activeKey === 'templates') {
    consoleContent = <TemplatesConsolePage />;
  } else if (activeKey === 'call-logs') {
    consoleContent = <CallLogListPage />;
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
        onNavigate={navigateConsole}
        onLogout={() => void logout()}
      >
        {consoleContent}
      </ConsoleLayout>
      {shellModals}
    </>
  );
}

export function App() {
  return (
    <AntdProvider>
      <AntdApp>
        <Shell />
      </AntdApp>
    </AntdProvider>
  );
}
