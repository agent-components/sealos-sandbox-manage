import { useCallback, useEffect, useRef, useState } from 'react';
import { App as AntdApp } from 'antd';
import { z } from 'zod';
import { ConsoleSelect } from '@/components/console/ConsoleSelect';
import { ConsoleTagInput } from '@/components/console/ConsoleTagInput';
import { trpc } from '@/api/trpc';
import { formatEnvText, parseEnvText } from '@/modules/env-text';
import {
  CreateSandboxEnvSchema,
  TagsSchema,
  type Sandbox,
  type SandboxEnv,
  type SandboxPort,
} from '@/modules/sandbox/schema';
import { mergeEnvWithTemplate } from '@/modules/sandbox/sync-from-template';
import {
  buildTemplateApplyDiff,
  draftFromTemplate,
  normalizeEnv,
  type TemplateDraft,
} from '@/modules/sandbox/template-apply-diff';
import {
  CPU_OPTIONS,
  MEMORY_OPTIONS,
  nearestCpu,
  nearestMemoryGi,
  type ResourceSpec,
} from '@/modules/sealos/resources';
import { TemplateDiffList } from './TemplateDiffList';
import { SandboxStatusPill } from './SandboxStatusPill';
import { SandboxDesktopModal } from './SandboxDesktopModal';
import { SandboxDiskUsageModal } from './SandboxDiskUsageModal';
import { CallLogDetailDrawer } from '@/pages/call-logs/components/CallLogDetailDrawer';
import { cursorIdeUrl } from '@/modules/sandbox/ide';
import { operationLabel } from '@/modules/operations';
import type { CallLogRow } from '@/modules/api/types';
import { formatDuration, formatTime } from '@/pages/call-logs/types';
import { cn } from '@/lib/cn';

const sdcRoot = 'flex min-h-full flex-col gap-5 text-console-text';
const sdcBack =
  'h-9 shrink-0 cursor-pointer rounded-[2px] border border-console-line bg-console-panel px-4 text-[13px] font-medium text-console-text hover:border-console-muted';
const sdcBtn =
  'h-9 cursor-pointer rounded-[2px] px-4 text-[13px] font-medium leading-none disabled:cursor-not-allowed disabled:opacity-55';
const sdcBtnGhost = cn(
  sdcBtn,
  'border border-console-line bg-console-panel text-console-text hover:border-console-muted',
);
const sdcBtnPrimary = cn(
  sdcBtn,
  'border-0 bg-console-accent font-semibold text-console-bg hover:brightness-105',
);
const sdcBtnDanger = cn(
  sdcBtn,
  'border border-console-danger bg-console-panel text-console-danger hover:bg-[rgba(224,112,90,0.08)]',
);
const sdcNavItem = (active: boolean) =>
  cn(
    'relative mx-1 flex h-9 cursor-pointer items-center rounded-[2px] border-0 bg-transparent px-3 text-left text-[13px] text-console-muted hover:text-console-text max-[960px]:m-0',
    active &&
      'bg-console-panel font-medium text-console-text before:absolute before:top-2 before:left-0 before:h-5 before:w-0.5 before:bg-console-accent before:content-[""] max-[960px]:before:hidden',
  );
const consoleFieldInput = cn(
  'box-border w-full rounded-[2px] border border-console-line bg-console-panel px-3 font-console-mono text-[13px] text-console-text outline-none placeholder:font-console placeholder:text-console-placeholder focus:border-console-accent disabled:cursor-not-allowed disabled:opacity-70',
);
const consoleTextarea = cn(
  consoleFieldInput,
  'min-h-[120px] resize-y py-2.5 leading-normal',
);
const consoleSwitch = (on: boolean) =>
  cn(
    'relative box-border h-6 w-11 shrink-0 cursor-pointer rounded-xl border-2 border-console-placeholder bg-console-line p-0 transition-[background,border-color] duration-150 ease-in-out after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-[0_1px_3px_rgba(0,0,0,0.45)] after:transition-transform after:duration-150 after:ease-in-out after:content-[""]',
    on && 'border-console-accent bg-console-accent after:translate-x-5',
  );
const sdcTableHead = 'flex h-9 items-center gap-3 px-3 text-[11px] text-console-muted';
const sdcTableRow =
  'grid min-h-11 items-center gap-3 border-b border-console-line px-3 text-[13px] text-console-text last:border-b-0';

