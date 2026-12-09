import {
  consoleControl,
  consoleControlChrome,
  consoleGhostButton,
  consoleHairline,
  consoleSectionNavItem,
  consoleSurface,
} from "@/shared/ui/console/control";
import { cn } from "@/shared/lib/cn";

export const sdcRoot = "flex min-h-full flex-col gap-5 text-console-text";
export const sdcBack = cn(consoleGhostButton, "h-11 shrink-0 px-4 text-[13px]");
const sdcBtn =
  "inline-flex min-h-11 cursor-pointer items-center rounded-console-sm px-4 text-[13px] font-medium leading-none disabled:cursor-not-allowed disabled:opacity-[0.55]";
export const sdcBtnGhost = cn(sdcBtn, consoleGhostButton);
export const sdcBtnPrimary = cn(
  sdcBtn,
  "border-0 bg-console-accent font-semibold text-console-on-accent hover:bg-[#1d4ed8] dark:hover:bg-[#2f6feb]",
);
export const sdcBtnDanger = cn(
  sdcBtn,
  "border-0 bg-[rgba(255,59,48,0.1)] text-console-danger hover:bg-[rgba(255,59,48,0.16)]",
);
export const sdcNavItem = consoleSectionNavItem;
export const consoleFieldInput = cn(
  consoleControl,
  "w-full font-console-mono placeholder:font-console placeholder:text-console-placeholder",
);
export const consoleTextarea = cn(
  consoleControlChrome,
  "min-h-[120px] w-full resize-y px-3.5 py-2.5 font-console-mono text-[13px] leading-normal",
  "placeholder:font-console placeholder:text-console-placeholder",
  "focus:bg-white focus:shadow-[var(--shadow-console-focus)]",
  "dark:focus:bg-[#2c2c2e] ",
  "disabled:cursor-not-allowed disabled:opacity-70",
);
export const consoleSwitch = (on: boolean) =>
  cn(
    'relative box-border h-7 w-12 shrink-0 cursor-pointer rounded-full border-0 bg-black/[0.12] p-0 transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] after:absolute after:top-0.5 after:left-0.5 after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow-[0_1px_2px_rgba(0,0,0,0.06)] after:transition-transform after:duration-200 after:ease-[cubic-bezier(0.22,1,0.36,1)] after:content-[""] dark:bg-white/[0.18]',
    on && "bg-console-accent after:translate-x-5",
  );
export const sdcTableHead = cn(
  "grid h-10 items-center gap-3 px-3 text-[12px] font-medium text-console-muted",
  "bg-[#f9fafb] dark:bg-white/[0.03]",
  consoleHairline,
);
export const sdcTableRow = cn(
  "grid min-h-[64px] items-center gap-3 px-3 py-2.5 text-[13px] text-console-text",
  consoleHairline,
);
export const sdcKv = "flex max-w-[964px] flex-col gap-4";
export const sdcKvItem = "flex flex-col gap-2";
export const sdcLabel = "text-[12px] text-console-muted";
export const sdcValue = "text-[13px] break-words text-console-text";
export const sdcHint = "text-[12px] text-console-muted";
export const sdcTableWrap = cn(
  consoleSurface,
  "flex flex-col overflow-hidden rounded-console-md",
);
export const sdcOutputBox = cn(
  consoleSurface,
  "max-h-80 min-h-[140px] overflow-auto rounded-console-md p-3 font-console-mono text-xs leading-[1.7] break-words whitespace-pre-wrap text-console-accent",
);
export const sdcPortsEditGrid = "grid-cols-[120px_140px_100px_64px]";
export const sdcAlert =
  "mb-4 rounded-console-sm border-0 bg-[rgba(255,59,48,0.1)] px-3.5 py-2.5 text-[13px] text-console-danger";
export const sdcToolCard = cn(
  consoleSurface,
  "flex items-center justify-between gap-4 rounded-console-md px-4 py-3.5 max-[960px]:flex-col max-[960px]:items-start",
);
export const sdcAddRow =
  "mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-console-sm border-0 bg-black/[0.04] text-[13px] text-console-muted transition-[background-color,color] hover:bg-console-accent-muted hover:text-console-accent disabled:cursor-not-allowed disabled:opacity-[0.55] dark:bg-white/[0.08]";
export { consoleSurface };