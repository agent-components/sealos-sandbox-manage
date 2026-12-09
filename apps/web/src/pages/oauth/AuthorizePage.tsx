import { App as AntdApp, Button, Spin } from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";
import { readToken } from "@/domains/auth/session";
import { useLogin } from "@/domains/auth/useLogin";
import { LoginPage } from "@/pages/login/LoginPage";
import { consoleSurface } from "@/shared/ui/console/control";

type ScopeGroup = {
  title: string;
  scopes: Array<{ scope: string; label: string }>;
};

type AuthorizationInfo = {
  clientId: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  scopes: string[];
};

function readErrorMessage(payload: unknown): string {
  if (payload && typeof payload === "object" && "error_description" in payload) {
    const value = (payload as { error_description?: unknown }).error_description;
    if (typeof value === "string" && value.trim()) return value;
  }
  return "授权请求无效";
}

/** OAuth 授权页：/oauth/authorize。与控制台共用登录态。 */
export function AuthorizePage() {
  const { session, error, pending, succeeded, ready, login } = useLogin();
  const { message } = AntdApp.useApp();
  const search = useMemo(
    () => new URLSearchParams(window.location.search),
    [],
  );

  const [info, setInfo] = useState<AuthorizationInfo | null>(null);
  const [groups, setGroups] = useState<ScopeGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<"approve" | "deny" | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setErrorText(null);
      try {
        const [infoResponse, scopesResponse] = await Promise.all([
          fetch(`/api/oauth/authorize-info?${search.toString()}`),
          fetch("/api/oauth/scopes"),
        ]);
        const infoBody = (await infoResponse.json().catch(() => null)) as
          | AuthorizationInfo
          | { error_description?: string }
          | null;
        if (!infoResponse.ok) {
          if (!cancelled) setErrorText(readErrorMessage(infoBody));
          return;
        }
        const scopesBody = (await scopesResponse.json().catch(() => null)) as
          | { groups?: ScopeGroup[] }
          | null;
        if (cancelled) return;
        setInfo(infoBody as AuthorizationInfo);
        setGroups(scopesBody?.groups ?? []);
      } catch {
        if (!cancelled) setErrorText("无法连接服务器，请稍后重试");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [search]);

  const submit = useCallback(
    async (decision: "approve" | "deny") => {
      if (!info) return;
      const token = readToken();
      if (!token) {
        setErrorText("登录状态已失效，请刷新页面重新登录");
        return;
      }
      setSubmitting(decision);
      try {
        const response = await fetch("/api/oauth/consent", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            clientId: info.clientId,
            redirectUri: search.get("redirect_uri") ?? "",
            scope: info.scopes,
            state: search.get("state") ?? "",
            codeChallenge: search.get("code_challenge") ?? "",
            codeChallengeMethod:
              search.get("code_challenge_method") ?? "S256",
            decision,
          }),
        });
        const body = (await response.json().catch(() => null)) as {
          redirectUrl?: string;
          error_description?: string;
        } | null;
        if (!response.ok || !body?.redirectUrl) {
          const text = body?.error_description || "授权失败，请稍后重试";
          setErrorText(text);
          message.error(text);
          return;
        }
        window.location.replace(body.redirectUrl);
      } catch {
        setErrorText("网络异常，请重试");
      } finally {
        setSubmitting(null);
      }
    },
    [info, message, search],
  );

  if (!ready) return null;

  if (!session) {
    return (
      <LoginPage
        error={error}
        pending={pending}
        succeeded={succeeded}
        onLogin={login}
      />
    );
  }

  const requested = new Set(info?.scopes ?? []);
  const visibleGroups = groups
    .map((group) => ({
      title: group.title,
      scopes: group.scopes.filter((item) => requested.has(item.scope)),
    }))
    .filter((group) => group.scopes.length > 0);

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-console-bg px-6 py-12 text-console-text">
      <main className="w-full max-w-[440px]">
        <section className={`${consoleSurface} px-8 pt-9 pb-8`}>
          {loading ? (
            <div className="flex justify-center py-16">
              <Spin />
            </div>
          ) : errorText ? (
            <div className="py-8 text-center">
              <h1 className="m-0 text-[20px] leading-7 font-semibold">
                无法完成授权
              </h1>
              <p className="mt-3 mb-0 text-[14px] leading-5 text-console-muted">
                {errorText}
              </p>
              <Button
                className="mt-6"
                onClick={() => window.close()}
              >
                关闭页面
              </Button>
            </div>
          ) : info ? (
            <>
              <header className="mb-6 flex items-start gap-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-[14px] bg-black/[0.05] text-[18px] font-semibold text-console-text dark:bg-white/[0.08]">
                  {info.logoUrl ? (
                    <img
                      src={info.logoUrl}
                      alt={info.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    info.name.slice(0, 1).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <h1 className="m-0 text-[18px] leading-6 font-semibold">
                    {info.name} 请求访问你的沙箱
                  </h1>
                  <p className="mt-1 mb-0 text-[13px] leading-5 text-console-muted">
                    {info.description || "授权后该应用将以你的身份调用沙箱接口"}
                  </p>
                </div>
              </header>

              <div className="mb-5 rounded-console-sm bg-black/[0.04] px-4 py-3 text-[13px] leading-5 text-console-muted dark:bg-white/[0.06]">
                当前账号：
                <span className="font-medium text-console-text">
                  {session.displayName || session.username}
                </span>
              </div>

              <div className="mb-2 text-[13px] font-medium text-console-text">
                将获得以下权限
              </div>
              <div className="mb-6 flex flex-col gap-3 rounded-console-sm border border-black/[0.06] px-4 py-4 dark:border-white/[0.08]">
                {visibleGroups.length === 0 ? (
                  <div className="text-[13px] text-console-muted">
                    未申请额外权限
                  </div>
                ) : (
                  visibleGroups.map((group) => (
                    <div key={group.title}>
                      <div className="mb-1 text-[12px] text-console-muted">
                        {group.title}
                      </div>
                      <ul className="m-0 flex list-none flex-col gap-1 p-0">
                        {group.scopes.map((item) => (
                          <li
                            key={item.scope}
                            className="flex items-center gap-2 text-[13px] leading-5"
                          >
                            <span
                              aria-hidden
                              className="inline-block h-1.5 w-1.5 rounded-full bg-console-text opacity-40"
                            />
                            {item.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </div>

              <div className="flex gap-3">
                <Button
                  block
                  size="large"
                  disabled={submitting !== null}
                  loading={submitting === "deny"}
                  onClick={() => void submit("deny")}
                >
                  拒绝
                </Button>
                <Button
                  block
                  size="large"
                  type="primary"
                  disabled={submitting !== null}
                  loading={submitting === "approve"}
                  onClick={() => void submit("approve")}
                >
                  允许
                </Button>
              </div>

              <p className="mt-5 mb-0 text-center text-[12px] leading-4 text-console-muted">
                授权后可随时在控制台撤销
              </p>
            </>
          ) : null}
        </section>
      </main>
    </div>
  );
}
