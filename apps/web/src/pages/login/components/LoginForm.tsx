import { useEffect, useRef, useState, type FormEvent } from "react";
import { cn } from "@/shared/lib/cn";

const REMEMBER_KEY = "sandbox_login_username";

type LoginValues = {
  username: string;
  password: string;
};

type FieldError = {
  username?: string;
  password?: string;
};

type LoginFormProps = {
  error: string;
  pending: boolean;
  succeeded: boolean;
  onSubmit: (input: LoginValues) => Promise<void>;
};

const spring = "duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]";

function readRememberedUsername() {
  try {
    return localStorage.getItem(REMEMBER_KEY) ?? "";
  } catch {
    return "";
  }
}

function bannerMessage(error: string) {
  if (error === "用户名或密码错误") return "用户名或密码不正确，请检查后重试";
  return error;
}

const controlInputClass = cn(
  "h-11 w-full rounded-console-sm border-0 bg-black/[0.04] py-0 pr-12 pl-11 text-[17px] leading-5 text-console-text outline-none",
  "placeholder:text-console-muted",
  "transition-[box-shadow,background-color] ",
  spring,
  "focus:bg-white focus:shadow-[var(--shadow-console-focus)]",
  "disabled:opacity-60",
  "dark:bg-white/[0.07] dark:focus:bg-[#2c2c2e]",
  "autofill:shadow-[inset_0_0_0_1000px_rgba(0,0,0,0.04)] autofill:[-webkit-text-fill-color:var(--color-console-text)]",
  "dark:autofill:shadow-[inset_0_0_0_1000px_#2c2c2e]",
);

const fieldIconClass =
  "pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-console-muted";