const SECTIONS = [
  { key: 'basic', label: '基本信息' },
  { key: 'image', label: '镜像配置' },
  { key: 'command', label: '运行命令' },
  { key: 'resources', label: '资源配置' },
  { key: 'network', label: '网络配置' },
  { key: 'storage', label: '目录映射' },
  { key: 'configMap', label: '文件映射' },
  { key: 'env', label: '环境变量' },
  { key: 'callLogs', label: '调用日志' },
  { key: 'diagnose', label: '排查工具' },
] as const;

const PORT_PROTOCOLS = [
  { value: 'http', label: 'HTTP' },
  { value: 'grpc', label: 'GRPC' },
  { value: 'ws', label: 'WS' },
  { value: 'tcp', label: 'TCP' },
  { value: 'udp', label: 'UDP' },
  { value: 'sctp', label: 'SCTP' },
] as const;

type SectionKey = (typeof SECTIONS)[number]['key'];
type BusyKind = 'stop' | 'resume' | 'delete' | 'update' | 'sync' | null;
type PortDraft = SandboxPort & { key: string };

function sameTags(left: string[], right: string[]) {
  if (left.length !== right.length) return false;
  return left.every((tag, index) => tag === right[index]);
}

function sameEnv(left: SandboxEnv[], right: SandboxEnv[]) {
  const a = normalizeEnv(left);
  const b = normalizeEnv(right);
  if (a.length !== b.length) return false;
  return a.every(
    (item, index) =>
      item.name === b[index]?.name && item.value === b[index]?.value,
  );
}

function samePorts(left: PortDraft[], right: SandboxPort[]) {
  if (left.length !== right.length) return false;
  return left.every((port, index) => {
    const other = right[index];
    return (
      !!other &&
      port.number === other.number &&
      (port.protocol || 'http') === (other.protocol || 'http') &&
      Boolean(port.isPublic) === Boolean(other.isPublic)
    );
  });
}

function portsFromSandbox(ports: SandboxPort[] | undefined): PortDraft[] {
  const list = ports?.length
    ? ports
    : [{ number: 80, protocol: 'http' as const, isPublic: true, publicAddress: null, privateAddress: null }];
  return list.map((port, index) => ({
    ...port,
    protocol: port.protocol || 'http',
    isPublic: port.isPublic ?? true,
    publicAddress: port.publicAddress ?? null,
    privateAddress: port.privateAddress ?? null,
    key: `port-${index}-${port.number}`,
  }));
}

