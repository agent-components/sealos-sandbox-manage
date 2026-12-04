import { useState, type FormEvent } from 'react';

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

export function LoginForm({ error, pending, succeeded, onSubmit }: LoginFormProps) {
  const [username, setUsername] = useState(readRememberedUsername);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(() => readRememberedUsername().length > 0);
  const [visible, setVisible] = useState(false);
  const [fieldError, setFieldError] = useState<FieldError>({});

  const incomplete = username.trim() === '' || password === '';
  const invalid = Boolean(fieldError.username || fieldError.password);
  const locked = pending || succeeded;
  const buttonDisabled = locked || (incomplete && !invalid);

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

  const buttonClass = succeeded ? 'is-success' : pending ? 'is-loading' : undefined;

  return (
    <form className="login-form" onSubmit={handleSubmit} noValidate>
      <div className={fieldError.username ? 'login-field is-invalid' : 'login-field'}>
        <label htmlFor="login-username">用户名</label>
        <div className="login-control">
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
            onBlur={() => {
              if (!username.trim()) setFieldError((current) => ({ ...current, username: '请输入用户名' }));
            }}
            onChange={(event) => {
              setUsername(event.target.value);
              if (fieldError.username) setFieldError((current) => ({ ...current, username: undefined }));
            }}
          />
        </div>
        {fieldError.username ? <p className="login-field-error">{fieldError.username}</p> : null}
      </div>

      <div className={fieldError.password ? 'login-field is-invalid' : 'login-field'}>
        <label htmlFor="login-password">密码</label>
        <div className="login-control">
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
            className="login-visibility"
            aria-label={visible ? '隐藏密码' : '显示密码'}
            aria-pressed={visible}
            disabled={locked}
            onClick={() => setVisible((current) => !current)}
          >
            {visible ? <EyeIcon /> : <EyeOffIcon />}
          </button>
        </div>
        {fieldError.password ? <p className="login-field-error">{fieldError.password}</p> : null}
      </div>

      <label className="login-remember">
        <input
          type="checkbox"
          checked={remember}
          disabled={locked}
          onChange={(event) => setRemember(event.target.checked)}
        />
        <span>记住登录</span>
      </label>

      {succeeded ? (
        <p className="login-banner login-banner-success">
          <CheckIcon />
          <span>登录成功，正在进入控制台</span>
        </p>
      ) : error ? (
        <p className="login-banner login-banner-error" role="alert">
          <AlertIcon />
          <span>{bannerMessage(error)}</span>
        </p>
      ) : null}

      <button type="submit" className={buttonClass ? `login-submit ${buttonClass}` : 'login-submit'} disabled={buttonDisabled}>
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
        <div className="login-progress" aria-hidden>
          <span />
        </div>
      ) : null}
    </form>
  );
}

function UserIcon() {
  return (
    <svg className="login-field-icon" viewBox="0 0 16 16" aria-hidden>
      <path d="M12.67 14V12.67C12.67 11.19 11.47 10 10 10H6C4.53 10 3.33 11.19 3.33 12.67V14" />
      <path d="M5.33 4.67a2.67 2.67 0 1 0 5.34 0 2.67 2.67 0 0 0-5.34 0Z" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg className="login-field-icon" viewBox="0 0 16 16" aria-hidden>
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
    <svg className="login-spinner" viewBox="0 0 14 14" aria-hidden>
      <path d="M14 7A7 7 0 1 1 8.22.11L7.83 2.31A4.76 4.76 0 1 0 11.76 7Z" />
    </svg>
  );
}
