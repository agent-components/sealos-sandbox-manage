export function ConsoleBrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      className="console-brand-mark"
      width={size}
      height={size}
      viewBox="0 0 28 28"
      aria-hidden
    >
      <path
        d="M0 10V0H10"
        fill="none"
        stroke="#3ECFBF"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      <path
        d="M18 0H28V10"
        fill="none"
        stroke="#3ECFBF"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      <path
        d="M0 18V28H10"
        fill="none"
        stroke="#3ECFBF"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      <path
        d="M28 18V28H18"
        fill="none"
        stroke="#3ECFBF"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
      <rect x="9" y="9" width="10" height="10" fill="#3ECFBF" />
    </svg>
  );
}