export function LoginForm({
  error,
  pending,
  succeeded,
  onSubmit,
}: LoginFormProps) {
  const [username, setUsername] = useState(readRememberedUsername);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(
    () => readRememberedUsername().length > 0,
  );
  const [visible, setVisible] = useState(false);
  const [fieldError, setFieldError] = useState<FieldError>({});
  const progressRef = useRef<HTMLSpanElement>(null);

  const incomplete = username.trim() === "" || password === "";
  const invalid = Boolean(fieldError.username || fieldError.password);
  const locked = pending || succeeded;
  const buttonDisabled = locked || (incomplete && !invalid);
  const showBanner = succeeded || Boolean(error);

  useEffect(() => {
    if (!succeeded) return;
    const el = progressRef.current;
    if (!el) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced) {
      el.style.width = "62%";
      return;
    }
    el.style.width = "0";
    el.style.transition = "width 720ms cubic-bezier(0.22, 1, 0.36, 1)";
    const frame = requestAnimationFrame(() => {
      el.style.width = "100%";
    });
    return () => cancelAnimationFrame(frame);
  }, [succeeded]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked) return;

    const name = username.trim();
    const nextError: FieldError = {};
    if (!name) nextError.username = "请输入用户名";
    if (!password) nextError.password = "请输入密码";
    setFieldError(nextError);
    if (nextError.username || nextError.password) return;

    try {
      if (remember) localStorage.setItem(REMEMBER_KEY, name);
      else localStorage.removeItem(REMEMBER_KEY);
    } catch {
      // 记住用户名失败不影响登录。
    }

    void onSubmit({ username: name, password });
  }

  return (
    <form className="flex flex-col" onSubmit={handleSubmit} noValidate>
      <div>
        <label
          htmlFor="login-username"
          className="mb-2 block text-[13px] leading-4 font-medium tracking-[-0.01em] text-console-muted"
        >
          用户名
        </label>
        <div className="relative">
          <UserIcon />
          <input
            id="login-username"
            name="username"
            autoComplete="username"
            autoFocus
            placeholder="请输入用户名"
            value={username}
            disabled={locked}
            aria-invalid={fieldError.username ? true : undefined}
            className={cn(
              controlInputClass,
              fieldError.username &&
              "shadow-[inset_0_0_0_1px_var(--color-console-danger)] focus:shadow-[inset_0_0_0_1px_var(--color-console-danger),var(--shadow-console-focus-danger)]",
            )}
            onBlur={() => {
              if (!username.trim())
                setFieldError((current) => ({
                  ...current,
                  username: "请输入用户名",
                }));
            }}
            onChange={(event) => {
              setUsername(event.target.value);
              if (fieldError.username)
                setFieldError((current) => ({
                  ...current,
                  username: undefined,
                }));
            }}
          />
        </div>
        {fieldError.username ? (
          <p className="mt-2 mb-0 text-[13px] leading-[18px] text-console-danger">
            {fieldError.username}
          </p>
        ) : null}
      </div>

      <div className="mt-5">
        <label
          htmlFor="login-password"
          className="mb-2 block text-[13px] leading-4 font-medium tracking-[-0.01em] text-console-muted"
        >
          密码
        </label>
        <div className="relative">
          <LockIcon />
          <input
            id="login-password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            placeholder="请输入密码"
            value={password}
            disabled={locked}
            aria-invalid={fieldError.password ? true : undefined}
            className={cn(
              controlInputClass,
              fieldError.password &&
              "shadow-[inset_0_0_0_1px_var(--color-console-danger)] focus:shadow-[inset_0_0_0_1px_var(--color-console-danger),var(--shadow-console-focus-danger)]",
            )}
            onBlur={() => {
              if (!password)
                setFieldError((current) => ({
                  ...current,
                  password: "请输入密码",
                }));
            }}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldError.password)
                setFieldError((current) => ({
                  ...current,
                  password: undefined,
                }));
            }}
          />
          <button
            type="button"
            className={cn(
              "absolute top-1/2 right-1 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-console-sm border-0 bg-transparent p-0",
              "text-console-muted transition-colors",
              spring,
              "hover:text-console-text",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
              "disabled:opacity-50",
            )}
            aria-label={visible ? "隐藏密码" : "显示密码"}
            aria-pressed={visible}
            disabled={locked}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? <EyeIcon /> : <EyeOffIcon />}
          </button>
        </div>
        {fieldError.password ? (
          <p className="mt-2 mb-0 text-[13px] leading-[18px] text-console-danger">
            {fieldError.password}
          </p>
        ) : null}
      </div>

      <label className="mt-5 flex min-h-11 w-fit cursor-pointer items-center gap-3 text-[15px] leading-5 text-console-text select-none">
        <input
          type="checkbox"
          className={cn(
            "m-0 grid size-5 shrink-0 cursor-pointer appearance-none place-items-center rounded-[6px]",
            "bg-black/[0.04] shadow-[inset_0_0_0_1px_var(--color-console-hairline)]",
            "checked:bg-console-accent checked:shadow-none",
            "checked:after:mt-[-1px] checked:after:h-[5px] checked:after:w-2.5 checked:after:rotate-[-45deg]",
            'checked:after:border-b-[1.5px] checked:after:border-l-[1.5px] checked:after:border-white checked:after:content-[""]',
            "transition-[background-color,box-shadow]",
            spring,
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
            "dark:bg-white/[0.07]",
          )}
          checked={remember}
          disabled={locked}
          onChange={(event) => setRemember(event.target.checked)}
        />
        <span>记住登录</span>
      </label>

      {succeeded ? (
        <p
          className={cn(
            "mt-6 flex min-h-11 items-center gap-2.5 rounded-console-sm px-3.5 py-2.5 text-[14px] leading-5",
            "bg-[rgba(52,199,89,0.1)] text-[#248a3d] dark:bg-[rgba(48,209,88,0.14)] dark:text-[#30d158]",
          )}
        >
          <CheckIcon />
          <span>登录成功</span>
        </p>
      ) : error ? (
        <p
          className={cn(
            "mt-6 flex min-h-11 items-center gap-2.5 rounded-console-sm px-3.5 py-2.5 text-[14px] leading-5",
            "bg-[rgba(255,59,48,0.08)] text-console-danger",
          )}
          role="alert"
        >
          <AlertIcon />
          <span>{bannerMessage(error)}</span>
        </p>
      ) : null}

      <button
        type="submit"
        className={cn(
          "flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-console-sm border-0",
          "bg-console-accent text-[17px] leading-5 font-semibold text-console-on-accent",
          "transition-[transform,opacity]",
          spring,
          showBanner ? "mt-5" : "mt-6",
          "hover:enabled:opacity-90",
          "active:enabled:scale-[0.98]",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent",
          "disabled:cursor-not-allowed disabled:opacity-40",
          pending && "cursor-wait opacity-80",
          succeeded && "cursor-default opacity-100",
        )}
        disabled={buttonDisabled}
      >
        {succeeded ? (
          <>
            <CheckIcon />
            登录成功
          </>
        ) : pending ? (
          <>
            <SpinnerIcon />
            正在登录…
          </>
        ) : (
          "进入控制台"
        )}
      </button>

      {succeeded ? (
        <div
          className="mt-5 h-0.5 overflow-hidden rounded-full bg-black/[0.04] dark:bg-white/[0.08]"
          aria-hidden
        >
          <span
            ref={progressRef}
            className="block h-full w-0 rounded-full bg-console-accent motion-reduce:w-[62%]"
          />
        </div>
      ) : null}
    </form>
  );
}

function UserIcon() {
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

function LockIcon() {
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

function EyeOffIcon() {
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

function EyeIcon() {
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

function CheckIcon() {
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

function AlertIcon() {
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

function SpinnerIcon() {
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
