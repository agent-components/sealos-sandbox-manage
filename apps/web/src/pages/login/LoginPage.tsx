import { PRODUCT_NAME, PRODUCT_VERSION } from "@/domains/product";
import { consoleSurface } from "@/shared/ui/console/control";
import { LoginForm } from "./components/LoginForm";

type LoginPageProps = {
  error: string;
  pending: boolean;
  succeeded: boolean;
  onLogin: (input: { username: string; password: string }) => Promise<void>;
};

export function LoginPage({
  error,
  pending,
  succeeded,
  onLogin,
}: LoginPageProps) {
  return (
    <div
      className={[
        "login-page relative flex h-full min-h-0 w-full flex-1 items-center justify-center overflow-auto px-6 py-12",
        "bg-console-bg text-console-text",
        "font-apple antialiased",
        "[&_button]:font-[inherit] [&_input]:font-[inherit]",
      ].join(" ")}
    >
      <main className="relative z-[1] w-full max-w-[420px]">
        <section className={`${consoleSurface} px-8 pt-10 pb-8`}>
          <header className="mb-8 flex flex-col items-center text-center">
            <BrandMark />
            <h1 className="mt-6 mb-0 text-[32px] leading-9 font-semibold tracking-[-0.03em]">
              {PRODUCT_NAME}
            </h1>
          </header>

          <LoginForm
            error={error}
            pending={pending}
            succeeded={succeeded}
            onSubmit={onLogin}
          />
        </section>

        <footer className="mt-6 text-center text-[12px] leading-4 text-console-muted">
          <p className="m-0 tabular-nums opacity-70">{PRODUCT_VERSION}</p>
        </footer>
      </main>
    </div>
  );
}

function BrandMark() {
  return (
    <svg
      className="block text-console-text"
      width="44"
      height="44"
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
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}
