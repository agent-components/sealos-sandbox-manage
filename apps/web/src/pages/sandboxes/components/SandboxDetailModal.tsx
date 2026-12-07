import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Alert,
  App,
  Button,
  Form,
  Select,
  Skeleton,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import { ProDrawer } from "listpage-components/ProDrawer";
import { EnvTextEditor } from "@/shared/ui/EnvTextEditor";
import { IdleShutdownConfig } from "@/shared/ui/IdleShutdownConfig";
import { ResourceConfig } from "@/shared/ui/ResourceConfig";
import { StateBadge } from "./StateBadge";
import { TemplateDiffList } from "./TemplateDiffList";
import { trpc } from "@/api/trpc";
import { formatEnvText, parseEnvText } from "@/domains/env-text";
import {
  CreateSandboxEnvSchema,
  TagsSchema,
  type Sandbox,
  type SandboxEnv,
} from "@/domains/sandbox/schema";
import {
  buildTemplateApplyDiff,
  draftFromTemplate,
  normalizeEnv,
  type TemplateDraft,
} from "@/domains/sandbox/template-apply-diff";
import { mergeEnvWithTemplate } from "@/domains/sandbox/sync-from-template";
import { memoryLabel, type ResourceSpec } from "@/domains/sealos/resources";
import { z } from "zod";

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

function focusDetailTab(key: string) {
  document
    .querySelector<HTMLElement>(
      `.pro-drawer-tabs .ant-tabs-tab[data-node-key="${key}"]`,
    )
    ?.click();
}

function AddressCell({
  value,
  href,
  empty,
}: {
  value: string | null;
  href?: boolean;
  empty: string;
}) {
  if (!value)
    return <Typography.Text type="secondary">{empty}</Typography.Text>;
  const textStyle = { flex: 1, minWidth: 0 };
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        maxWidth: "100%",
        minWidth: 0,
      }}
    >
      {href ? (
        <Typography.Link
          href={value.startsWith("http") ? value : `https://${value}`}
          target="_blank"
          ellipsis
          title={value}
          style={textStyle}
        >
          {value}
        </Typography.Link>
      ) : (
        <Typography.Text ellipsis={{ tooltip: value }} style={textStyle}>
          {value}
        </Typography.Text>
      )}
      <Typography.Text
        style={{ flexShrink: 0 }}
        copyable={{ text: value, tooltips: ["复制", "已复制"] }}
      />
    </span>
  );
}

function MonoText({ children }: { children: ReactNode }) {
  return (
    <Typography.Text
      style={{
        fontFamily: "var(--font-mono)",
        wordBreak: "break-all",
      }}
    >
      {children}
    </Typography.Text>
  );
}

function InfoField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div style={{ minWidth: 0 }}>
      <div
        style={{
          marginBottom: 6,
          fontSize: 12,
          lineHeight: "18px",
          color: "var(--ant-color-text-secondary)",
        }}
      >
        {label}
      </div>
      <div style={{ minWidth: 0, lineHeight: "22px" }}>{children}</div>
    </div>
  );
}

function DetailPane({
  error,
  children,
}: {
  error: string | null;
  children: ReactNode;
}) {
  return (
    <div style={{ padding: "16px 20px 24px" }}>
      {error ? (
        <Alert
          type="error"
          showIcon
          title={error}
          style={{ marginBottom: 16 }}
        />
      ) : null}
      {children}
    </div>
  );
}

function EmptyHint({ children }: { children: ReactNode }) {
  return <Typography.Text type="secondary">{children}</Typography.Text>;
}

type Props = {
  sandboxId: string;
  open: boolean;
  onClose: () => void;
  onChanged: () => Promise<void> | void;
};

