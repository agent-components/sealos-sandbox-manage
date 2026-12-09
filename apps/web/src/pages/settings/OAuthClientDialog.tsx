import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/shared/lib/cn";
import {
  consoleControlChrome,
  consoleControlInvalid,
  consoleSurface,
} from "@/shared/ui/console/control";
import {
  settingsBtnDanger,
  settingsBtnGhost,
  settingsBtnPrimary,
  settingsError,
  settingsField,
  settingsInputInner,
  settingsInputWrap,
  settingsLabel,
  settingsRequired,
  settingsSwitch,
  settingsSwitchRow,
} from "./styles";

export type OAuthScopeGroup = {
  title: string;
  scopes: readonly { scope: string; label: string }[];
};

export type OAuthScopeCatalog = {
  scopes: readonly string[];
  groups: readonly OAuthScopeGroup[];
};

export type OAuthClientRow = {
  id: string;
  clientId: string;
  name: string;
  description: string | null;
  redirectUris: string[];
  allowedScopes: string[];
  isPublic: boolean;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type OAuthClientInput = {
  id?: string;
  clientId: string;
  name: string;
  description: string | null;
  redirectUris: string[];
  allowedScopes: string[];
  isPublic: boolean;
  enabled: boolean;
};

const CLIENT_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.hostname.length > 0
    );
  } catch {
    return false;
  }
}

function textareaClass(invalid: boolean) {
  return cn(
    consoleControlChrome,
    "box-border min-h-[96px] w-full resize-y px-3.5 py-2.5 font-console-mono text-xs leading-[1.55] outline-none focus:bg-white focus:shadow-[var(--shadow-console-focus)] dark:focus:bg-[#2c2c2e] disabled:cursor-not-allowed disabled:opacity-[0.55] placeholder:text-console-placeholder",
    invalid && consoleControlInvalid
  );
}

function DialogFrame({
  title,
  busy,
  onDismiss,
  children,
}: {
  title: string;
  busy?: boolean;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const titleId = useId();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onDismiss();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [busy, onDismiss]);

  return createPortal(
    <div
      className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/40 p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onDismiss();
      }}
    >
      <div
        className={cn(
          consoleSurface,
          "flex max-h-[calc(100vh-96px)] w-full max-w-[560px] flex-col gap-4 overflow-hidden p-6"
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <h2
          id={titleId}
          className="m-0 shrink-0 text-[17px] font-semibold tracking-[-0.02em]"
        >
          {title}
        </h2>
        {children}
      </div>
    </div>,
    document.body
  );
}

function ScopePicker({
  catalog,
  busy,
  selected,
  error,
  onChange,
}: {
  catalog: OAuthScopeCatalog;
  busy: boolean;
  selected: Set<string>;
  error: string;
  onChange: (next: Set<string>) => void;
}) {
  const allRef = useRef<HTMLInputElement>(null);
  const allScopes = useMemo(
    () => catalog.groups.flatMap((group) => group.scopes.map((item) => item.scope)),
    [catalog]
  );
  const allChecked =
    allScopes.length > 0 && allScopes.every((scope) => selected.has(scope));
  const someChecked = allScopes.some((scope) => selected.has(scope));

  useEffect(() => {
    if (allRef.current) allRef.current.indeterminate = someChecked && !allChecked;
  }, [allChecked, someChecked]);

  function toggle(scope: string) {
    const next = new Set(selected);
    if (next.has(scope)) next.delete(scope);
    else next.add(scope);
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-2">
      <span className={settingsLabel}>
        授权范围
        <span className={settingsRequired}> *</span>
      </span>
      <div className="max-h-[240px] overflow-auto rounded-console-sm bg-black/[0.04] py-1 dark:bg-white/[0.06]">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3">
          <input
            ref={allRef}
            type="checkbox"
            className="size-4 shrink-0 accent-console-accent"
            checked={allChecked}
            disabled={busy || allScopes.length === 0}
            onChange={() => {
              onChange(allChecked ? new Set() : new Set(allScopes));
            }}
          />
          <span className="text-[13px] font-medium text-console-text">全选</span>
        </label>
        {catalog.groups.map((group) => (
          <div key={group.title}>
            <div className="px-3 pt-2 pb-1 text-[11px] font-medium text-console-muted">
              {group.title}
            </div>
            {group.scopes.map((item) => (
              <label
                key={item.scope}
                className="flex min-h-11 cursor-pointer items-center gap-3 px-3"
              >
                <input
                  type="checkbox"
                  className="size-4 shrink-0 accent-console-accent"
                  checked={selected.has(item.scope)}
                  disabled={busy}
                  onChange={() => toggle(item.scope)}
                />
                <span className="block text-[13px] text-console-text">{item.label}</span>
              </label>
            ))}
          </div>
        ))}
      </div>
      {error ? <span className={settingsError}>{error}</span> : null}
    </div>
  );
}

