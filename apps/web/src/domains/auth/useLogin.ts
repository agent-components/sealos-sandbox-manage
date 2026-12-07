import { TRPCClientError } from "@trpc/client";
import { useEffect, useRef, useState } from "react";
import { setUnauthorizedHandler } from "@/api/errorLink";
import { trpc } from "@/api/trpc";
import {
  clearSessionStartedAt,
  ensureSessionStartedAt,
  markSessionStarted,
} from "./session-started";
import { clearToken, readToken, writeToken, type Session } from "./session";

const SUCCESS_HOLD_MS = 720;

function isUnauthorized(error: unknown) {
  return (
    error instanceof TRPCClientError && error.data?.code === "UNAUTHORIZED"
  );
}

function loginErrorMessage(error: unknown) {
  if (!(error instanceof TRPCClientError)) return "登录失败";
  const message = error.message.trim();
  if (!message.startsWith("[")) return message || "登录失败";

  try {
    const issues = JSON.parse(message) as { message?: string }[];
    return issues.find((issue) => issue.message)?.message || "登录失败";
  } catch {
    return message || "登录失败";
  }
}

export function useLogin() {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [ready, setReady] = useState(false);
  const loginAttempt = useRef(0);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearToken();
      clearSessionStartedAt();
      setSession(null);
      setError("");
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const token = readToken();
      if (!token) {
        if (!cancelled) setReady(true);
        return;
      }

      try {
        const user = await trpc.auth.me.query(undefined, {
          context: { silent: true },
        });
        if (!cancelled) {
          ensureSessionStartedAt();
          setSession(user);
        }
      } catch (caught) {
        if (isUnauthorized(caught)) {
          clearToken();
          clearSessionStartedAt();
          if (!cancelled) setSession(null);
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  async function login(input: { username: string; password: string }) {
    const attempt = ++loginAttempt.current;
    setError("");
    setSucceeded(false);
    setPending(true);

    try {
      const result = await trpc.auth.login.mutate(input, {
        context: { silent: true },
      });
      if (loginAttempt.current !== attempt) return;
      writeToken(result.token);
      markSessionStarted();
      setPending(false);
      setSucceeded(true);
      await new Promise((resolve) =>
        window.setTimeout(resolve, SUCCESS_HOLD_MS)
      );
      if (loginAttempt.current !== attempt) return;
      setSession(result.user);
    } catch (caught) {
      if (loginAttempt.current !== attempt) return;
      setSucceeded(false);
      setError(loginErrorMessage(caught));
      setPending(false);
    }
  }

  async function logout() {
    try {
      await trpc.auth.logout.mutate(undefined, { context: { silent: true } });
    } catch {
      // 接口失败也清掉本地 token。
    }
    clearToken();
    clearSessionStartedAt();
    setSession(null);
    setError("");
    setSucceeded(false);
    setPending(false);
  }

  function updateSession(patch: Partial<Session>) {
    setSession((current) => (current ? { ...current, ...patch } : current));
  }

  return {
    session,
    error,
    pending,
    succeeded,
    ready,
    login,
    logout,
    updateSession,
  };
}
