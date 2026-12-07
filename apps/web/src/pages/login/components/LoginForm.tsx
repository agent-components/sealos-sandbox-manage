import { useEffect, useRef, useState, type FormEvent } from 'react';
import { cn } from '@/lib/cn';

const REMEMBER_KEY = 'sandbox_login_username';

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

function readRememberedUsername() {
  try {
    return localStorage.getItem(REMEMBER_KEY) ?? '';
  } catch {
    return '';
  }
}

function bannerMessage(error: string) {
  if (error === '用户名或密码错误') return '用户名或密码不正确，请检查后重试';
  return error;
}

const controlInputClass = cn(
  'h-11 w-full rounded-[2px] border-2 border-console-line bg-console-elevated py-0 pr-10 pl-[38px] font-console-mono text-[13px] leading-5 text-console-text outline-none caret-console-accent',
  'placeholder:font-console placeholder:text-console-placeholder',
  'disabled:text-console-text disabled:opacity-100 disabled:[-webkit-text-fill-color:theme(colors.console-text)]',
  'autofill:shadow-[inset_0_0_0_1000px_theme(colors.console-elevated)] autofill:[-webkit-text-fill-color:theme(colors.console-text)] autofill:caret-console-text',
  'group-focus-within:border-console-accent group-focus-within:shadow-[0_0_8px_rgba(62,207,191,0.33)]',
);

const fieldIconClass =
  'pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 fill-none text-console-muted [stroke:currentColor] [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.33] group-focus-within:text-console-accent';

export function LoginForm({ error, pending, succeeded, onSubmit }: LoginFormProps) {
  const [username, setUsername] = useState(readRememberedUsername);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(() => readRememberedUsername().length > 0);
  const [visible, setVisible] = useState(false);
  const [fieldError, setFieldError] = useState<FieldError>({});
  const progressRef = useRef<HTMLSpanElement>(null);

  const incomplete = username.trim() === '' || password === '';
  const invalid = Boolean(fieldError.username || fieldError.password);
  const locked = pending || succeeded;
  const buttonDisabled = locked || (incomplete && !invalid);
  const showBanner = succeeded || Boolean(error);

  useEffect(() => {
    if (!succeeded) return;
    const el = progressRef.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      el.style.width = '62%';
      return;
    }
    el.style.width = '0';
    el.style.transition = 'width 720ms linear';
    const frame = requestAnimationFrame(() => {
      el.style.width = '100%';
    });
    return () => cancelAnimationFrame(frame);
  }, [succeeded]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked) return;

    const name = username.trim();
    const nextError: FieldError = {};
    if (!name) nextError.username = '请输入用户名';
    if (!password) nextError.password = '请输入密码';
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
    <form className="mt-[26px] flex flex-col" onSubmit={handleSubmit} noValidate>
      <div>
        <label htmlFor="login-username" className="mb-2.5 block text-xs leading-4 font-medium text-console-muted">
          用户名
        </label>
        <div className="group relative">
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
                'border-console-danger group-focus-within:border-console-danger group-focus-within:shadow-none',
            )}
            onBlur={() => {
              if (!username.trim()) setFieldError((current) => ({ ...current, username: '请输入用户名' }));
            }}
            onChange={(event) => {
              setUsername(event.target.value);
              if (fieldError.username) setFieldError((current) => ({ ...current, username: undefined }));
            }}
          />
        </div>
        {fieldError.username ? (
          <p className="mt-2 mb-0 text-xs leading-[18px] text-console-danger">{fieldError.username}</p>
        ) : null}
      </div>

      <div className="mt-5">
        <label htmlFor="login-password" className="mb-2.5 block text-xs leading-4 font-medium text-console-muted">
          密码
        </label>
        <div className="group relative">
          <LockIcon />
          <input
            id="login-password"
            name="password"
            type={visible ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="请输入密码"
            value={password}
            disabled={locked}
            aria-invalid={fieldError.password ? true : undefined}
            className={cn(
              controlInputClass,
              fieldError.password &&
                'border-console-danger group-focus-within:border-console-danger group-focus-within:shadow-none',
            )}
            onBlur={() => {
              if (!password) setFieldError((current) => ({ ...current, password: '请输入密码' }));
            }}
            onChange={(event) => {
              setPassword(event.target.value);
              if (fieldError.password) setFieldError((current) => ({ ...current, password: undefined }));
            }}
          />
          <button
            type="button"
            className="absolute top-1/2 right-1.5 grid size-7 translate-y-[-50%] cursor-pointer place-items-center border-0 bg-transparent p-0 text-console-muted hover:text-console-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent [&_svg]:size-4 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:1.33]"
            aria-label={visible ? '隐藏密码' : '显示密码'}
            aria-pressed={visible}
            disabled={locked}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? <EyeIcon /> : <EyeOffIcon />}
          </button>
        </div>
        {fieldError.password ? (
          <p className="mt-2 mb-0 text-xs leading-[18px] text-console-danger">{fieldError.password}</p>
        ) : null}
      </div>

      <label className="mt-5 flex w-fit cursor-pointer items-center gap-2 text-[13px] leading-4 text-console-text select-none">
        <input
          type="checkbox"
          className="m-0 grid size-4 shrink-0 cursor-pointer appearance-none place-items-center rounded-[2px] border-2 border-login-check bg-console-elevated checked:border-console-accent checked:bg-console-accent checked:after:mt-[-1px] checked:after:h-1 checked:after:w-2 checked:after:rotate-[-45deg] checked:after:border-b-[1.5px] checked:after:border-l-[1.5px] checked:after:border-console-bg checked:after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-accent"
          checked={remember}
          disabled={locked}
          onChange={(event) => setRemember(event.target.checked)}
        />
        <span>记住登录</span>
      </label>

      {succeeded ? (
        <p
          className="mt-[23px] flex h-10 items-center gap-2.5 rounded-[2px] border-2 border-console-accent bg-console-faint px-3 text-[13px] leading-5 text-console-accent [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:1.33]"
        >
          <CheckIcon />
          <span>登录成功，正在进入控制台</span>
        </p>
      ) : error ? (
        <p
          className="mt-[23px] flex h-10 items-center gap-2.5 rounded-[2px] border-2 border-console-danger bg-[#3a1e1a] px-3 text-[13px] leading-5 text-console-danger [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:1.33]"
          role="alert"
        >
          <AlertIcon />
          <span>{bannerMessage(error)}</span>
        </p>
      ) : null}

      <button
        type="submit"
        className={cn(
          'flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] border-0 bg-console-accent text-sm leading-5 font-semibold text-console-bg',
          showBanner ? 'mt-5' : 'mt-[23px]',
          '[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round] [&_svg]:[stroke-width:1.33]',
          'hover:enabled:bg-[#62e8d6] hover:enabled:shadow-[0_0_12px_rgba(62,207,191,0.4)]',
          'active:enabled:h-[42px] active:enabled:translate-y-px active:enabled:bg-console-accent active:enabled:opacity-95 active:enabled:shadow-none',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-console-text',
          'disabled:cursor-not-allowed disabled:bg-console-accent-muted disabled:text-[#5a7a76] disabled:shadow-none disabled:transform-none',
          pending && 'cursor-wait gap-2.5 bg-console-accent text-console-bg opacity-80',
          succeeded && 'cursor-default bg-console-accent text-console-bg opacity-100',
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
          '进入控制台'
        )}
      </button>
      {succeeded ? (
        <div className="mt-5 h-0.5 bg-console-line" aria-hidden>
          <span ref={progressRef} className="block h-0.5 w-0 bg-console-accent motion-reduce:w-[62%]" />
        </div>
      ) : null}
    </form>
  );
}

