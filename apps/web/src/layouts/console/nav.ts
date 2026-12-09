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

export type ConsoleNavGroup = {
  id: string;
  label: string;
  items: ConsoleNavItem[];
};

export const CONSOLE_NAV_GROUPS: ConsoleNavGroup[] = [
  {
    id: "workspace",
    label: "工作台",
    items: [
      { key: "overview", label: "总览" },
      { key: "sandboxes", label: "沙箱" },
      { key: "templates", label: "模板" },
      { key: "tokens", label: "令牌" },
    ],
  },
  {
    id: "platform",
    label: "平台",
    items: [
      { key: "billing", label: "用量账单" },
      { key: "docs", label: "接口文档" },
    ],
  },
];

/** 工作台主导航；保留旧导出，避免影响已有引用。 */
export const CONSOLE_NAV: ConsoleNavItem[] = CONSOLE_NAV_GROUPS[0].items;

const CONSOLE_PAGES: ConsoleNavItem[] = [
  ...CONSOLE_NAV_GROUPS.flatMap((group) => group.items),
  { key: "settings", label: "系统设置" },
];

export const CONSOLE_HOME_KEY: ConsoleMenuKey = "overview";

export function consoleMenuKeyFromPath(pathname: string): ConsoleMenuKey {
  const key = pathname.replace(/^\//, "") as ConsoleMenuKey;
  return CONSOLE_PAGES.some((item) => item.key === key)
    ? key
    : CONSOLE_HOME_KEY;
}