function formatCreatedAt(value?: string) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${month}月${day}日 ${hh}:${mm}`;
}

function formatRunningDuration(startedAt?: string | null, nowMs = Date.now()) {
  if (!startedAt) return '—';
  const start = Date.parse(startedAt);
  if (!Number.isFinite(start)) return '—';
  const totalSec = Math.max(0, Math.floor((nowMs - start) / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (hours > 0) return `${hours}小时${minutes}分`;
  if (minutes > 0) return `${minutes}分${seconds}秒`;
  return `${seconds}秒`;
}

function formatStorageUsedPercent(
  usedBytes: number | null | undefined,
  totalBytes: number | null | undefined,
) {
  if (
    usedBytes == null ||
    totalBytes == null ||
    !Number.isFinite(usedBytes) ||
    !Number.isFinite(totalBytes) ||
    usedBytes < 0 ||
    totalBytes <= 0
  ) {
    return '—';
  }
  const percent = (usedBytes / totalBytes) * 100;
  if (percent > 0 && percent < 0.1) return '<0.1%';
  return `${percent.toFixed(percent >= 10 ? 0 : 1)}%`;
}

export function SandboxDetailConsole({
  sandboxId,
  initialSection = 'basic',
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
  const [callLogsError, setCallLogsError] = useState('');
  const [selectedCallLogId, setSelectedCallLogId] = useState<string | null>(null);
  const [resources, setResources] = useState<ResourceSpec | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [ports, setPorts] = useState<PortDraft[]>([]);
  const [envText, setEnvText] = useState('');
  const [autoShutdown, setAutoShutdown] = useState(false);
  const [idleMinutes, setIdleMinutes] = useState(5);
  const [templateDraft, setTemplateDraft] = useState<TemplateDraft | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [logs, setLogs] = useState('');
  const [storageUsedByPath, setStorageUsedByPath] = useState<
    Record<string, { usedBytes: number | null; totalBytes: number | null }>
  >({});
  const [storageUsageLoading, setStorageUsageLoading] = useState(false);
  const [storageUsageHint, setStorageUsageHint] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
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
      if (!envDirtyRef.current) setEnvText(formatEnvText(res.sandbox.env ?? []));
      if (!idleDirtyRef.current) {
        setAutoShutdown(res.sandbox.autoShutdown ?? false);
        setIdleMinutes(res.sandbox.idleMinutes ?? 5);
      }
      setError('');
      const templateId = res.sandbox.templateId;
      if (templateId) {
        void trpc.templates.get
          .query({ id: templateId })
          .then((tplRes) => {
            setTemplateName(tplRes.template.name || templateId);
            setTemplateDescription(tplRes.template.description ?? '');
          })
          .catch(() => {
            setTemplateName(templateId);
            setTemplateDescription('');
          });
      } else {
        setTemplateName('');
        setTemplateDescription('');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : '加载失败');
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
      setLogs(res.logs?.trim() || '');
    } catch {
      setLogs('');
    }
  }, [sandboxId]);

  const loadStorageUsage = useCallback(async () => {
    if (!sandbox || sandbox.state !== 'running') {
      setStorageUsedByPath({});
      setStorageUsageHint(
        sandbox && sandbox.state !== 'running' ? '沙箱运行后可查看占用' : '',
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
      setStorageUsageHint(res.detail?.trim() || '');
    } catch (caught) {
      setStorageUsedByPath({});
      setStorageUsageHint(
        caught instanceof Error ? caught.message : '读取占用失败',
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
      setCallLogsError('');
    } catch (caught) {
      setCallLogs([]);
      setCallLogsTotal(0);
      setCallLogsError(caught instanceof Error ? caught.message : '加载调用日志失败');
    } finally {
      setCallLogsLoading(false);
    }
  }, [sandboxId]);

  useEffect(() => {
    if (section !== 'storage') return;
    void loadStorageUsage();
    if (sandbox?.state !== 'running') return;
    const timer = window.setInterval(() => {
      void loadStorageUsage();
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [section, sandbox?.state, loadStorageUsage]);

  useEffect(() => {
    if (section !== 'callLogs') return;
    void loadCallLogs();
    const timer = window.setInterval(() => {
      void loadCallLogs();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [section, loadCallLogs]);

  useEffect(() => {
    if (sandbox?.state !== 'running' || !sandbox.runningStartedAt) return;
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
      setSection('basic');
      setFormError(parsedTags.error.issues[0]?.message ?? '标签无效');
      return;
    }
    const parsedText = parseEnvText(envText);
    if (!parsedText.ok) {
      setSection('env');
      setFormError(parsedText.error);
      return;
    }
    const parsedEnv = z.array(CreateSandboxEnvSchema).safeParse(parsedText.env);
    if (!parsedEnv.success) {
      setSection('env');
      setFormError(parsedEnv.error.issues[0]?.message ?? '环境变量无效');
      return;
    }
    if (!ports.length) {
      setSection('network');
      setFormError('至少配置一个网络端口');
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

    setBusy('update');
    setFormError('');
    try {
      const portPayload = ports.map((port) => ({
        number: port.number,
        protocol: (port.protocol || 'http') as
          | 'http'
          | 'grpc'
          | 'ws'
          | 'tcp'
          | 'udp'
          | 'sctp',
        isPublic: port.isPublic ?? true,
      }));
      await trpc.sandboxes.update.mutate({
        id: sandboxId,
        patch: {
          ...(applyTemplate || resourceDirty ? resources : {}),
          ...(applyTemplate || envDirty ? { env: parsedEnv.data } : {}),
          ...(applyTemplate || portsDirty ? { ports: portPayload } : {}),
          ...(tagsDirty ? { tags: parsedTags.data } : {}),
          ...(idleDirty
            ? { autoShutdown, idleMinutes }
            : {}),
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
      message.success(applyTemplate ? '已保存并同步到 Sealos' : '已保存');
    } catch (caught) {
      const text = caught instanceof Error ? caught.message : '保存失败';
      setFormError(text);
      message.error(text);
    } finally {
      setBusy(null);
    }
  }

  async function syncFromTemplate() {
    if (!sandbox?.templateId || !resources || !view) {
      message.warning('该沙箱未关联模板');
      return;
    }
    const templateId = sandbox.templateId;
    const templateLabel = templateName || templateId;
    setBusy('sync');
    setFormError('');
    try {
      const res = await trpc.templates.get.query({ id: templateId });
      const template = res.template;
      const nextDraft = draftFromTemplate(template, resources.diskGi);
      const currentEnv = parseEnvText(envText);
      if (!currentEnv.ok) {
        setSection('env');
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
        message.info('与最新模板一致，无需应用');
        return;
      }
      modal.confirm({
        title: '应用最新模板？',
        width: 560,
        content: (
          <div>
            <p style={{ marginBottom: 8 }}>
              模板「{templateLabel}」与当前配置有 {diffs.length} 处差异。确认后写入表单，点击「保存」才会同步到
              Sealos。CPU / 内存 / 磁盘 / 实例数保持不变。
            </p>
            <TemplateDiffList items={diffs} />
          </div>
        ),
        okText: '应用到表单',
        cancelText: '取消',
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
          message.success('已应用到表单，请点击保存以同步到 Sealos');
        },
      });
    } catch (caught) {
      const text = caught instanceof Error ? caught.message : '加载模板失败';
      setFormError(text);
      message.error(text);
    } finally {
      setBusy(null);
    }
  }

  async function stopSandbox() {
    setBusy('stop');
    try {
      await trpc.sandboxes.stop.mutate({ id: sandboxId });
      message.success('已停止');
      await load();
      onChanged();
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '停止失败');
    } finally {
      setBusy(null);
    }
  }

  async function resumeSandbox() {
    setBusy('resume');
    try {
      await trpc.sandboxes.resume.mutate({ id: sandboxId });
      message.success('已启动');
      await load();
      onChanged();
    } catch (caught) {
      message.error(caught instanceof Error ? caught.message : '启动失败');
    } finally {
      setBusy(null);
    }
  }

  async function openIde() {
    if (!sandbox) return;
    setIdeOpening(true);
    try {
      let workdir = '/';
      try {
        const cmd = await trpc.sandboxes.runCommand.mutate({
          id: sandboxId,
          body: { command: 'pwd' },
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
      message.error(caught instanceof Error ? caught.message : '打开 IDE 失败');
    } finally {
      setIdeOpening(false);
    }
  }

  function confirmDelete() {
    modal.confirm({
      title: '回收沙箱？',
      content: '回收后不可恢复，请确认。',
      okText: '回收',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: async () => {
        setBusy('delete');
        try {
          await trpc.sandboxes.delete.mutate({ id: sandboxId });
          message.success('已回收');
          onChanged();
          onBack();
        } catch (caught) {
          message.error(caught instanceof Error ? caught.message : '回收失败');
          throw caught;
        } finally {
          setBusy(null);
        }
      },
    });
  }

  if (loading && !sandbox) {
    return <div className="sandbox-detail-console-loading">加载中…</div>;
  }

  if (error && !sandbox) {
    return (
      <div className="sandbox-detail-console">
        <header className="sandbox-detail-console-header">
          <div className="sandbox-detail-console-header-copy">
            <h1>沙箱详情</h1>
            <p className="sandbox-detail-console-error">{error}</p>
          </div>
          <button type="button" className="sandbox-detail-console-back" onClick={onBack}>
            返回
          </button>
        </header>
      </div>
    );
  }

  if (!sandbox || !resources || !view) return null;

  const title = sandbox.name?.trim() || sandbox.id;
  const canStop = sandbox.state === 'running' || sandbox.state === 'starting';
  const canResume = sandbox.state === 'stopped' || sandbox.state === 'error';
  const canUseDiagnose = sandbox.state === 'running';
  const saving = busy === 'update';
  const actionsDisabled = busy !== null;

  return (
    <div className="sandbox-detail-console">
      <header className="sandbox-detail-console-header">
        <div className="sandbox-detail-console-header-copy">
          <h1>沙箱详情</h1>
          <p>查看并编辑配置、输出，并执行停止、启动或回收。</p>
        </div>
        <button type="button" className="sandbox-detail-console-back" onClick={onBack}>
          返回列表
        </button>
      </header>

      <div className="sandbox-detail-console-body">
        <nav className="sandbox-detail-console-nav" aria-label="沙箱详情分区">
          {SECTIONS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`sandbox-detail-console-nav-item${section === item.key ? ' is-active' : ''}`}
              onClick={() => setSection(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sandbox-detail-console-panel">
          {formError ? (
            <div className="sandbox-detail-console-form-error">{formError}</div>
          ) : null}

          <div className="sandbox-detail-console-title-row">
            <div className="sandbox-detail-console-title">
              <div className="sandbox-detail-console-name-row">
                <span className="sandbox-detail-console-name">{title}</span>
                <SandboxStatusPill state={sandbox.state} />
              </div>
              <div className="sandbox-detail-console-id">{sandbox.id}</div>
            </div>
            <div className="sandbox-detail-console-actions">
              {sandbox.templateId ? (
                <button
                  type="button"
                  className="sandbox-detail-console-btn sandbox-detail-console-btn-ghost"
                  disabled={actionsDisabled}
                  onClick={() => void syncFromTemplate()}
                >
                  {busy === 'sync' ? '同步中…' : '应用最新模板'}
                </button>
              ) : null}
              {canStop ? (
                <button
                  type="button"
                  className="sandbox-detail-console-btn sandbox-detail-console-btn-ghost"
                  disabled={actionsDisabled}
                  onClick={() => void stopSandbox()}
                >
                  {busy === 'stop' ? '停止中…' : '停止'}
                </button>
              ) : null}
              {canResume ? (
                <button
                  type="button"
                  className={`sandbox-detail-console-btn ${dirty
                    ? 'sandbox-detail-console-btn-ghost'
                    : 'sandbox-detail-console-btn-primary'
                    }`}
                  disabled={actionsDisabled}
                  onClick={() => void resumeSandbox()}
                >
                  {busy === 'resume' ? '启动中…' : '启动'}
                </button>
              ) : null}
              {dirty ? (
                <button
                  type="button"
                  className="sandbox-detail-console-btn sandbox-detail-console-btn-primary"
                  disabled={actionsDisabled}
                  onClick={() => void save()}
                >
                  {saving ? '保存中…' : '保存'}
                </button>
              ) : null}
              <button
                type="button"
                className="sandbox-detail-console-btn sandbox-detail-console-btn-danger"
                disabled={actionsDisabled}
                onClick={confirmDelete}
              >
                回收
              </button>
            </div>
          </div>

          {section === 'basic' ? (
            <>
              <div className="sandbox-detail-console-meta">
                <div className="sandbox-detail-console-field">
                  <div className="sandbox-detail-console-label">模板</div>
                  <div className="sandbox-detail-console-value">
                    {templateName || sandbox.templateId || '—'}
                  </div>
                </div>
                <div className="sandbox-detail-console-field">
                  <div className="sandbox-detail-console-label">模板 ID</div>
                  <div className="sandbox-detail-console-value sandbox-detail-console-value-mono">
                    {sandbox.templateId || '—'}
                  </div>
                </div>
                <div className="sandbox-detail-console-field">
                  <div className="sandbox-detail-console-label">创建时间</div>
                  <div className="sandbox-detail-console-value">
                    {formatCreatedAt(sandbox.createdAt)}
                  </div>
                </div>
                <div className="sandbox-detail-console-field">
                  <div className="sandbox-detail-console-label">运行时长</div>
                  <div className="sandbox-detail-console-value sandbox-detail-console-value-mono">
                    {sandbox.state === 'running'
                      ? formatRunningDuration(sandbox.runningStartedAt, nowMs)
                      : '—'}
                  </div>
                </div>
              </div>

              <div className="sandbox-detail-console-field" style={{ marginBottom: 22 }}>
                <div className="sandbox-detail-console-label">标签</div>
                <ConsoleTagInput
                  value={tags}
                  disabled={actionsDisabled}
                  onChange={(next) => {
                    tagsDirtyRef.current = true;
                    setTags(next);
                    setFormError('');
                  }}
                />
              </div>

              <div className="sandbox-detail-console-field">
                <div className="sandbox-detail-console-label">描述</div>
                <div className="sandbox-detail-console-value">
                  {templateDescription || '—'}
                </div>
              </div>

              <div className="sandbox-detail-console-block">
                <div className="sandbox-detail-console-block-title">输出</div>
                <pre
                  className={`sandbox-detail-console-output${logs ? '' : ' is-empty'}`}
                >
                  {logs || '暂无输出'}
                </pre>
              </div>
            </>
          ) : null}

          {section === 'image' ? (
            <div className="sandbox-detail-console-kv">
              {applyTemplatePending ? (
                <div className="sandbox-detail-console-hint">
                  已应用最新模板（未保存）
                </div>
              ) : null}
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">镜像名</div>
                <div className="sandbox-detail-console-value sandbox-detail-console-value-mono">
                  {view.image || '—'}
                </div>
              </div>
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">私有镜像仓库</div>
                <div className="sandbox-detail-console-value">
                  {view.imageRegistry ? (
                    <>
                      <div className="sandbox-detail-console-value-mono">
                        {view.imageRegistry.serverAddress || '已配置'}
                      </div>
                      {view.imageRegistry.username ? (
                        <div className="sandbox-detail-console-empty" style={{ marginTop: 4 }}>
                          用户 {view.imageRegistry.username}
                        </div>
                      ) : null}
                    </>
                  ) : (
                    '—'
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {section === 'command' ? (
            <div className="sandbox-detail-console-kv">
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">Command</div>
                <div className="sandbox-detail-console-value sandbox-detail-console-value-mono">
                  {view.launchCommand?.command?.trim() || '—'}
                </div>
              </div>
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">Args</div>
                <div className="sandbox-detail-console-value sandbox-detail-console-value-mono">
                  {(view.launchCommand?.args ?? []).join(' ') || '—'}
                </div>
              </div>
            </div>
          ) : null}

          {section === 'resources' ? (
            <div className="sandbox-detail-console-kv">
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">CPU</div>
                <ConsoleSelect
                  value={resources.cpu}
                  disabled={actionsDisabled}
                  options={CPU_OPTIONS.map((cpu) => ({
                    value: cpu,
                    label: `${cpu} 核`,
                  }))}
                  onChange={(cpu) => {
                    resourcesDirtyRef.current = true;
                    setResources((current) =>
                      current ? { ...current, cpu } : current,
                    );
                    setFormError('');
                  }}
                />
              </div>
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">内存</div>
                <ConsoleSelect
                  value={resources.memoryGi}
                  disabled={actionsDisabled}
                  options={MEMORY_OPTIONS.map((item) => ({
                    value: item.gi,
                    label: item.label,
                  }))}
                  onChange={(memoryGi) => {
                    resourcesDirtyRef.current = true;
                    setResources((current) =>
                      current ? { ...current, memoryGi } : current,
                    );
                    setFormError('');
                  }}
                />
              </div>
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">实例数</div>
                <div className="sandbox-detail-console-value">{sandbox.replicas}</div>
              </div>
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">空闲关机</div>
                <div className="template-form-console-switch-row">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoShutdown}
                    className={`template-form-console-switch${autoShutdown ? ' is-on' : ''}`}
                    disabled={actionsDisabled}
                    onClick={() => {
                      idleDirtyRef.current = true;
                      setAutoShutdown((value) => !value);
                      setFormError('');
                    }}
                  />
                  <span className="template-form-console-switch-hint">启用空闲自动关机</span>
                </div>
                {autoShutdown ? (
                  <div className="template-form-console-inline" style={{ marginTop: 10 }}>
                    <span>空闲超过</span>
                    <input
                      className="template-form-console-input"
                      type="number"
                      min={5}
                      max={10080}
                      value={idleMinutes}
                      disabled={actionsDisabled}
                      onChange={(e) => {
                        idleDirtyRef.current = true;
                        setIdleMinutes(
                          Math.min(10080, Math.max(5, Number(e.target.value) || 5)),
                        );
                        setFormError('');
                      }}
                    />
                    <span>分钟后关机</span>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {section === 'network' ? (
            <div className="sandbox-detail-console-kv">
              <div className="sandbox-detail-console-table">
                <div className="sandbox-detail-console-thead sandbox-detail-console-ports-edit">
                  <span>端口号</span>
                  <span>协议</span>
                  <span>公网访问</span>
                  <span />
                </div>
                {ports.map((port, index) => (
                  <div
                    key={port.key}
                    className="sandbox-detail-console-row sandbox-detail-console-ports-edit"
                  >
                    <input
                      className="template-form-console-input"
                      type="number"
                      min={1}
                      max={65535}
                      value={port.number}
                      disabled={actionsDisabled}
                      onChange={(e) => {
                        portsDirtyRef.current = true;
                        const next = [...ports];
                        next[index] = {
                          ...next[index]!,
                          number: Number(e.target.value) || 80,
                        };
                        setPorts(next);
                        setFormError('');
                      }}
                    />
                    <ConsoleSelect
                      value={port.protocol || 'http'}
                      disabled={actionsDisabled}
                      options={PORT_PROTOCOLS.map((item) => ({
                        value: item.value,
                        label: item.label,
                      }))}
                      onChange={(protocol) => {
                        portsDirtyRef.current = true;
                        const next = [...ports];
                        next[index] = {
                          ...next[index]!,
                          protocol,
                        };
                        setPorts(next);
                        setFormError('');
                      }}
                    />
                    <button
                      type="button"
                      role="switch"
                      aria-checked={port.isPublic ?? true}
                      className={`template-form-console-switch${port.isPublic ?? true ? ' is-on' : ''
                        }`}
                      disabled={actionsDisabled}
                      onClick={() => {
                        portsDirtyRef.current = true;
                        const next = [...ports];
                        next[index] = {
                          ...next[index]!,
                          isPublic: !(next[index]!.isPublic ?? true),
                        };
                        setPorts(next);
                        setFormError('');
                      }}
                    />
                    <button
                      type="button"
                      className="sandbox-detail-console-link"
                      disabled={actionsDisabled || ports.length <= 1}
                      onClick={() => {
                        portsDirtyRef.current = true;
                        setPorts(ports.filter((_, i) => i !== index));
                        setFormError('');
                      }}
                    >
                      删除
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="sandbox-detail-console-add"
                disabled={actionsDisabled}
                onClick={() => {
                  portsDirtyRef.current = true;
                  setPorts([
                    ...ports,
                    {
                      key: `port-${crypto.randomUUID()}`,
                      number: 80,
                      protocol: 'http',
                      isPublic: true,
                      publicAddress: null,
                      privateAddress: null,
                    },
                  ]);
                  setFormError('');
                }}
              >
                添加端口
              </button>
              {ports.some((port) => port.publicAddress || port.privateAddress) ? (
                <div className="sandbox-detail-console-hint">
                  公网 / 内网地址由平台分配，保存后刷新可见。
                </div>
              ) : null}
            </div>
          ) : null}

          {section === 'storage' ? (
            view.storage.length === 0 ? (
              <div className="sandbox-detail-console-empty">暂无目录映射</div>
            ) : (
              <div className="sandbox-detail-console-table">
                <div className="sandbox-detail-console-thead sandbox-detail-console-storage">
                  <span>挂载路径</span>
                  <span>容量</span>
                  <span>已占用</span>
                </div>
                {view.storage.map((item, index) => (
                  <div
                    key={`${item.path}-${index}`}
                    className="sandbox-detail-console-row sandbox-detail-console-storage"
                  >
                    <span className="sandbox-detail-console-value-mono">{item.path}</span>
                    <span>{item.size || '—'}</span>
                    <span>
                      {storageUsageLoading && !(item.path in storageUsedByPath)
                        ? '读取中…'
                        : formatStorageUsedPercent(
                          storageUsedByPath[item.path]?.usedBytes,
                          storageUsedByPath[item.path]?.totalBytes,
                        )}
                    </span>
                  </div>
                ))}
                {storageUsageHint ? (
                  <div className="sandbox-detail-console-hint">{storageUsageHint}</div>
                ) : null}
              </div>
            )
          ) : null}

          {section === 'configMap' ? (
            view.configMap.length === 0 ? (
              <div className="sandbox-detail-console-empty">暂无文件映射</div>
            ) : (
              <div className="sandbox-detail-console-kv">
                {view.configMap.map((item, index) => (
                  <div key={`${item.path}-${index}`} className="sandbox-detail-console-kv-item">
                    <div className="sandbox-detail-console-label">
                      {item.path || '未命名路径'}
                    </div>
                    <pre className="sandbox-detail-console-output">
                      {item.value || '（空）'}
                    </pre>
                  </div>
                ))}
              </div>
            )
          ) : null}

          {section === 'env' ? (
            <div className="sandbox-detail-console-kv">
              <div className="sandbox-detail-console-kv-item">
                <div className="sandbox-detail-console-label">环境变量</div>
                <textarea
                  className="template-form-console-textarea"
                  value={envText}
                  disabled={actionsDisabled}
                  rows={14}
                  placeholder={'KEY=value\n# comment'}
                  onChange={(e) => {
                    envDirtyRef.current = true;
                    setEnvText(e.target.value);
                    setFormError('');
                  }}
                />
                <div className="sandbox-detail-console-hint">
                  每行一个 KEY=VALUE，以 # 开头的行为注释。
                </div>
              </div>
            </div>
          ) : null}

          {section === 'callLogs' ? (
            <div className="sandbox-detail-console-call-logs">
              <p className="sandbox-detail-console-hint">
                仅显示针对当前沙箱的调用记录
                {callLogsTotal > 0 ? ` · 共 ${callLogsTotal} 条` : ''}
                {callLogsLoading ? ' · 刷新中' : ''}
              </p>
              {callLogsError ? (
                <div className="sandbox-detail-console-form-error">{callLogsError}</div>
              ) : null}
              {callLogsLoading && callLogs.length === 0 ? (
                <div className="sandbox-detail-console-empty">加载中…</div>
              ) : callLogs.length === 0 ? (
                <div className="sandbox-detail-console-empty">暂无调用记录</div>
              ) : (
                <div className="sandbox-detail-console-table">
                  <div className="sandbox-detail-console-thead sandbox-detail-console-call-logs-grid">
                    <span>时间</span>
                    <span>操作</span>
                    <span>状态</span>
                    <span>耗时</span>
                  </div>
                  {callLogs.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="sandbox-detail-console-row sandbox-detail-console-call-logs-grid sandbox-detail-console-call-logs-row"
                      onClick={() => setSelectedCallLogId(item.id)}
                    >
                      <span className="sandbox-detail-console-value-mono">
                        {formatTime(item.startedAt || item.completedAt || item.createdAt)}
                      </span>
                      <span>{operationLabel(item.operation)}</span>
                      <span
                        className={
                          item.ok
                            ? 'sandbox-detail-console-call-ok'
                            : 'sandbox-detail-console-call-fail'
                        }
                      >
                        {item.status}
                      </span>
                      <span className="sandbox-detail-console-value-mono">
                        {formatDuration(item.durationMs)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {section === 'diagnose' ? (
            <div className="sandbox-detail-console-diagnose">
              <p className="sandbox-detail-console-diagnose-lead">
                这些入口用于出问题后定位，不是日常工作流。桌面偏浅度看现场，IDE 偏深度改代码，可写层占用用于怀疑装包撑爆临时盘时检查。
              </p>
              <div className="sandbox-detail-console-diagnose-list">
                {sandbox.desktopEnabled ? (
                  <div className="sandbox-detail-console-diagnose-item">
                    <div className="sandbox-detail-console-diagnose-copy">
                      <div className="sandbox-detail-console-diagnose-title">桌面</div>
                      <div className="sandbox-detail-console-diagnose-desc">
                        远程桌面（固定 6080）。沙箱 running 后桌面服务仍可能稍晚就绪，打开时会自动等待。
                      </div>
                    </div>
                    <button
                      type="button"
                      className="sandbox-detail-console-btn sandbox-detail-console-btn-ghost"
                      disabled={!canUseDiagnose || actionsDisabled}
                      onClick={() => setDesktopOpen(true)}
                    >
                      {canUseDiagnose ? '打开桌面' : '需运行中'}
                    </button>
                  </div>
                ) : null}
                {sandbox.ideEnabled ? (
                  <div className="sandbox-detail-console-diagnose-item">
                    <div className="sandbox-detail-console-diagnose-copy">
                      <div className="sandbox-detail-console-diagnose-title">IDE</div>
                      <div className="sandbox-detail-console-diagnose-desc">
                        用 Cursor 远程打开沙箱，改代码深挖。
                      </div>
                    </div>
                    <button
                      type="button"
                      className="sandbox-detail-console-btn sandbox-detail-console-btn-ghost"
                      disabled={!canUseDiagnose || actionsDisabled || ideOpening}
                      onClick={() => void openIde()}
                    >
                      {ideOpening
                        ? '打开中…'
                        : canUseDiagnose
                          ? '打开 IDE'
                          : '需运行中'}
                    </button>
                  </div>
                ) : null}
                <div className="sandbox-detail-console-diagnose-item">
                  <div className="sandbox-detail-console-diagnose-copy">
                    <div className="sandbox-detail-console-diagnose-title">可写层占用</div>
                    <div className="sandbox-detail-console-diagnose-desc">
                      检查镜像可写层是否逼近 Sealos 100MB 上限（与目录映射 PVC 无关）。容器异常且怀疑装包撑爆临时盘时使用。
                    </div>
                  </div>
                  <button
                    type="button"
                    className="sandbox-detail-console-btn sandbox-detail-console-btn-ghost"
                    disabled={!canUseDiagnose || actionsDisabled}
                    onClick={() => setDiskOpen(true)}
                  >
                    {canUseDiagnose ? '开始检查' : '需运行中'}
                  </button>
                </div>
              </div>
              {!sandbox.desktopEnabled && !sandbox.ideEnabled ? (
                <div className="sandbox-detail-console-hint">
                  当前沙箱未配置桌面（6080 + NOVNC_TOKEN）或 IDE（22 公网）前置条件，仅保留可写层占用检查。
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <SandboxDesktopModal
        sandboxId={sandboxId}
        open={desktopOpen}
        onClose={() => setDesktopOpen(false)}
      />
      <SandboxDiskUsageModal
        sandboxId={sandboxId}
        open={diskOpen}
        onClose={() => setDiskOpen(false)}
      />
      <CallLogDetailDrawer
        logId={selectedCallLogId}
        onClose={() => setSelectedCallLogId(null)}
      />
    </div>
  );
}
