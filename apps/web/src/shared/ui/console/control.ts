import { cn } from "@/shared/lib/cn";

const spring = "duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]";

export const consoleControlChrome = cn(
  "box-border rounded-console-sm border-0 bg-black/[0.04] text-[15px] text-console-text",
  "outline-none transition-[background-color,box-shadow]",
  spring,
  "hover:bg-black/[0.055]",
  "dark:bg-white/[0.07] dark:hover:bg-white/[0.1]",
);

export const consoleControl = cn(
  consoleControlChrome,
  "h-11 px-3.5 leading-none",
  "focus:bg-white focus:shadow-[var(--shadow-console-focus)]",
  "dark:focus:bg-[#2c2c2e]",
  "disabled:cursor-not-allowed disabled:opacity-60",
);

export const consoleControlOpen =
  "bg-white shadow-[var(--shadow-console-focus)] dark:bg-[#2c2c2e]";

export const consoleControlInvalid =
  "shadow-[inset_0_0_0_1px_var(--color-console-danger)] focus:shadow-[inset_0_0_0_1px_var(--color-console-danger),var(--shadow-console-focus-danger)]";

/** 卡片表面：液态玻璃（backdrop-filter + 极弱边缘高光）。 */
export const consoleSurface = cn(
  "console-glass rounded-console-lg border-0",
);

/** 列表行底部分隔：inset hairline。 */
export const consoleHairline =
  "shadow-[inset_0_-0.5px_0_0_var(--color-console-hairline)] last:shadow-none";

export const consoleDivider = "h-px w-full bg-console-hairline";

/** 弹出菜单：同玻璃材质，略强模糊感靠同一 token。 */
export const consoleMenu = cn(
  "console-glass rounded-console-md border-0 p-1.5",
);

export const consoleGhostButton = cn(
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-console-sm border-0",
  "bg-black/[0.04] px-3.5 text-[13px] font-medium text-console-text",
  "transition-[background-color,transform,opacity]",
  spring,
  "hover:bg-black/[0.06] active:scale-[0.98]",
  "dark:bg-white/[0.07] dark:hover:bg-white/[0.1]",
  "disabled:cursor-not-allowed disabled:opacity-60",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
);

export const consoleLinkButton = cn(
  "inline-flex min-h-11 cursor-pointer items-center rounded-console-sm border-0 bg-transparent px-3",
  "text-[15px] font-medium text-console-accent transition-[opacity,transform]",
  spring,
  "hover:opacity-75 active:scale-[0.98]",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
);

/** 分区侧栏选中项。颜色必须分支互斥（cn 不做 tailwind-merge）。 */
export function consoleSectionNavItem(active: boolean) {
  return cn(
    "mx-1 flex min-h-11 w-[calc(100%-8px)] cursor-pointer items-center rounded-console-sm border-0 px-3.5 text-left text-[15px] leading-5",
    "transition-[background-color,color,transform]",
    spring,
    "active:scale-[0.99]",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
    "max-[960px]:m-0 max-[960px]:w-auto",
    active
      ? "bg-console-accent-muted font-semibold text-console-accent"
      : "bg-transparent font-normal text-console-muted hover:bg-black/[0.04] hover:text-console-text dark:hover:bg-white/[0.06]",
  );
}