export function OAuthClientDialog({
  client,
  catalog,
  busy,
  onDismiss,
  onSubmit,
}: {
  client?: OAuthClientRow;
  catalog: OAuthScopeCatalog;
  busy: boolean;
  onDismiss: () => void;
  onSubmit: (input: OAuthClientInput) => void;
}) {
  const editing = Boolean(client);
  const nameRef = useRef<HTMLInputElement>(null);

  const [clientId, setClientId] = useState(client?.clientId ?? "");
  const [name, setName] = useState(client?.name ?? "");
  const [description, setDescription] = useState(client?.description ?? "");
  const [redirectText, setRedirectText] = useState(
    client?.redirectUris.join("\n") ?? ""
  );
  const [selectedScopes, setSelectedScopes] = useState<Set<string>>(
    () => new Set(client?.allowedScopes ?? [])
  );
  const [enabled, setEnabled] = useState(client?.enabled ?? true);
  const [isPublic, setIsPublic] = useState(client?.isPublic ?? true);

  const [clientIdError, setClientIdError] = useState("");
  const [nameError, setNameError] = useState("");
  const [redirectError, setRedirectError] = useState("");
  const [scopeError, setScopeError] = useState("");

  useEffect(() => {
    nameRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <DialogFrame
      title={editing ? `编辑「${client?.name ?? ""}」` : "新建应用"}
      busy={busy}
      onDismiss={onDismiss}
    >
      <form
        className="min-h-0 flex-1 overflow-y-auto"
        onSubmit={(event) => {
          event.preventDefault();
          let invalid = false;

          const nextClientId = clientId.trim();
          if (!CLIENT_ID_PATTERN.test(nextClientId)) {
            setClientIdError("只能包含字母、数字、点、下划线和短横线，1-64 位");
            invalid = true;
          } else {
            setClientIdError("");
          }

          const nextName = name.trim();
          if (!nextName) {
            setNameError("请输入名称");
            invalid = true;
          } else if (nextName.length > 64) {
            setNameError("名称过长");
            invalid = true;
          } else {
            setNameError("");
          }

          const redirectUris = [
            ...new Set(
              redirectText
                .split(/\n+/)
                .map((item) => item.trim())
                .filter(Boolean)
            ),
          ];
          if (redirectUris.length === 0) {
            setRedirectError("请至少填写一个回调地址");
            invalid = true;
          } else if (!redirectUris.every(isHttpUrl)) {
            setRedirectError("回调地址必须是合法的 http(s) 地址");
            invalid = true;
          } else {
            setRedirectError("");
          }

          const allowedScopes = catalog.scopes.filter((scope) =>
            selectedScopes.has(scope)
          );
          if (allowedScopes.length === 0) {
            setScopeError("请至少选择一个授权范围");
            invalid = true;
          } else {
            setScopeError("");
          }

          if (invalid) return;

          onSubmit({
            id: client?.id,
            clientId: nextClientId,
            name: nextName,
            description: description.trim() || null,
            redirectUris,
            allowedScopes,
            isPublic,
            enabled,
          });
        }}
      >
        <div className="flex flex-col gap-4">
        <label className={settingsField}>
          <span className={settingsLabel}>
            应用名称
            <span className={settingsRequired}> *</span>
          </span>
          <span className={settingsInputWrap(Boolean(nameError))}>
            <input
              ref={nameRef}
              className={settingsInputInner}
              value={name}
              maxLength={64}
              disabled={busy}
              aria-invalid={nameError ? true : undefined}
              placeholder="OPC IDE"
              onChange={(event) => {
                setName(event.target.value);
                if (nameError) setNameError("");
              }}
            />
          </span>
          {nameError ? <span className={settingsError}>{nameError}</span> : null}
        </label>

        <label className={settingsField}>
          <span className={settingsLabel}>
            client_id
            <span className={settingsRequired}> *</span>
          </span>
          <span className={settingsInputWrap(Boolean(clientIdError))}>
            <input
              className={cn(settingsInputInner, "font-console-mono")}
              value={clientId}
              maxLength={64}
              disabled={busy || editing}
              aria-invalid={clientIdError ? true : undefined}
              placeholder="opc-ide"
              onChange={(event) => {
                setClientId(event.target.value);
                if (clientIdError) setClientIdError("");
              }}
            />
          </span>
          {clientIdError ? (
            <span className={settingsError}>{clientIdError}</span>
          ) : null}
        </label>

        <label className={settingsField}>
          <span className={settingsLabel}>描述</span>
          <span className={settingsInputWrap(false)}>
            <input
              className={settingsInputInner}
              value={description}
              maxLength={200}
              disabled={busy}
              placeholder="可选"
              onChange={(event) => setDescription(event.target.value)}
            />
          </span>
        </label>

        <label className={settingsField}>
          <span className={settingsLabel}>
            回调地址
            <span className={settingsRequired}> *</span>
          </span>
          <textarea
            className={textareaClass(Boolean(redirectError))}
            value={redirectText}
            disabled={busy}
            aria-invalid={redirectError ? true : undefined}
            placeholder={"http://127.0.0.1/callback"}
            onChange={(event) => {
              setRedirectText(event.target.value);
              if (redirectError) setRedirectError("");
            }}
          />
          {redirectError ? (
            <span className={settingsError}>{redirectError}</span>
          ) : null}
        </label>

        <ScopePicker
          catalog={catalog}
          busy={busy}
          selected={selectedScopes}
          error={scopeError}
          onChange={(next) => {
            setSelectedScopes(next);
            if (scopeError) setScopeError("");
          }}
        />

        <div className={cn(settingsSwitchRow, "mb-0")}>
          <span>启用该应用</span>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="启用该应用"
            className={settingsSwitch(enabled)}
            disabled={busy}
            onClick={() => setEnabled((value) => !value)}
          />
        </div>

        <div className={cn(settingsSwitchRow, "mb-0")}>
          <span>公开客户端</span>
          <button
            type="button"
            role="switch"
            aria-checked={isPublic}
            aria-label="公开客户端"
            className={settingsSwitch(isPublic)}
            disabled={busy}
            onClick={() => setIsPublic((value) => !value)}
          />
        </div>

        <div className="mt-2 flex justify-end gap-2.5">
          <button type="button" className={settingsBtnGhost} disabled={busy} onClick={onDismiss}>
            取消
          </button>
          <button type="submit" className={settingsBtnPrimary} disabled={busy}>
            {editing ? "保存" : "创建"}
          </button>
        </div>
        </div>
      </form>
    </DialogFrame>
  );
}

export function OAuthClientDeleteDialog({
  client,
  busy,
  onDismiss,
  onConfirm,
}: {
  client: OAuthClientRow;
  busy: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
}) {
  return (
    <DialogFrame title={`删除「${client.name}」`} busy={busy} onDismiss={onDismiss}>
      <p className="m-0 text-[13px] leading-relaxed text-console-muted">
        删除后已签发的令牌会立即失效。
      </p>
      <div className="flex justify-end gap-2.5">
        <button type="button" className={settingsBtnGhost} disabled={busy} onClick={onDismiss}>
          取消
        </button>
        <button type="button" className={settingsBtnDanger} disabled={busy} onClick={onConfirm}>
          删除
        </button>
      </div>
    </DialogFrame>
  );
}
