export type ConsoleMenuKey = "overview" | "sandboxes" | "templates" | "billing";

export type ConsoleNavItem = {
  key: ConsoleMenuKey;
  label: string;
  description: string;
};

export const CONSOLE_NAV: ConsoleNavItem[] = [
  {
    key: "overview",
    label: "总览",
    description: "查看沙箱运行情况、可用模板和近期调用。",
  },
  {
    key: "sandboxes",
    label: "沙箱",
    description: "查看和管理运行中的沙箱实例。",
  },
  {
    key: "templates",
    label: "模板",
    description: "管理可用于创建沙箱的模板。",
  },
];

const CONSOLE_PAGES: ConsoleNavItem[] = [
  ...CONSOLE_NAV,
  {
    key: "billing",
    label: "用量账单",
    description: "按统计区间汇总各区域与沙箱的资源费用。",
  },
];

export const CONSOLE_HOME_KEY: ConsoleMenuKey = "overview";

export function consoleMenuKeyFromPath(pathname: string): ConsoleMenuKey {
  const key = pathname.replace(/^\//, "") as ConsoleMenuKey;
  return CONSOLE_PAGES.some((item) => item.key === key) ? key : CONSOLE_HOME_KEY;
}

export function consoleNavItem(key: ConsoleMenuKey): ConsoleNavItem {
  return CONSOLE_PAGES.find((item) => item.key === key) ?? CONSOLE_PAGES[0];
}
