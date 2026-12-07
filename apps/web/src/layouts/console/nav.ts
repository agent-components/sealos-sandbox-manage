export type ConsoleMenuKey =
  | "overview"
  | "sandboxes"
  | "templates"
  | "tokens"
  | "docs"
  | "billing"
  | "settings";

export type ConsoleNavItem = {
  key: ConsoleMenuKey;
  label: string;
};

export const CONSOLE_NAV: ConsoleNavItem[] = [
  { key: "overview", label: "总览" },
  { key: "sandboxes", label: "沙箱" },
  { key: "templates", label: "模板" },
  { key: "tokens", label: "令牌" },
];

const CONSOLE_PAGES: ConsoleNavItem[] = [
  ...CONSOLE_NAV,
  { key: "docs", label: "接口文档" },
  { key: "billing", label: "用量账单" },
  { key: "settings", label: "系统设置" },
];

export const CONSOLE_HOME_KEY: ConsoleMenuKey = "overview";

export function consoleMenuKeyFromPath(pathname: string): ConsoleMenuKey {
  const key = pathname.replace(/^\//, "") as ConsoleMenuKey;
  return CONSOLE_PAGES.some((item) => item.key === key)
    ? key
    : CONSOLE_HOME_KEY;
}
