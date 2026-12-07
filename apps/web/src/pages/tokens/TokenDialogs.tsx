import { App } from "antd";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import {
  consoleControl,
  consoleControlInvalid,
  consoleSurface,
} from "@/shared/ui/console/control";
import {
  tfcBtnGhost,
  tfcBtnPrimary,
  tfcError,
  tfcLabel,
  tfcRequired,
} from "@/shared/ui/console/form-styles";

function DialogFrame({
  title,
  busy,
  dismissible = true,
  onDismiss,
  children,
}: {
  title: string;
  busy?: boolean;
  dismissible?: boolean;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const titleId = useId();

  useEffect(() => {
    if (!dismissible) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onDismiss();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [busy, dismissible, onDismiss]);

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/20 p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (dismissible && event.target === event.currentTarget && !busy) onDismiss();
      }}
    >
      <div
        className={cn(consoleSurface, "flex w-full max-w-[440px] flex-col gap-5 p-6")}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2
          id={titleId}
          className="m-0 text-[17px] font-semibold tracking-[-0.02em]"
        >
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

export function CreateTokenDialog({
  busy,
  onDismiss,
  onSubmit,
}: {
  busy: boolean;
  onDismiss: () => void;
  onSubmit: (name: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <DialogFrame title="创建令牌" busy={busy} onDismiss={onDismiss}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const next = name.trim();
          if (!next) {
            setError("请输入名称");
            return;
          }
          if (next.length > 64) {
            setError("名称过长");
            return;
          }
          setError("");
          onSubmit(next);
        }}
      >
        <label className="flex flex-col gap-2">
          <span className={tfcLabel}>
            名称
            <span className={tfcRequired}> *</span>
          </span>
          <input
            ref={inputRef}
            className={cn(consoleControl, "w-full", error && consoleControlInvalid)}
            value={name}
            maxLength={64}
            disabled={busy}
            aria-invalid={error ? true : undefined}
            onChange={(event) => {
              setName(event.target.value);
              if (error) setError("");
            }}
          />
          {error ? <span className={tfcError}>{error}</span> : null}
        </label>
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            className={tfcBtnGhost}
            disabled={busy}
            onClick={onDismiss}
          >
            取消
          </button>
          <button type="submit" className={tfcBtnPrimary} disabled={busy}>
            创建
          </button>
        </div>
      </form>
    </DialogFrame>
  );
}

export function CreatedTokenDialog({
  token,
  onDismiss,
}: {
  token: string;
  onDismiss: () => void;
}) {
  const { message } = App.useApp();

  return (
    <DialogFrame title="令牌" dismissible={false} onDismiss={onDismiss}>
      <p className="m-0 break-all rounded-console-sm bg-black/[0.04] px-3.5 py-3 font-console-mono text-[13px] leading-6 text-console-text select-all dark:bg-white/[0.08]">
        {token}
      </p>
      <div className="flex justify-end gap-2.5">
        <button type="button" className={tfcBtnGhost} onClick={onDismiss}>
          关闭
        </button>
        <button
          type="button"
          className={tfcBtnPrimary}
          onClick={() => {
            void navigator.clipboard.writeText(token).then(
              () => message.success("已复制"),
              () => message.error("复制失败"),
            );
          }}
        >
          复制
        </button>
      </div>
    </DialogFrame>
  );
}

export function DeleteTokenDialog({
  name,
  busy,
  onDismiss,
  onConfirm,
}: {
  name: string;
  busy: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
}) {
  return (
    <DialogFrame title={`删除「${name}」`} busy={busy} onDismiss={onDismiss}>
      <div className="flex justify-end gap-2.5">
        <button
          type="button"
          className={tfcBtnGhost}
          disabled={busy}
          onClick={onDismiss}
        >
          取消
        </button>
        <button
          type="button"
          className="inline-flex min-h-11 cursor-pointer items-center rounded-console-sm border-0 bg-console-danger px-4 text-[13px] font-semibold leading-none text-white outline-none hover:enabled:opacity-90 disabled:cursor-not-allowed disabled:opacity-[0.55]"
          disabled={busy}
          onClick={onConfirm}
        >
          删除
        </button>
      </div>
    </DialogFrame>
  );
}
