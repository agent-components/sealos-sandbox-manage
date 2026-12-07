export type ConsoleMenuKey =
  | "overview"
  | "sandboxes"
  | "templates"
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
];

const CONSOLE_PAGES: ConsoleNavItem[] = [
  ...CONSOLE_NAV,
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

export function consoleNavItem(key: ConsoleMenuKey): ConsoleNavItem {
  return CONSOLE_PAGES.find((item) => item.key === key) ?? CONSOLE_PAGES[0];
}
