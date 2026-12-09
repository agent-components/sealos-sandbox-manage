import type { ReactElement } from "react";
import type { ConsoleMenuKey } from "./nav";

function OverviewIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M2.67 2H6C6.37 2 6.67 2.3 6.67 2.67V7.33C6.67 7.7 6.37 8 6 8H2.67C2.49 8 2.32 7.93 2.2 7.8C2.07 7.68 2 7.51 2 7.33V2.67C2 2.3 2.3 2 2.67 2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 2H13.33C13.51 2 13.68 2.07 13.8 2.2C13.93 2.32 14 2.49 14 2.67V4.67C14 4.84 13.93 5.01 13.8 5.14C13.68 5.26 13.51 5.33 13.33 5.33H10C9.82 5.33 9.65 5.26 9.53 5.14C9.4 5.01 9.33 4.84 9.33 4.67V2.67C9.33 2.49 9.4 2.32 9.53 2.2C9.65 2.07 9.82 2 10 2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 8H13.33C13.51 8 13.68 8.07 13.8 8.2C13.93 8.32 14 8.49 14 8.67V13.33C14 13.51 13.93 13.68 13.8 13.8C13.68 13.93 13.51 14 13.33 14H10C9.82 14 9.65 13.93 9.53 13.8C9.4 13.68 9.33 13.51 9.33 13.33V8.67C9.33 8.49 9.4 8.32 9.53 8.2C9.65 8.07 9.82 8 10 8Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.67 10.67H6C6.37 10.67 6.67 10.97 6.67 11.33V13.33C6.67 13.51 6.6 13.68 6.47 13.8C6.35 13.93 6.18 14 6 14H2.67C2.49 14 2.32 13.93 2.2 13.8C2.07 13.68 2 13.51 2 13.33V11.33C2 10.97 2.3 10.67 2.67 10.67Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SandboxesIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M14 5.33C14 4.86 13.75 4.42 13.33 4.18L8.67 1.51C8.25 1.28 7.75 1.28 7.33 1.51L2.67 4.18C2.25 4.42 2 4.86 2 5.33V10.67C2 11.14 2.25 11.58 2.67 11.82L7.33 14.49C7.75 14.72 8.25 14.72 8.67 14.49L13.33 11.82C13.75 11.58 14 11.14 14 10.67V5.33Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.2 4.67L8 8L13.8 4.67M8 14.67V8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TemplatesIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M2.67 2H13.33C13.51 2 13.68 2.07 13.8 2.2C13.93 2.32 14 2.49 14 2.67V6C14 6.18 13.93 6.35 13.8 6.47C13.68 6.6 13.51 6.67 13.33 6.67H2.67C2.3 6.67 2 6.37 2 6V2.67C2 2.3 2.3 2 2.67 2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.67 9.33H7.33C7.51 9.33 7.68 9.4 7.8 9.53C7.93 9.65 8 9.82 8 10V13.33C8 13.51 7.93 13.68 7.8 13.8C7.68 13.93 7.51 14 7.33 14H2.67C2.49 14 2.32 13.93 2.2 13.8C2.07 13.68 2 13.51 2 13.33V10C2 9.82 2.07 9.65 2.2 9.53C2.32 9.4 2.49 9.33 2.67 9.33Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.33 9.33H13.33C13.51 9.33 13.68 9.4 13.8 9.53C13.93 9.65 14 9.82 14 10V13.33C14 13.51 13.93 13.68 13.8 13.8C13.68 13.93 13.51 14 13.33 14H11.33C11.16 14 10.99 13.93 10.86 13.8C10.74 13.68 10.67 13.51 10.67 13.33V10C10.67 9.82 10.74 9.65 10.86 9.53C10.99 9.4 11.16 9.33 11.33 9.33Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TokensIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle
        cx="5.25"
        cy="8"
        r="2.25"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M7.35 8H14M11.5 8v2M13.25 8v1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BillingIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect
        x="1.75"
        y="3.5"
        width="12.5"
        height="9"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M1.75 6.5h12.5M4.5 10h3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DocsIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M4 1.75h5.5L13 5.25v9H4a1 1 0 0 1-1-1v-10.5a1 1 0 0 1 1-1Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M9.25 1.75v3.75H13M5.5 8h5M5.5 10.5h5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M6.5 2.25h3l.4 1.6c.35.16.68.36.98.6l1.57-.5 1.5 2.6-1.18 1.16a6.4 6.4 0 0 1 0 1.18l1.18 1.16-1.5 2.6-1.57-.5c-.3.24-.63.44-.98.6l-.4 1.6h-3l-.4-1.6a6 6 0 0 1-.98-.6l-1.57.5-1.5-2.6 1.18-1.16a6.4 6.4 0 0 1 0-1.18L2.05 6.55l1.5-2.6 1.57.5c.3-.24.63-.44.98-.6l.4-1.6Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

const ICONS: Partial<Record<ConsoleMenuKey, () => ReactElement>> = {
  overview: OverviewIcon,
  sandboxes: SandboxesIcon,
  templates: TemplatesIcon,
  tokens: TokensIcon,
  billing: BillingIcon,
  docs: DocsIcon,
  settings: SettingsIcon,
};

export function ConsoleNavIcon({ menuKey }: { menuKey: ConsoleMenuKey }) {
  const Icon = ICONS[menuKey];
  if (!Icon) return null;
  return (
    <span className="inline-flex size-[18px] shrink-0 text-inherit [&_svg]:size-[18px]">
      <Icon />
    </span>
  );
}