export function SandboxDetailModal({
  sandboxId,
  open,
  onClose,
  onChanged,
}: Props) {
  const { modal, message } = App.useApp();
  const [sandbox, setSandbox] = useState<Sandbox | null>(null);
  const [resources, setResources] = useState<ResourceSpec | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [envText, setEnvText] = useState("");
  const [idle, setIdle] = useState({ autoShutdown: false, idleMinutes: 5 });
  const [templateDraft, setTemplateDraft] = useState<TemplateDraft | null>(
    null,
  );
  const tagsDirtyRef = useRef(false);
  const envDirtyRef = useRef(false);
  const idleDirtyRef = useRef(false);
  const applyTemplatePendingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [templateNames, setTemplateNames] = useState<Map<string, string>>(
    () => new Map(),
  );

  const load = useCallback(async () => {
    try {
      const res = await trpc.sandboxes.get.query({ id: sandboxId });
      setSandbox(res.sandbox);
      setResources({
        cpu: res.sandbox.cpu,
        memoryGi: res.sandbox.memoryGi,
        diskGi: res.sandbox.diskGi,
      });
      if (!tagsDirtyRef.current) setTags(res.sandbox.tags);
      if (!envDirtyRef.current) {
        setEnvText(formatEnvText(res.sandbox.env ?? []));
      }
      if (!idleDirtyRef.current) {
        setIdle({
          autoShutdown: res.sandbox.autoShutdown ?? false,
          idleMinutes: res.sandbox.idleMinutes ?? 5,
        });
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
    }
  }, [sandboxId]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void trpc.templates.list
      .query()
      .then((res) => {
        if (cancelled) return;
        setTemplateNames(
          new Map(res.list.map((item) => [item.id, item.name || item.id])),
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    tagsDirtyRef.current = false;
    envDirtyRef.current = false;
    idleDirtyRef.current = false;
    applyTemplatePendingRef.current = false;
    setSandbox(null);
    setResources(null);
    setTags([]);
    setEnvText("");
    setTemplateDraft(null);
    setIdle({ autoShutdown: false, idleMinutes: 5 });
    void load();
    const timer = setInterval(() => {
      void load();
    }, 5000);
    return () => clearInterval(timer);
  }, [load, open]);

  async function save() {
    if (!resources || !sandbox) return;
    const parsedTags = TagsSchema.safeParse(tags);
    if (!parsedTags.success) {
      focusDetailTab("info");
      setError(parsedTags.error.issues[0]?.message ?? "标签无效");
      return;
    }
    const parsedText = parseEnvText(envText);
    if (!parsedText.ok) {
      focusDetailTab("env");
      setError(parsedText.error);
      return;
    }
    const parsedEnv = z.array(CreateSandboxEnvSchema).safeParse(parsedText.env);
    if (!parsedEnv.success) {
      focusDetailTab("env");
      setError(parsedEnv.error.issues[0]?.message ?? "环境变量无效");
      return;
    }
    const applyTemplate = applyTemplatePendingRef.current;
    const resourceDirty =
      resources.cpu !== sandbox.cpu ||
      resources.memoryGi !== sandbox.memoryGi ||
      resources.diskGi !== sandbox.diskGi;
    const tagsDirty = !sameTags(parsedTags.data, sandbox.tags);
    const envDirty = !sameEnv(parsedEnv.data, sandbox.env ?? []);
    const idleDirty =
      idle.autoShutdown !== (sandbox.autoShutdown ?? false) ||
      idle.idleMinutes !== (sandbox.idleMinutes ?? 5);
    if (
      !applyTemplate &&
      !resourceDirty &&
      !tagsDirty &&
      !envDirty &&
      !idleDirty
    ) {
      return;
    }

    setBusy("update");
    setError(null);
    try {
      await trpc.sandboxes.update.mutate({
        id: sandboxId,
        patch: {
          // 保存时把本地改动推到 Sealos（含环境变量 / 从模板合并后的配置）
          ...(applyTemplate || resourceDirty ? resources : {}),
          ...(applyTemplate || envDirty ? { env: parsedEnv.data } : {}),
          ...(tagsDirty ? { tags: parsedTags.data } : {}),
          ...(idleDirty
            ? {
              autoShutdown: idle.autoShutdown,
              idleMinutes: idle.idleMinutes,
            }
            : {}),
          ...(applyTemplate ? { applyTemplate: true } : {}),
        },
      });
      tagsDirtyRef.current = false;
      envDirtyRef.current = false;
      idleDirtyRef.current = false;
      applyTemplatePendingRef.current = false;
      setTemplateDraft(null);
      await load();
      await onChanged();
      message.success(applyTemplate ? "已保存并同步到 Sealos" : "已保存");
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败");
    } finally {
      setBusy(null);
    }
  }

  const resourceDirty =
    !!sandbox &&
    !!resources &&
    (resources.cpu !== sandbox.cpu ||
      resources.memoryGi !== sandbox.memoryGi ||
      resources.diskGi !== sandbox.diskGi);
  const tagsDirty = !!sandbox && !sameTags(tags, sandbox.tags);
  const parsedEnvText = parseEnvText(envText);
  const envDirty =
    !!sandbox &&
    (parsedEnvText.ok
      ? !sameEnv(parsedEnvText.env, sandbox.env ?? [])
      : envText.trim() !== formatEnvText(sandbox.env ?? []).trim());
  const idleDirty =
    !!sandbox &&
    (idle.autoShutdown !== (sandbox.autoShutdown ?? false) ||
      idle.idleMinutes !== (sandbox.idleMinutes ?? 5));
  const applyTemplatePending = templateDraft !== null;
  const dirty =
    resourceDirty || tagsDirty || envDirty || idleDirty || applyTemplatePending;

  const view = sandbox
    ? {
      image: templateDraft?.image ?? sandbox.image,
      imageRegistry: templateDraft
        ? templateDraft.imageRegistry
        : sandbox.imageRegistry,
      launchCommand: templateDraft?.launchCommand ?? sandbox.launchCommand,
      ports: templateDraft?.ports ?? sandbox.ports ?? [],
      storage: templateDraft?.storage ?? sandbox.storage ?? [],
      configMap: templateDraft?.configMap ?? sandbox.configMap ?? [],
    }
    : null;
  const launchCommand = view?.launchCommand?.command?.trim() || "";
  const launchArgs = (view?.launchCommand?.args ?? []).join(" ");
  const registry = view?.imageRegistry;

  async function syncFromTemplate() {
    if (!sandbox?.templateId || !resources || !view) {
      message.warning("该沙箱未关联模板");
      return;
    }
    const templateId = sandbox.templateId;
    const templateLabel = templateNames.get(templateId) || templateId;

    setBusy("sync");
    setError(null);
    try {
      const res = await trpc.templates.get.query({ id: templateId });
      const template = res.template;
      const nextDraft = draftFromTemplate(template, resources.diskGi);
      const currentEnv = parseEnvText(envText);
      if (!currentEnv.ok) {
        focusDetailTab("env");
        setError(currentEnv.error);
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
          ports: view.ports,
          storage: view.storage,
          configMap: view.configMap,
          env: currentEnv.env,
          idle,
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
              模板「{templateLabel}」与当前表单有 {diffs.length}{" "}
              处差异。确认后写入表单，点击「保存配置」才会同步到
              Sealos。资源配置（CPU / 内存 / 磁盘 / 实例数）保持不变。
            </p>
            <TemplateDiffList items={diffs} />
          </div>
        ),
        okText: "应用到表单",
        cancelText: "取消",
        onOk: () => {
          envDirtyRef.current = true;
          idleDirtyRef.current = true;
          applyTemplatePendingRef.current = true;
          setEnvText(formatEnvText(nextEnv));
          setIdle(nextIdle);
          setTemplateDraft(nextDraft);
          message.success("已应用到表单，请点击保存配置以同步到 Sealos");
        },
      });
    } catch (err) {
      const text = err instanceof Error ? err.message : "加载模板失败";
      setError(text);
      message.error(text);
    } finally {
      setBusy(null);
    }
  }

  return (
    <ProDrawer
      title={sandboxId}
      open={open}
      size="large"
      key={open ? sandboxId : "closed"}
      defaultActiveTab="info"
      onClose={() => {
        if (busy === null) onClose();
      }}
      extra={
        <Space>
          <Button
            loading={busy === "sync"}
            disabled={busy !== null || !sandbox?.templateId}
            onClick={() => void syncFromTemplate()}
          >
            应用最新模板
          </Button>
          <Button
            type="primary"
            loading={busy === "update"}
            disabled={!dirty || !resources || busy !== null}
            onClick={() => void save()}
          >
            保存配置
          </Button>
        </Space>
      }
      tabs={
        sandbox && resources
          ? [
            {
              key: "info",
              label: "基本信息",
              children: (
                <DetailPane error={error}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: "20px 32px",
                    }}
                  >
                    <InfoField label="状态">
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <StateBadge state={sandbox.state} />
                        <Typography.Text
                          type="secondary"
                          style={{ fontSize: 12 }}
                        >
                          约每 5 秒刷新
                        </Typography.Text>
                      </span>
                    </InfoField>
                    <InfoField label="当前规格">
                      {sandbox.cpu} 核 · {memoryLabel(sandbox.memoryGi)}
                      {sandbox.replicas > 1
                        ? ` · ${sandbox.replicas} 实例`
                        : null}
                    </InfoField>
                    <InfoField label="模板">
                      {sandbox.templateId ? (
                        <div>
                          <div>
                            {templateNames.get(sandbox.templateId) ||
                              sandbox.templateId}
                          </div>
                          {templateNames.get(sandbox.templateId) &&
                            templateNames.get(sandbox.templateId) !==
                            sandbox.templateId ? (
                            <Typography.Text
                              type="secondary"
                              style={{ fontSize: 12 }}
                            >
                              {sandbox.templateId}
                            </Typography.Text>
                          ) : null}
                        </div>
                      ) : (
                        "—"
                      )}
                    </InfoField>
                    <InfoField label="镜像">
                      {view?.image ? <MonoText>{view.image}</MonoText> : "—"}
                      {applyTemplatePending ? (
                        <Typography.Text
                          type="warning"
                          style={{
                            display: "block",
                            fontSize: 12,
                            marginTop: 4,
                          }}
                        >
                          已应用最新模板（未保存）
                        </Typography.Text>
                      ) : null}
                    </InfoField>
                    <InfoField label="私有镜像仓库">
                      {registry ? (
                        <div>
                          <div>
                            {registry.serverAddress || "已配置"}
                            {registry.hasPassword ? (
                              <Tag style={{ marginLeft: 8 }}>已设密码</Tag>
                            ) : null}
                          </div>
                          {registry.username ? (
                            <Typography.Text
                              type="secondary"
                              style={{ fontSize: 12 }}
                            >
                              用户 {registry.username}
                            </Typography.Text>
                          ) : null}
                        </div>
                      ) : (
                        "—"
                      )}
                    </InfoField>
                    <InfoField label="运行命令">
                      {launchCommand || launchArgs ? (
                        <div>
                          {launchCommand ? (
                            <div>
                              <Typography.Text
                                type="secondary"
                                style={{ fontSize: 12 }}
                              >
                                Command
                              </Typography.Text>
                              <div>
                                <MonoText>{launchCommand}</MonoText>
                              </div>
                            </div>
                          ) : null}
                          {launchArgs ? (
                            <div style={{ marginTop: launchCommand ? 8 : 0 }}>
                              <Typography.Text
                                type="secondary"
                                style={{ fontSize: 12 }}
                              >
                                Args
                              </Typography.Text>
                              <div>
                                <MonoText>{launchArgs}</MonoText>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        "—"
                      )}
                    </InfoField>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <InfoField label="标签">
                        <Select
                          mode="tags"
                          value={tags}
                          placeholder="输入后回车，可添加多个"
                          tokenSeparators={[","]}
                          open={false}
                          suffixIcon={null}
                          disabled={busy !== null}
                          style={{ width: "100%" }}
                          onChange={(values: string[]) => {
                            tagsDirtyRef.current = true;
                            setTags(
                              values
                                .map((value) => value.trim())
                                .filter(Boolean),
                            );
                          }}
                        />
                      </InfoField>
                    </div>
                  </div>
                </DetailPane>
              ),
            },
            {
              key: "ports",
              label: "网络配置",
              children: (
                <DetailPane error={error}>
                  <Table
                    size="small"
                    pagination={false}
                    rowKey={(row, index) => `${row.number}-${index}`}
                    dataSource={view?.ports ?? []}
                    locale={{ emptyText: "暂无端口信息" }}
                    columns={[
                      {
                        title: "端口",
                        dataIndex: "number",
                        width: 72,
                        onCell: () => ({ style: { verticalAlign: "top" } }),
                      },
                      {
                        title: "协议",
                        dataIndex: "protocol",
                        width: 80,
                        onCell: () => ({ style: { verticalAlign: "top" } }),
                        render: (value?: string) =>
                          value ? value.toUpperCase() : "—",
                      },
                      {
                        title: "公网地址",
                        dataIndex: "publicAddress",
                        ellipsis: true,
                        render: (value: string | null) => (
                          <AddressCell value={value} href empty="尚未就绪" />
                        ),
                      },
                      {
                        title: "内网地址",
                        dataIndex: "privateAddress",
                        ellipsis: true,
                        render: (value: string | null) => (
                          <AddressCell value={value} empty="—" />
                        ),
                      },
                    ]}
                  />
                </DetailPane>
              ),
            },
            {
              key: "env",
              label: "环境变量",
              children: (
                <DetailPane error={error}>
                  <EnvTextEditor
                    value={envText}
                    disabled={busy !== null}
                    onChange={(next) => {
                      envDirtyRef.current = true;
                      setEnvText(next);
                    }}
                  />
                </DetailPane>
              ),
            },
            {
              key: "storage",
              label: "目录映射",
              children: (
                <DetailPane error={error}>
                  <Table
                    size="small"
                    pagination={false}
                    rowKey={(row, index) => `${row.path}-${index}`}
                    dataSource={view?.storage ?? []}
                    locale={{ emptyText: "暂无目录映射" }}
                    columns={[
                      {
                        title: "挂载路径",
                        dataIndex: "path",
                        render: (value: string) => (
                          <MonoText>{value}</MonoText>
                        ),
                      },
                      {
                        title: "容量",
                        dataIndex: "size",
                        width: 100,
                        render: (value?: string) => value || "—",
                      },
                    ]}
                  />
                </DetailPane>
              ),
            },
            {
              key: "configMap",
              label: "文件映射",
              children: (
                <DetailPane error={error}>
                  {(view?.configMap ?? []).length === 0 ? (
                    <EmptyHint>暂无文件映射</EmptyHint>
                  ) : (
                    <Space
                      orientation="vertical"
                      size={12}
                      style={{ width: "100%" }}
                    >
                      {(view?.configMap ?? []).map((item, index) => (
                        <div
                          key={`${item.path}-${index}`}
                          style={{
                            border:
                              "1px solid var(--ant-color-border-secondary, #f0f0f0)",
                            borderRadius: 8,
                            padding: 12,
                          }}
                        >
                          <div
                            style={{
                              marginBottom: 8,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 8,
                            }}
                          >
                            <MonoText>{item.path}</MonoText>
                            {item.value ? (
                              <Typography.Text
                                copyable={{
                                  text: item.value,
                                  tooltips: ["复制内容", "已复制"],
                                }}
                              />
                            ) : null}
                          </div>
                          <pre
                            className="max-h-[360px] overflow-auto [overflow-wrap:anywhere] break-words rounded-console-md bg-[#1e1e1e] px-3.5 py-3 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#d4d4d4]"
                            style={{ margin: 0, maxHeight: 240 }}
                          >
                            {item.value || "（空）"}
                          </pre>
                        </div>
                      ))}
                    </Space>
                  )}
                </DetailPane>
              ),
            },
            {
              key: "resources",
              label: "资源配置",
              children: (
                <DetailPane error={error}>
                  <Form
                    className="box-border max-w-none p-0 [&>.ant-btn]:mt-3 [&>.ant-typography+.ant-btn]:mt-3 [&_.ant-form-item-control-input+.ant-form-item-extra]:mt-1 [&_.ant-form-item-control-input]:min-h-8 [&_.ant-form-item-extra]:mt-1 [&_.ant-form-item-extra]:text-xs [&_.ant-form-item-label>label]:h-8 [&_.ant-form-item-label>label]:leading-8 [&_.ant-form-item-label>label]:font-medium [&_.ant-form-item-label]:p-0! [&_.ant-form-item:last-child]:mb-0 [&_.ant-form-item]:mb-[18px] [&_.resource-config-form-item_.ant-form-item-control-input]:min-h-auto [&_.resource-config-form-item.ant-row]:items-start [&_.resource-config]:mt-1"
                    layout="horizontal"
                    disabled={busy !== null}
                    labelCol={{ flex: "96px" }}
                    wrapperCol={{ flex: 1 }}
                    labelAlign="right"
                    colon={false}
                  >
                    <ResourceConfig
                      layout="form"
                      value={resources}
                      onChange={setResources}
                      disabled={busy !== null}
                      showDisk={false}
                    />
                    <IdleShutdownConfig
                      value={idle}
                      disabled={busy !== null}
                      onChange={(next) => {
                        idleDirtyRef.current = true;
                        setIdle(next);
                      }}
                    />
                  </Form>
                </DetailPane>
              ),
            },
          ]
          : undefined
      }
    >
      <div style={{ padding: 20 }}>
        {error ? (
          <Alert type="error" showIcon title={error} />
        ) : (
          <Skeleton active paragraph={{ rows: 8 }} />
        )}
      </div>
    </ProDrawer>
  );
}
