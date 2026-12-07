const fieldIconClass =
  "pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-console-muted";

export function UserIcon() {
  return (
    <svg className={fieldIconClass} viewBox="0 0 18 18" fill="none" aria-hidden>
      <path
        d="M14.25 15.75v-1.5a3 3 0 0 0-3-3h-4.5a3 3 0 0 0-3 3v1.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 8.25a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LockIcon() {
  return (
    <svg className={fieldIconClass} viewBox="0 0 18 18" fill="none" aria-hidden>
      <rect
        x="3.75"
        y="8.25"
        width="10.5"
        height="7.5"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M6 8.25V5.25a3 3 0 0 1 6 0v3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function EyeOffIcon() {
  return (
    <svg className="size-[18px]" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path
        d="M7.9 3.9C11.2 3.5 14.3 5.4 15.6 8.5c.05.14.05.28 0 .42-.25.62-.58 1.19-1 1.72M10.4 10.5A2.8 2.8 0 0 1 7.5 7.6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.9 12.9c-1.8 1.1-4 1.35-6 .7-2-.65-3.6-2.15-4.4-4.1a.8.8 0 0 1 0-.5c.6-1.45 1.65-2.65 3-3.45M1.5 1.5l15 15"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EyeIcon() {
  return (
    <svg className="size-[18px]" viewBox="0 0 18 18" fill="none" aria-hidden>
      <path
        d="M1.55 9.2a.8.8 0 0 1 0-.4C2.85 5.7 5.6 3.75 9 3.75s6.15 1.95 7.45 5.05c.05.13.05.27 0 .4C15.15 12.3 12.4 14.25 9 14.25S2.85 12.3 1.55 9.2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="9" r="2.25" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg
      className="size-[18px] shrink-0"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden
    >
      <path
        d="M15 4.5 6.75 12.75 3 9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AlertIcon() {
  return (
    <svg
      className="size-[18px] shrink-0"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden
    >
      <circle cx="9" cy="9" r="7.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M9 5.75V9.5M9 12.25h.01"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SpinnerIcon() {
  return (
    <svg
      className="size-4 animate-spin motion-reduce:animate-none [animation-duration:800ms]"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
    >
      <circle
        cx="8"
        cy="8"
        r="6"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="1.5"
      />
      <path
        d="M14 8a6 6 0 0 0-6-6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
