import { cn } from "@/shared/lib/cn";

export function BillingChevron({ open }: { open: boolean }) {
  return (
    <svg
      className={cn(
        "shrink-0 text-console-muted transition-transform duration-150 ease-in-out",
        open && "rotate-90",
      )}
      width="12"
      height="12"
      viewBox="0 0 12 12"
      aria-hidden
    >
      <path
        d="M4.5 2.25L8 6L4.5 9.75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}