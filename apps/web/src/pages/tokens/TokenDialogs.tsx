import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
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

export type TokenPermissionOption = {
  key: string;
  group: string;
  label: string;
  method: string;
  path: string;
};

function groupPermissions(catalog: TokenPermissionOption[]) {
  const groups: { name: string; items: TokenPermissionOption[] }[] = [];
  for (const item of catalog) {
    const last = groups[groups.length - 1];
    if (!last || last.name !== item.group) {
      groups.push({ name: item.group, items: [item] });
    } else {
      last.items.push(item);
    }
  }
  return groups;
}

function DialogFrame({
  title,
  busy,
  dismissible = true,
  wide = false,
  onDismiss,
  children,
}: {
  title: string;
  busy?: boolean;
  dismissible?: boolean;
  wide?: boolean;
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

  return createPortal(
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/20 p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (dismissible && event.target === event.currentTarget && !busy) onDismiss();
      }}
    >
      <div
        className={cn(
          consoleSurface,
          "flex max-h-[min(760px,calc(100vh-48px))] w-full flex-col gap-5 overflow-auto p-6",
          wide ? "max-w-[640px]" : "max-w-[440px]",
        )}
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
    </div>,
    document.body,
  );
}

function PermissionPicker({
  catalog,
  busy,
  selected,
  error,
  onChange,
}: {
  catalog: TokenPermissionOption[];
  busy: boolean;
  selected: Set<string>;
  error: string;
  onChange: (next: Set<string>) => void;
}) {
  const allRef = useRef<HTMLInputElement>(null);
  const groups = groupPermissions(catalog);
  const allChecked = catalog.length > 0 && catalog.every((item) => selected.has(item.key));
  const someChecked = catalog.some((item) => selected.has(item.key));

  useEffect(() => {
    if (allRef.current) allRef.current.indeterminate = someChecked && !allChecked;
  }, [allChecked, someChecked]);

  function toggle(key: string) {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange(next);
  }

  return (
    <div className="flex min-h-0 flex-col gap-2">
      <span className={tfcLabel}>
        权限
        <span className={tfcRequired}> *</span>
      </span>
      <div className="max-h-[min(420px,calc(100vh-320px))] overflow-auto rounded-console-sm bg-black/[0.04] py-1 dark:bg-white/[0.06]">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3">
          <input
            ref={allRef}
            type="checkbox"
            className="size-4 shrink-0 accent-console-accent"
            checked={allChecked}
            disabled={busy || catalog.length === 0}
            onChange={() => {
              onChange(allChecked ? new Set() : new Set(catalog.map((item) => item.key)));
            }}
          />
          <span className="text-[13px] font-medium text-console-text">全选</span>
        </label>
        {groups.map((group) => (
          <div key={group.name}>
            <div className="px-3 pt-2 pb-1 text-[11px] font-medium text-console-muted">
              {group.name}
            </div>
            {group.items.map((item) => (
              <label
                key={item.key}
                className="flex min-h-11 cursor-pointer items-center gap-3 px-3"
              >
                <input
                  type="checkbox"
                  className="size-4 shrink-0 accent-console-accent"
                  checked={selected.has(item.key)}
                  disabled={busy}
                  onChange={() => toggle(item.key)}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] text-console-text">{item.label}</span>
                  <span className="block truncate font-console-mono text-[11px] text-console-muted">
                    {item.method} {item.path}
                  </span>
                </span>
              </label>
            ))}
          </div>
        ))}
      </div>
      {error ? <span className={tfcError}>{error}</span> : null}
    </div>
  );
}

export function CreateTokenDialog({
  catalog,
  busy,
  onDismiss,
  onSubmit,
}: {
  catalog: TokenPermissionOption[];
  busy: boolean;
  onDismiss: () => void;
  onSubmit: (name: string, permissions: string[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [nameError, setNameError] = useState("");
  const [permissionError, setPermissionError] = useState("");

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <DialogFrame title="创建令牌" busy={busy} wide onDismiss={onDismiss}>
      <form
        className="flex min-h-0 flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const next = name.trim();
          let invalid = false;
          if (!next) {
            setNameError("请输入名称");
            invalid = true;
          } else if (next.length > 64) {
            setNameError("名称过长");
            invalid = true;
          } else {
            setNameError("");
          }
          const permissions = catalog
            .filter((item) => selected.has(item.key))
            .map((item) => item.key);
          if (permissions.length === 0) {
            setPermissionError("请选择权限");
            invalid = true;
          } else {
            setPermissionError("");
          }
          if (!invalid) onSubmit(next, permissions);
        }}
      >
        <label className="flex flex-col gap-2">
          <span className={tfcLabel}>
            名称
            <span className={tfcRequired}> *</span>
          </span>
          <input
            ref={inputRef}
            className={cn(consoleControl, "w-full", nameError && consoleControlInvalid)}
            value={name}
            maxLength={64}
            disabled={busy}
            aria-invalid={nameError ? true : undefined}
            onChange={(event) => {
              setName(event.target.value);
              if (nameError) setNameError("");
            }}
          />
          {nameError ? <span className={tfcError}>{nameError}</span> : null}
        </label>
        <PermissionPicker
          catalog={catalog}
          busy={busy}
          selected={selected}
          error={permissionError}
          onChange={(next) => {
            setSelected(next);
            if (permissionError) setPermissionError("");
          }}
        />
        <div className="flex justify-end gap-2.5">
          <button type="button" className={tfcBtnGhost} disabled={busy} onClick={onDismiss}>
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

export function EditTokenDialog({
  name,
  catalog,
  permissions,
  busy,
  onDismiss,
  onSubmit,
}: {
  name: string;
  catalog: TokenPermissionOption[];
  permissions: string[];
  busy: boolean;
  onDismiss: () => void;
  onSubmit: (permissions: string[]) => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set(permissions));
  const [permissionError, setPermissionError] = useState("");

  return (
    <DialogFrame title={`编辑「${name}」`} busy={busy} wide onDismiss={onDismiss}>
      <form
        className="flex min-h-0 flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const next = catalog.filter((item) => selected.has(item.key)).map((item) => item.key);
          if (next.length === 0) {
            setPermissionError("请选择权限");
            return;
          }
          setPermissionError("");
          onSubmit(next);
        }}
      >
        <PermissionPicker
          catalog={catalog}
          busy={busy}
          selected={selected}
          error={permissionError}
          onChange={(next) => {
            setSelected(next);
            if (permissionError) setPermissionError("");
          }}
        />
        <div className="flex justify-end gap-2.5">
          <button type="button" className={tfcBtnGhost} disabled={busy} onClick={onDismiss}>
            取消
          </button>
          <button type="submit" className={tfcBtnPrimary} disabled={busy}>
            保存
          </button>
        </div>
      </form>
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
