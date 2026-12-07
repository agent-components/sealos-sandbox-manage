import { useCallback, useEffect, useRef, useState } from "react";
import { App as AntdApp } from "antd";
import { z } from "zod";
import { trpc } from "@/api/trpc";
import type { CallLogRow } from "@/api/types";
import { formatEnvText, parseEnvText } from "@/domains/env-text";
import { cursorIdeUrl } from "@/domains/sandbox/ide";
import {
  CreateSandboxEnvSchema,
  TagsSchema,
  type Sandbox,
} from "@/domains/sandbox/schema";
import { mergeEnvWithTemplate } from "@/domains/sandbox/sync-from-template";
import {
  buildTemplateApplyDiff,
  draftFromTemplate,
  type TemplateDraft,
} from "@/domains/sandbox/template-apply-diff";
import {
  nearestCpu,
  nearestMemoryGi,
  type ResourceSpec,
} from "@/domains/sealos/resources";
import { TemplateDiffList } from "../TemplateDiffList";
import {
  formatCreatedAt,
  formatRunningDuration,
  formatStorageUsedPercent,
  portsFromSandbox,
  sameEnv,
  samePorts,
  sameTags,
} from "./helpers";
import type { BusyKind, PortDraft, SectionKey } from "./types";

export function useSandboxDetailConsole({
  sandboxId,
  initialSection = "basic",
  onBack,
  onChanged,
}: {
  sandboxId: string;
  initialSection?: SectionKey;
  onBack: () => void;
  onChanged: () => void;
}) {
  const { message, modal } = AntdApp.useApp();
  const [section, setSection] = useState<SectionKey>(initialSection);
  const [sandbox, setSandbox] = useState<Sandbox | null>(null);
  const [desktopOpen, setDesktopOpen] = useState(false);
  const [diskOpen, setDiskOpen] = useState(false);
  const [ideOpening, setIdeOpening] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [callLogs, setCallLogs] = useState<CallLogRow[]>([]);
  const [callLogsTotal, setCallLogsTotal] = useState(0);
  const [callLogsLoading, setCallLogsLoading] = useState(false);
  const [callLogsError, setCallLogsError] = useState("");
  const [selectedCallLogId, setSelectedCallLogId] = useState<string | null>(
    null,
  );
  const [resources, setResources] = useState<ResourceSpec | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [ports, setPorts] = useState<PortDraft[]>([]);
  const [envText, setEnvText] = useState("");
  const [autoShutdown, setAutoShutdown] = useState(false);
  const [idleMinutes, setIdleMinutes] = useState(5);
  const [templateDraft, setTemplateDraft] = useState<TemplateDraft | null>(
    null,
  );
  const [templateName, setTemplateName] = useState("");
  const [templateDescription, setTemplateDescription] = useState("");
  const [logs, setLogs] = useState("");
  const [storageUsedByPath, setStorageUsedByPath] = useState<
    Record<string, { usedBytes: number | null; totalBytes: number | null }>
  >({});
  const [storageUsageLoading, setStorageUsageLoading] = useState(false);
  const [storageUsageHint, setStorageUsageHint] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState<BusyKind>(null);

  const tagsDirtyRef = useRef(false);
  const portsDirtyRef = useRef(false);
  const envDirtyRef = useRef(false);
  const resourcesDirtyRef = useRef(false);
  const idleDirtyRef = useRef(false);
  const applyTemplatePendingRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await trpc.sandboxes.get.query({ id: sandboxId });
      setSandbox(res.sandbox);
      if (!resourcesDirtyRef.current) {
        setResources({
          cpu: nearestCpu(res.sandbox.cpu),
          memoryGi: nearestMemoryGi(res.sandbox.memoryGi),
          diskGi: res.sandbox.diskGi,
        });
      }
      if (!tagsDirtyRef.current) setTags(res.sandbox.tags);
      if (!portsDirtyRef.current) setPorts(portsFromSandbox(res.sandbox.ports));
      if (!envDirtyRef.current)
        setEnvText(formatEnvText(res.sandbox.env ?? []));
      if (!idleDirtyRef.current) {
        setAutoShutdown(res.sandbox.autoShutdown ?? false);
        setIdleMinutes(res.sandbox.idleMinutes ?? 5);
      }
      setError("");
      const templateId = res.sandbox.templateId;
      if (templateId) {
        void trpc.templates.get
          .query({ id: templateId })
          .then((tplRes) => {
            setTemplateName(tplRes.template.name || templateId);
            setTemplateDescription(tplRes.template.description ?? "");
          })
          .catch(() => {
            setTemplateName(templateId);
            setTemplateDescription("");
          });
      } else {
        setTemplateName("");
        setTemplateDescription("");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, [sandboxId]);

  const loadLogs = useCallback(async () => {
    try {
      const res = await trpc.sandboxes.logs.query({
        id: sandboxId,
        tailLines: 200,
      });
      setLogs(res.logs?.trim() || "");
    } catch {
      setLogs("");
    }
  }, [sandboxId]);

  const loadStorageUsage = useCallback(async () => {
    if (!sandbox || sandbox.state !== "running") {
      setStorageUsedByPath({});
      setStorageUsageHint(
        sandbox && sandbox.state !== "running" ? "沙箱运行后可查看占用" : "",
      );
      setStorageUsageLoading(false);
      return;
    }
    setStorageUsageLoading(true);
    try {
      const res = await trpc.sandboxes.storageUsage.query({ id: sandboxId });
      const next: Record<
        string,
        { usedBytes: number | null; totalBytes: number | null }
      > = {};
      for (const item of res.items) {
        next[item.path] = {
          usedBytes: item.usedBytes,
          totalBytes: item.totalBytes,
        };
      }
      setStorageUsedByPath(next);
      setStorageUsageHint(res.detail?.trim() || "");
    } catch (caught) {
      setStorageUsedByPath({});
      setStorageUsageHint(
        caught instanceof Error ? caught.message : "读取占用失败",
      );
    } finally {
      setStorageUsageLoading(false);
    }
  }, [sandbox, sandboxId]);

  useEffect(() => {
    tagsDirtyRef.current = false;
    portsDirtyRef.current = false;
    envDirtyRef.current = false;
    resourcesDirtyRef.current = false;
    idleDirtyRef.current = false;
    applyTemplatePendingRef.current = false;
    setTemplateDraft(null);
    setLoading(true);
    void load();
    void loadLogs();
    const timer = window.setInterval(() => {
      void load();
      void loadLogs();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [load, loadLogs]);

  const loadCallLogs = useCallback(async () => {
    setCallLogsLoading(true);
    try {
      const res = await trpc.callLogs.list.query({
        sandboxId,
        current: 1,
        pageSize: 50,
      });
      setCallLogs(res.list);
      setCallLogsTotal(res.total);
      setCallLogsError("");
    } catch (caught) {
      setCallLogs([]);
      setCallLogsTotal(0);
      setCallLogsError(
        caught instanceof Error ? caught.message : "加载调用日志失败",
      );
    } finally {
      setCallLogsLoading(false);
    }
  }, [sandboxId]);

  useEffect(() => {
    if (section !== "storage") return;
    void loadStorageUsage();
    if (sandbox?.state !== "running") return;
    const timer = window.setInterval(() => {
      void loadStorageUsage();
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [section, sandbox?.state, loadStorageUsage]);

  useEffect(() => {
    if (section !== "callLogs") return;
    void loadCallLogs();
    const timer = window.setInterval(() => {
      void loadCallLogs();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [section, loadCallLogs]);

  useEffect(() => {
    if (sandbox?.state !== "running" || !sandbox.runningStartedAt) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [sandbox?.state, sandbox?.runningStartedAt]);

  const resourceDirty =
    !!sandbox &&
    !!resources &&
    (resources.cpu !== sandbox.cpu ||
      resources.memoryGi !== sandbox.memoryGi ||
      resources.diskGi !== sandbox.diskGi);
  const tagsDirty = !!sandbox && !sameTags(tags, sandbox.tags);
  const portsDirty = !!sandbox && !samePorts(ports, sandbox.ports ?? []);
  const parsedEnvText = parseEnvText(envText);
  const envDirty =
    !!sandbox &&
    (parsedEnvText.ok
      ? !sameEnv(parsedEnvText.env, sandbox.env ?? [])
      : envText.trim() !== formatEnvText(sandbox.env ?? []).trim());
  const idleDirty =
    !!sandbox &&
    (autoShutdown !== (sandbox.autoShutdown ?? false) ||
      idleMinutes !== (sandbox.idleMinutes ?? 5));
  const applyTemplatePending = templateDraft !== null;
  const dirty =
    resourceDirty ||
    tagsDirty ||
    portsDirty ||
    envDirty ||
    idleDirty ||
    applyTemplatePending;

  const view = sandbox
    ? {
        image: templateDraft?.image ?? sandbox.image,
        imageRegistry: templateDraft
          ? templateDraft.imageRegistry
          : sandbox.imageRegistry,
        launchCommand: templateDraft?.launchCommand ?? sandbox.launchCommand,
        storage: templateDraft?.storage ?? sandbox.storage ?? [],
        configMap: templateDraft?.configMap ?? sandbox.configMap ?? [],
      }
    : null;

  async function save() {
    if (!resources || !sandbox) return;
    const parsedTags = TagsSchema.safeParse(tags);
    if (!parsedTags.success) {
      setSection("basic");
      setFormError(parsedTags.error.issues[0]?.message ?? "标签无效");
      return;
    }
    const parsedText = parseEnvText(envText);
    if (!parsedText.ok) {
      setSection("env");
      setFormError(parsedText.error);
      return;
    }
    const parsedEnv = z.array(CreateSandboxEnvSchema).safeParse(parsedText.env);
    if (!parsedEnv.success) {
      setSection("env");
      setFormError(parsedEnv.error.issues[0]?.message ?? "环境变量无效");
      return;
    }
    if (!ports.length) {
      setSection("network");
      setFormError("至少配置一个网络端口");
      return;
    }
    const applyTemplate = applyTemplatePendingRef.current;
    if (
      !applyTemplate &&
      !resourceDirty &&
      !tagsDirty &&
      !portsDirty &&
      !envDirty &&
      !idleDirty
    ) {
      return;
    }

    setBusy("update");
    setFormError("");
    try {
      const portPayload = ports.map((port) => ({
        number: port.number,
        protocol: (port.protocol || "http") as
          | "http"
          | "grpc"
          | "ws"
          | "tcp"
          | "udp"
          | "sctp",
        isPublic: port.isPublic ?? true,
      }));
      await trpc.sandboxes.update.mutate({
        id: sandboxId,
        patch: {
          ...(applyTemplate || resourceDirty ? resources : {}),
          ...(applyTemplate || envDirty ? { env: parsedEnv.data } : {}),
          ...(applyTemplate || portsDirty ? { ports: portPayload } : {}),
          ...(tagsDirty ? { tags: parsedTags.data } : {}),
          ...(idleDirty ? { autoShutdown, idleMinutes } : {}),
          ...(applyTemplate ? { applyTemplate: true } : {}),
        },
      });
      tagsDirtyRef.current = false;
      portsDirtyRef.current = false;
      envDirtyRef.current = false;
      resourcesDirtyRef.current = false;
      idleDirtyRef.current = false;
      applyTemplatePendingRef.current = false;
      setTemplateDraft(null);
      await load();
      onChanged();
      message.success(applyTemplate ? "已保存并同步到 Sealos" : "已保存");
    } catch (caught) {
      const text = caught instanceof Error ? caught.message : "保存失败";
      setFormError(text);
      message.error(text);
    } finally {
      setBusy(null);
    }
  }

  async function syncFromTemplate() {
    if (!sandbox?.templateId || !resources || !view) {
      message.warning("该沙箱未关联模板");
      return;
    }
    const templateId = sandbox.templateId;
    const templateLabel = templateName || templateId;
    setBusy("sync");
    setFormError("");
    try {
      const res = await trpc.templates.get.query({ id: templateId });
      const template = res.template;
      const nextDraft = draftFromTemplate(template, resources.diskGi);
      const currentEnv = parseEnvText(envText);
      if (!currentEnv.ok) {
        setSection("env");
        setFormError(currentEnv.error);
        message.error(currentEnv.error);
        return;
      }
      const nextEnv = mergeEnvWithTemplate(currentEnv.env, template.env);
      const nextIdle = {
        autoShutdown: template.autoShutdown ?? false,
        idleMinutes: template.idleMinutes ?? 5,
      };
      const diffs = buildTemplateApplyDiff({
        current: {
          image: view.image,
          imageRegistry: view.imageRegistry,
          launchCommand: view.launchCommand,
          ports: ports.map(({ key: _key, ...port }) => port),
          storage: view.storage,
          configMap: view.configMap,
          env: currentEnv.env,
          idle: { autoShutdown, idleMinutes },
        },
        nextDraft,
        nextEnv,
        nextIdle,
      });
      if (diffs.length === 0) {
        message.info("与最新模板一致，无需应用");
        return;
      }
      modal.confirm({
        title: "应用最新模板？",
        width: 560,
        content: (
          <div>
            <p style={{ marginBottom: 8 }}>
              模板「{templateLabel}」与当前配置有 {diffs.length}{" "}
              处差异。确认后写入表单，点击「保存」才会同步到 Sealos。CPU / 内存
              / 磁盘 / 实例数保持不变。
            </p>
            <TemplateDiffList items={diffs} />
          </div>
        ),
        okText: "应用到表单",
        cancelText: "取消",
        onOk: () => {
          envDirtyRef.current = true;
          idleDirtyRef.current = true;
          portsDirtyRef.current = true;
          applyTemplatePendingRef.current = true;
          setEnvText(formatEnvText(nextEnv));
          setAutoShutdown(nextIdle.autoShutdown);
          setIdleMinutes(nextIdle.idleMinutes);
          setPorts(portsFromSandbox(nextDraft.ports));
          setTemplateDraft(nextDraft);
          message.success("已应用到表单，请点击保存以同步到 Sealos");
        },
      });
    } catch (caught) {
      const text = caught instanceof Error ? caught.message : "加载模板失败";
      setFormError(text);
      message.error(text);
    } finally {
      setBusy(null);
    }
  }

  async function stopSandbox() {
    setBusy("stop");
    try {
      await trpc.sandboxes.stop.mutate({ id: sandboxId });
      message.success("已停止");
      await load();
      onChanged();
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : "停止失败");
    } finally {
      setBusy(null);
    }
  }

  async function resumeSandbox() {
    setBusy("resume");
    try {
      await trpc.sandboxes.resume.mutate({ id: sandboxId });
      message.success("已启动");
      await load();
      onChanged();
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : "启动失败");
    } finally {
      setBusy(null);
    }
  }

  async function openIde() {
    if (!sandbox) return;
    setIdeOpening(true);
    try {
      let workdir = "/";
      try {
        const cmd = await trpc.sandboxes.runCommand.mutate({
          id: sandboxId,
          body: { command: "pwd" },
        });
        if (cmd.ok) {
          const line = cmd.stdout.trim().split(/\r?\n/).filter(Boolean).at(-1);
          if (line) workdir = line;
        }
      } catch {
        // pwd 失败则退回 /
      }
      const result = cursorIdeUrl(sandbox, workdir);
      if (!result.ok) {
        message.error(result.error);
        return;
      }
      window.location.href = result.url;
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : "打开 IDE 失败");
    } finally {
      setIdeOpening(false);
    }
  }

  function confirmDelete() {
    modal.confirm({
      title: "回收沙箱？",
      content: "回收后不可恢复，请确认。",
      okText: "回收",
      okButtonProps: { danger: true },
      cancelText: "取消",
      onOk: async () => {
        setBusy("delete");
        try {
          await trpc.sandboxes.delete.mutate({ id: sandboxId });
          message.success("已回收");
          onChanged();
          onBack();
        } catch (caught) {
          message.error(caught instanceof Error ? caught.message : "回收失败");
          throw caught;
        } finally {
          setBusy(null);
        }
      },
    });
  }

  return {
    sandboxId,
    section,
    setSection,
    sandbox,
    desktopOpen,
    setDesktopOpen,
    diskOpen,
    setDiskOpen,
    ideOpening,
    nowMs,
    callLogs,
    callLogsTotal,
    callLogsLoading,
    callLogsError,
    selectedCallLogId,
    setSelectedCallLogId,
    resources,
    setResources,
    tags,
    setTags,
    ports,
    setPorts,
    envText,
    setEnvText,
    autoShutdown,
    setAutoShutdown,
    idleMinutes,
    setIdleMinutes,
    templateName,
    templateDescription,
    logs,
    storageUsedByPath,
    storageUsageLoading,
    storageUsageHint,
    loading,
    error,
    formError,
    setFormError,
    busy,
    tagsDirtyRef,
    portsDirtyRef,
    envDirtyRef,
    resourcesDirtyRef,
    idleDirtyRef,
    applyTemplatePending,
    dirty,
    view,
    save,
    syncFromTemplate,
    stopSandbox,
    resumeSandbox,
    openIde,
    confirmDelete,
  };
}

export {
  formatCreatedAt,
  formatRunningDuration,
  formatStorageUsedPercent,
};