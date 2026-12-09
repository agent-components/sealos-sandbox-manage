import { cn } from "@/shared/lib/cn";
import {
  consoleControl,
  consoleControlChrome,
  consoleGhostButton,
  consoleHairline,
  consoleSectionNavItem,
  consoleSurface,
} from "@/shared/ui/console/control";

export const tfcRoot = "flex min-h-full flex-col gap-5 text-console-text";

export const tfcHeader = "flex items-start justify-between gap-6";

export const tfcHeaderCopy = "flex min-w-0 flex-col gap-2.5";

export const tfcHeaderTitle =
  "m-0 text-[24px] font-semibold leading-8 tracking-[-0.02em] text-console-text";

export const tfcHeaderDesc =
  "m-0 text-[13px] leading-[1.55] text-console-muted";

export const tfcActions = "flex shrink-0 gap-2.5";

const tfcBtn =
  "inline-flex min-h-11 cursor-pointer items-center rounded-console-sm px-4 text-[13px] leading-none outline-none disabled:cursor-not-allowed disabled:opacity-[0.55]";

export const tfcBtnGhost = cn(tfcBtn, consoleGhostButton);

export const tfcBtnPrimary = cn(
  tfcBtn,
  "border-0 bg-console-accent font-semibold text-console-on-accent hover:enabled:opacity-90"
);

export const tfcBody =
  "grid min-h-0 flex-1 grid-cols-[180px_minmax(0,1fr)] content-start items-start gap-4 max-[960px]:grid-cols-1";

export const tfcNav = cn(
  consoleSurface,
  "flex min-h-[480px] flex-col gap-0.5 rounded-console-md py-1",
  "max-[960px]:min-h-0 max-[960px]:flex-row max-[960px]:flex-wrap max-[960px]:gap-1 max-[960px]:p-2"
);

export function tfcNavItem(active: boolean) {
  return consoleSectionNavItem(active);
}

export const tfcPanel = "min-w-0 py-1 pb-6";

export const tfcFields = "flex max-w-[964px] flex-col gap-[22px]";

export const tfcField = "flex flex-col gap-2";

export const tfcLabel = "text-[12px] font-medium text-console-muted";

export const tfcRequired = "text-console-danger";

export const tfcHint = "text-[12px] text-console-muted";

export const tfcError = "text-xs text-console-danger";

export const tfcInput = cn(
  consoleControl,
  "w-full font-console-mono placeholder:font-console placeholder:text-console-placeholder"
);

export const tfcTextarea = cn(
  consoleControlChrome,
  "min-h-[120px] w-full resize-y px-3.5 py-2.5 font-console-mono text-[13px] leading-normal",
  "placeholder:font-console placeholder:text-console-placeholder",
  "focus:bg-white focus:shadow-[var(--shadow-console-focus)]",
  "dark:focus:bg-[#2c2c2e] ",
  "disabled:cursor-not-allowed disabled:opacity-70"
);

export const tfcSwitchRow = "flex items-center gap-3";

export function tfcSwitch(on: boolean) {
  return cn(
    'relative box-border h-7 w-12 shrink-0 cursor-pointer rounded-full border-0 bg-black/[0.12] p-0 outline-none transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] after:absolute after:left-0.5 after:top-0.5 after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow-[0_1px_2px_rgba(0,0,0,0.06)] after:transition-transform after:duration-200 after:ease-[cubic-bezier(0.22,1,0.36,1)] after:content-[""] dark:bg-white/[0.18]',
    on && "bg-console-accent after:translate-x-5"
  );
}

export const tfcSwitchHint = "text-[13px] text-console-text";

export const tfcStepper =
  "inline-flex items-stretch overflow-hidden rounded-console-sm bg-black/[0.04] dark:bg-white/[0.08]";

export const tfcStepperBtn =
  "w-11 cursor-pointer border-0 bg-transparent text-console-text outline-none disabled:cursor-not-allowed disabled:opacity-40";

export const tfcStepperInput =
  "h-11 w-16 border-0 bg-transparent text-center font-console-mono text-[13px] text-console-text outline-none shadow-[inset_0.5px_0_0_0_var(--color-console-hairline),inset_-0.5px_0_0_0_var(--color-console-hairline)]";

export const tfcInline =
  "flex flex-wrap items-center gap-2 text-[13px] text-console-muted";

export const tfcInlineInput = cn(tfcInput, "h-11 w-[88px]");

export const tfcTable = cn(
  consoleSurface,
  "flex flex-col overflow-hidden rounded-console-md"
);

export const tfcThead = cn(
  "grid h-10 items-center gap-3 px-3 text-[12px] font-medium text-console-muted",
  "bg-[#f9fafb] dark:bg-white/[0.03]",
  consoleHairline
);

export const tfcRow = cn(
  "grid min-h-[68px] items-center gap-3 px-3 py-2.5",
  consoleHairline
);

export const tfcPortsGrid =
  "grid-cols-[120px_140px_100px_64px] max-[960px]:grid-cols-[1fr_1fr_80px_56px]";

export const tfcStorageGrid = "grid-cols-[1fr_140px_64px]";

export const tfcLink =
  "cursor-pointer border-0 bg-transparent p-0 text-xs text-console-danger outline-none disabled:cursor-not-allowed disabled:opacity-40";

export const tfcAdd =
  "mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-console-sm border-0 bg-black/[0.04] text-[13px] text-console-muted outline-none transition-[background-color,color] hover:enabled:bg-console-accent-muted hover:enabled:text-console-accent dark:bg-white/[0.08]";

export const tfcConfigCard = cn(
  consoleSurface,
  "flex flex-col gap-2.5 rounded-console-md p-3"
);

export const tfcConfigHead = "flex min-w-0 items-center gap-3";

export const tfcEmpty = "text-[13px] text-console-muted";

export const consoleFormLoading =
  "flex min-h-[240px] items-center justify-center text-[13px] text-console-muted";