function UserIcon() {
  return (
    <svg className={fieldIconClass} viewBox="0 0 16 16" aria-hidden>
      <path d="M12.67 14V12.67C12.67 11.19 11.47 10 10 10H6C4.53 10 3.33 11.19 3.33 12.67V14" />
      <path d="M5.33 4.67a2.67 2.67 0 1 0 5.34 0 2.67 2.67 0 0 0-5.34 0Z" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg className={fieldIconClass} viewBox="0 0 16 16" aria-hidden>
      <path d="M3.33 7.33H12.67C13.4 7.33 14 7.93 14 8.67V13.33C14 14.07 13.4 14.67 12.67 14.67H3.33C2.6 14.67 2 14.07 2 13.33V8.67C2 7.93 2.6 7.33 3.33 7.33Z" />
      <path d="M4.67 7.33V4.67C4.67 2.83 6.16 1.33 8 1.33C9.84 1.33 11.33 2.83 11.33 4.67V7.33" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <path d="M7.16 3.38C10.35 3 13.4 4.8 14.63 7.77C14.68 7.92 14.68 8.08 14.63 8.23C14.38 8.83 14.06 9.38 13.66 9.89M9.39 9.44C8.6 10.2 7.36 10.19 6.59 9.41C5.81 8.64 5.8 7.4 6.56 6.61" />
      <path d="M11.65 11.67C9.86 12.73 7.7 12.96 5.73 12.3C3.76 11.64 2.17 10.15 1.37 8.23C1.32 8.08 1.32 7.92 1.37 7.77C1.97 6.33 3.01 5.13 4.34 4.34M1.33 1.33L14.67 14.67" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <path d="M1.37 8.23C1.32 8.08 1.32 7.92 1.37 7.77C2.6 4.8 5.1 3 8 3C10.9 3 13.4 4.8 14.63 7.77C14.68 7.92 14.68 8.08 14.63 8.23C13.4 11.2 10.9 13 8 13C5.1 13 2.6 11.2 1.37 8.23Z" />
      <circle cx="8" cy="8" r="2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <path d="M13.33 4L6 11.33L2.67 8" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden>
      <path d="M8 1.33A6.67 6.67 0 1 0 8 14.67A6.67 6.67 0 1 0 8 1.33Z" />
      <path d="M8 5.33V8M8 10.67h.01" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg
      className="size-3.5 animate-spin fill-current stroke-none motion-reduce:animate-none [animation-duration:800ms]"
      viewBox="0 0 14 14"
      aria-hidden
    >
      <path d="M14 7A7 7 0 1 1 8.22.11L7.83 2.31A4.76 4.76 0 1 0 11.76 7Z" />
    </svg>
  );
}