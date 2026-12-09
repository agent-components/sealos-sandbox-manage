import { cn } from "@/shared/lib/cn";

const spring = "duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]";

export const consoleControlChrome = cn(
  "box-border rounded-console-sm border border-console-line bg-[#f8f9fb] text-[14px] text-console-text",
  "outline-none transition-[background-color,border-color,box-shadow]",
  spring,
  "hover:border-[#d0d5dd] hover:bg-white",
  "dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-white/20 dark:hover:bg-white/[0.06]",
);

export const consoleControl = cn(
  consoleControlChrome,
  "h-10 px-3 leading-none",
  "focus:border-console-accent focus:bg-white focus:shadow-[var(--shadow-console-focus)]",
  "dark:focus:bg-[#1c1f26]",
  "disabled:cursor-not-allowed disabled:opacity-60",
);

export const consoleControlOpen =
  "bg-white shadow-[var(--shadow-console-focus)] dark:bg-[#1c1f26]";

export const consoleControlInvalid =
  "shadow-[inset_0_0_0_1px_var(--color-console-danger)] focus:shadow-[inset_0_0_0_1px_var(--color-console-danger),var(--shadow-console-focus-danger)]";

/** 卡片表面：实底 + 描边，投影只负责轻微分层。 */
export const consoleSurface = cn(
  "rounded-console-md border border-console-line bg-console-panel shadow-console-soft",
);

/** 列表行底部分隔：inset hairline。 */
export const consoleHairline =
  "shadow-[inset_0_-1px_0_0_var(--color-console-hairline)] last:shadow-none";

/** 表头：比正文更轻，但保持可读。 */
export const consoleTableHead = cn(
  "bg-[#f9fafb] text-[12px] font-medium text-console-muted",
  "dark:bg-white/[0.03]",
);

/** 可点击表格行。 */
export const consoleRow = cn(
  "transition-colors hover:bg-[#f9fafb] dark:hover:bg-white/[0.03]",
);

/** 弹出菜单：弹层才使用玻璃材质。 */
export const consoleMenu = cn(
  "console-glass rounded-console-md border border-console-line p-1.5",
);

export const consoleGhostButton = cn(
  "inline-flex min-h-10 cursor-pointer items-center justify-center rounded-console-sm border border-console-line",
  "bg-console-panel px-3.5 text-[13px] font-medium text-console-text",
  "transition-[background-color,border-color,transform,opacity]",
  spring,
  "hover:border-[#d0d5dd] hover:bg-[#f9fafb] active:scale-[0.99]",
  "dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-white/20 dark:hover:bg-white/[0.08]",
  "disabled:cursor-not-allowed disabled:opacity-55",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
);

export const consolePrimaryButton = cn(
  "inline-flex min-h-10 cursor-pointer items-center justify-center rounded-console-sm border-0",
  "bg-console-accent px-4 text-[13px] font-semibold leading-none text-console-on-accent",
  "transition-[background-color,transform,opacity]",
  spring,
  "hover:bg-[#1d4ed8] active:scale-[0.99] dark:hover:bg-[#2f6feb]",
  "disabled:cursor-not-allowed disabled:opacity-55",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
);

export const consoleLinkButton = cn(
  "inline-flex min-h-10 cursor-pointer items-center rounded-console-sm border-0 bg-transparent px-2",
  "text-[14px] font-medium text-console-accent transition-[opacity,transform]",
  spring,
  "hover:opacity-75 active:scale-[0.98]",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
);

/** 分区侧栏选中项。颜色必须分支互斥（cn 不做 tailwind-merge）。 */
export function consoleSectionNavItem(active: boolean) {
  return cn(
    "mx-1 flex min-h-10 w-[calc(100%-8px)] cursor-pointer items-center rounded-console-sm border-0 px-3 text-left text-[14px] leading-5",
    "transition-[background-color,color]",
    spring,
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
    "max-[960px]:m-0 max-[960px]:w-auto",
    active
      ? "bg-console-accent-muted font-medium text-console-accent"
      : "bg-transparent font-normal text-console-muted hover:bg-[#f2f4f7] hover:text-console-text dark:hover:bg-white/[0.06]",
  );
}
