import { useMemo, type ReactNode } from "react";
import { AppProvider, useProTheme } from "listpage-components";
import { cn } from "@/shared/lib/cn";
import { readHarnessThemeId } from "@/domains/runtime/harness-query";

const shellFill = [
  "[&:has(.console-layout)_.app-provider]:flex [&:has(.console-layout)_.app-provider]:h-full [&:has(.console-layout)_.app-provider]:min-h-0 [&:has(.console-layout)_.app-provider]:w-full [&:has(.console-layout)_.app-provider]:flex-1 [&:has(.console-layout)_.app-provider]:flex-col",
  "[&:has(.console-layout)_.ant-app]:flex [&:has(.console-layout)_.ant-app]:h-full [&:has(.console-layout)_.ant-app]:min-h-0 [&:has(.console-layout)_.ant-app]:w-full [&:has(.console-layout)_.ant-app]:flex-1 [&:has(.console-layout)_.ant-app]:flex-col",
  "[&:has(.login-page)_.app-provider]:flex [&:has(.login-page)_.app-provider]:h-full [&:has(.login-page)_.app-provider]:min-h-0 [&:has(.login-page)_.app-provider]:w-full [&:has(.login-page)_.app-provider]:flex-1 [&:has(.login-page)_.app-provider]:flex-col",
  "[&:has(.login-page)_.ant-app]:flex [&:has(.login-page)_.ant-app]:h-full [&:has(.login-page)_.ant-app]:min-h-0 [&:has(.login-page)_.ant-app]:w-full [&:has(.login-page)_.ant-app]:flex-1 [&:has(.login-page)_.ant-app]:flex-col",
].join(" ");

export function AntdProvider({ children }: { children: ReactNode }) {
  const defaultThemeId = useMemo(() => readHarnessThemeId() ?? undefined, []);
  const theme = useProTheme({ defaultThemeId });

  return (
    <div
      className={cn(
        "sandbox-root flex h-full min-h-full flex-col",
        "has-[.console-layout]:h-dvh has-[.console-layout]:min-h-dvh has-[.console-layout]:bg-console-bg has-[.console-layout]:text-console-text",
        "has-[.login-page]:h-dvh has-[.login-page]:min-h-dvh has-[.login-page]:bg-console-bg",
        shellFill,
      )}
    >
      <AppProvider {...theme.appProviderProps}>{children}</AppProvider>
    </div>
  );
}
