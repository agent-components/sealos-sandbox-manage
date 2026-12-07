export function ConsoleBrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      className="block shrink-0 text-console-text"
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden
    >
      <path
        d="M4 10V4h6M18 4h6v6M4 18v6h6M24 18v6h-6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="10"
        y="10"
        width="8"
        height="8"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}
