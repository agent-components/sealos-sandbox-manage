import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ConfigProvider, theme as antdTheme } from "antd";
import zhCN from "antd/locale/zh_CN";
import { cn } from "@/shared/lib/cn";

function usePrefersDark() {
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setDark(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return dark;
}

const shellFill = [
  "[&:has(.console-layout)_.ant-app]:flex [&:has(.console-layout)_.ant-app]:h-full [&:has(.console-layout)_.ant-app]:min-h-0 [&:has(.console-layout)_.ant-app]:w-full [&:has(.console-layout)_.ant-app]:flex-1 [&:has(.console-layout)_.ant-app]:flex-col",
  "[&:has(.login-page)_.ant-app]:flex [&:has(.login-page)_.ant-app]:h-full [&:has(.login-page)_.ant-app]:min-h-0 [&:has(.login-page)_.ant-app]:w-full [&:has(.login-page)_.ant-app]:flex-1 [&:has(.login-page)_.ant-app]:flex-col",
].join(" ");

export function AntdProvider({ children }: { children: ReactNode }) {
  const dark = usePrefersDark();
  const theme = useMemo(
    () => ({
      algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
      token: {
        colorPrimary: "#2563eb",
        borderRadius: 8,
        controlHeight: 40,
        fontSize: 14,
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", system-ui, "PingFang SC", "Noto Sans SC", sans-serif',
      },
    }),
    [dark],
  );

  return (
    <div
      className={cn(
        "sandbox-root flex h-full min-h-full flex-col",
        "has-[.console-layout]:h-dvh has-[.console-layout]:min-h-dvh has-[.console-layout]:bg-console-bg has-[.console-layout]:text-console-text",
        "has-[.login-page]:h-dvh has-[.login-page]:min-h-dvh has-[.login-page]:bg-console-bg",
        shellFill,
      )}
    >
      <ConfigProvider locale={zhCN} theme={theme}>
        {children}
      </ConfigProvider>
    </div>
  );
}
