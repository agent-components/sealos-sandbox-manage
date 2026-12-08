import { App as AntdApp } from "antd";
import { useEffect, useId, useState, type FormEvent } from "react";
import { TRPCClientError } from "@trpc/client";
import { trpc } from "@/api/trpc";
import { cn } from "@/shared/lib/cn";
import { consoleSurface } from "@/shared/ui/console/control";
import {
  settingsBtnGhost,
  settingsBtnPrimary,
  settingsError,
  settingsField,
  settingsInputInner,
  settingsInputWrap,
  settingsLabel,
} from "@/pages/settings/styles";

type ChangePasswordDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function ChangePasswordDialog({ open, onClose }: ChangePasswordDialogProps) {
  const { message } = AntdApp.useApp();
  const titleId = useId();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setPending(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pending) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, open, pending]);

  if (!open) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("请填写密码");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("两次输入的新密码不一致");
      return;
    }
    setPending(true);
    setError("");
    try {
      await trpc.auth.changePassword.mutate(
        { currentPassword, newPassword },
        { context: { silent: true } },
      );
      message.success("密码已修改");
      onClose();
    } catch (caught) {
      setError(
        caught instanceof TRPCClientError && caught.message
          ? caught.message
          : "修改失败",
      );
      setPending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/20 p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !pending) onClose();
      }}
    >
      <form
        className={cn(consoleSurface, "flex w-full max-w-[400px] flex-col gap-5 p-6")}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={(event) => void submit(event)}
      >
        <h2
          id={titleId}
          className="m-0 text-[17px] font-semibold tracking-[-0.02em]"
        >
          修改密码
        </h2>
        <label className={settingsField}>
          <span className={settingsLabel}>当前密码</span>
          <span className={settingsInputWrap(false)}>
            <input
              className={settingsInputInner}
              type="password"
              name="current-password"
              autoComplete="current-password"
              value={currentPassword}
              disabled={pending}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </span>
        </label>
        <label className={settingsField}>
          <span className={settingsLabel}>新密码</span>
          <span className={settingsInputWrap(false)}>
            <input
              className={settingsInputInner}
              type="password"
              name="new-password"
              autoComplete="new-password"
              value={newPassword}
              disabled={pending}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </span>
        </label>
        <label className={settingsField}>
          <span className={settingsLabel}>确认新密码</span>
          <span className={settingsInputWrap(false)}>
            <input
              className={settingsInputInner}
              type="password"
              name="confirm-password"
              autoComplete="new-password"
              value={confirmPassword}
              disabled={pending}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </span>
        </label>
        {error ? <p className={settingsError}>{error}</p> : null}
        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            className={settingsBtnGhost}
            disabled={pending}
            onClick={onClose}
          >
            取消
          </button>
          <button type="submit" className={settingsBtnPrimary} disabled={pending}>
            保存
          </button>
        </div>
      </form>
    </div>
  );
}
