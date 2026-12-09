import {
  consoleControlChrome,
  consoleControlInvalid,
  consoleGhostButton,
  consoleHairline,
  consoleSurface,
} from "@/shared/ui/console/control";
import { cn } from "@/shared/lib/cn";

export const settingsTable = cn(consoleSurface, "overflow-hidden rounded-console-md");

export const settingsThead = cn(
  "grid h-10 grid-cols-[minmax(160px,1.5fr)_84px_100px_156px_168px] items-center gap-3 px-4 text-[12px] font-medium text-console-muted",
  "bg-[#f9fafb] dark:bg-white/[0.03]",
  "max-[1100px]:grid-cols-[minmax(130px,1fr)_100px_168px] max-[1100px]:gap-2",
  "[&_.is-end]:justify-self-end",
  consoleHairline,
);

export const settingsRow = cn(
  "grid min-h-14 grid-cols-[minmax(160px,1.5fr)_84px_100px_156px_168px] items-center gap-3 px-4 hover:bg-black/[0.02] dark:hover:bg-white/[0.04]",
  "max-[1100px]:grid-cols-[minmax(130px,1fr)_100px_168px] max-[1100px]:gap-2",
  consoleHairline,
);

export const settingsRegion = "flex min-w-0 flex-col gap-1";

export const settingsRegionName =
  "flex min-w-0 items-center gap-2 text-[13px] font-semibold text-console-text";

export const settingsRegionId = "font-console-mono text-[11px] text-console-muted";

export const settingsMono = "font-console-mono text-xs text-console-muted";

export const settingsTime = "font-console-mono text-xs text-console-muted";

export const settingsTag =
  "inline-flex h-6 items-center whitespace-nowrap rounded-[6px] border-0 bg-console-accent-muted px-2 text-[12px] font-medium leading-none text-console-accent";

export const settingsStatus =
  "inline-flex h-6 items-center whitespace-nowrap rounded-[6px] border-0 bg-[rgba(247,144,9,0.12)] px-2 text-[12px] font-medium leading-none text-console-warning-text";

export function settingsStatusOn(configured: boolean) {
  return cn(
    settingsStatus,
    configured && "bg-[rgba(18,183,106,0.1)] text-console-success-text",
  );
}

export const settingsActions = "flex items-center justify-self-end gap-1";

export const settingsLink =
  "cursor-pointer rounded-console-sm border-0 bg-transparent px-1 py-1 font-inherit text-[13px] whitespace-nowrap text-console-accent outline-none hover:enabled:bg-console-accent-muted disabled:cursor-not-allowed disabled:text-console-placeholder";

export const settingsLinkDanger = "text-console-danger";

export const settingsForm = "flex max-w-[720px] flex-col gap-4";

export const settingsEditTitle =
  "m-0 text-[17px] font-semibold leading-[1.3] tracking-[-0.02em] text-console-text";

export const settingsSwitchRow =
  "mb-[18px] flex max-w-[520px] items-center justify-between gap-4 text-sm font-medium leading-snug text-console-text";

export function settingsSwitch(on: boolean) {
  return cn(
    "relative box-border h-7 w-12 shrink-0 cursor-pointer rounded-full border-0 bg-black/[0.12] p-0 outline-none transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] after:absolute after:left-0.5 after:top-0.5 after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow-[0_1px_2px_rgba(0,0,0,0.06)] after:transition-transform after:duration-200 after:ease-[cubic-bezier(0.22,1,0.36,1)] after:content-[''] disabled:cursor-not-allowed disabled:opacity-[0.55] dark:bg-white/[0.18]",
    on && "bg-console-accent after:translate-x-5",
  );
}

export const settingsField = "flex flex-col gap-2";

export const settingsLabel = "text-[13px] font-medium leading-snug text-console-muted";

export const settingsRequired = "text-console-danger";

export function settingsInputWrap(invalid: boolean) {
  return cn(
    consoleControlChrome,
    "flex h-11 items-center gap-3 px-3.5 focus-within:bg-white focus-within:shadow-[var(--shadow-console-focus)] dark:focus-within:bg-[#2c2c2e] has-[input:disabled]:opacity-[0.55]",
    invalid && consoleControlInvalid,
    invalid && "[&_input::placeholder]:text-console-danger",
  );
}

export const settingsInputInner =
  "h-full min-w-0 flex-1 border-0 bg-transparent p-0 font-inherit text-sm text-console-text outline-none placeholder:text-console-placeholder disabled:cursor-not-allowed";

export function settingsTextarea(invalid: boolean) {
  return cn(
    consoleControlChrome,
    "box-border min-h-[168px] w-full resize-y px-3.5 py-2.5 font-console-mono text-xs leading-[1.55] outline-none focus:bg-white focus:shadow-[var(--shadow-console-focus)] dark:focus:bg-[#2c2c2e] disabled:cursor-not-allowed disabled:opacity-[0.55] placeholder:text-console-placeholder",
    invalid && consoleControlInvalid,
    invalid && "placeholder:text-console-danger",
  );
}

export const settingsSuffix = "shrink-0 text-sm text-console-text";

export const settingsPriceGrid = "grid grid-cols-2 gap-x-4 gap-y-3.5";

export const settingsError = "m-0 text-[13px] leading-normal text-console-danger";

export const settingsHint = "m-0 text-[13px] leading-normal text-console-muted";

export const settingsEmpty = "my-2 mb-1 text-[13px] text-console-muted";

export const settingsBtn =
  "inline-flex min-h-11 cursor-pointer items-center rounded-console-sm px-4 font-inherit text-[13px] leading-none outline-none disabled:cursor-not-allowed disabled:opacity-[0.55]";

export const settingsBtnGhost = cn(settingsBtn, consoleGhostButton);

export const settingsBtnPrimary = cn(
  settingsBtn,
  "border-0 bg-console-accent font-semibold text-console-on-accent hover:enabled:opacity-90",
);

export const settingsBtnDanger = cn(
  settingsBtn,
  "border-0 bg-console-danger font-semibold text-white hover:enabled:opacity-90",
);