import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import {
  App,
  Button,
  Flex,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Switch,
  Table,
  Typography,
} from "antd";
import { MinusOutlined, PlusOutlined } from "@ant-design/icons";
import { ProDrawer } from "listpage-components/ProDrawer";
import { EnvTextEditor } from "@/components/EnvTextEditor";
import { IdleShutdownConfig } from "@/components/IdleShutdownConfig";
import { ResourceConfig } from "@/components/ResourceConfig";
import { trpc } from '@/api/trpc';
import { formatEnvText, parseEnvText } from "@/modules/env-text";
import {
  DEFAULT_RESOURCES,
  nearestCpu,
  nearestMemoryGi,
  type ResourceSpec,
} from "@/modules/sealos/resources";
import { sealosStorageName } from "@/modules/sealos/storage-name";
import type {
  Template,
  TemplatePort,
  TemplateStorage,
} from "@/modules/template/schema";
import {
  defaultTemplatePorts,
  formatSizeGi,
  parseSizeToGi,
  primaryDiskGi,
} from "@/modules/template/schema";
type PortDraft = TemplatePort & { key: string };
type StorageDraft = TemplateStorage & { key: string };

function portDraft(port: TemplatePort, index: number): PortDraft {
  return { ...port, key: `port-${index}` };
}

function storageDraft(item: TemplateStorage, index: number): StorageDraft {
  return { ...item, key: `storage-${index}` };
}

function freshPortDraft(port: TemplatePort): PortDraft {
  return { ...port, key: `port-${crypto.randomUUID()}` };
}

function freshStorageDraft(item: TemplateStorage): StorageDraft {
  return { ...item, key: `storage-${crypto.randomUUID()}` };
}

function nextStoragePath(count: number): string {
  return count === 0 ? "/data" : `/data${count + 1}`;
}

type FormState = {
  name: string;
  description: string;
  image: string;
  privateImage: boolean;
  registryUsername: string;
  registryPassword: string;
  registryServer: string;
  command: string;
  argsText: string;
  resources: ResourceSpec;
  replicas: number;
  autoShutdown: boolean;
  idleMinutes: number;
  ports: PortDraft[];
  envText: string;
  storage: StorageDraft[];
  configMap: Template["configMap"];
};

const emptyForm = (): FormState => ({
  name: "",
  description: "",
  image: "",
  privateImage: false,
  registryUsername: "",
  registryPassword: "",
  registryServer: "",
  command: "",
  argsText: "",
  resources: { ...DEFAULT_RESOURCES },
  replicas: 1,
  autoShutdown: false,
  idleMinutes: 5,
  ports: defaultTemplatePorts().map(portDraft),
  envText: "",
  storage: [],
  configMap: [],
});

function fromTemplate(tpl: Template): FormState {
  return {
    name: tpl.name,
    description: tpl.description ?? "",
    image: tpl.image,
    privateImage: !!tpl.imageRegistry,
    registryUsername: tpl.imageRegistry?.username ?? "",
    registryPassword: tpl.imageRegistry?.password ?? "",
    registryServer: tpl.imageRegistry?.serverAddress ?? "",
    command: tpl.launchCommand?.command ?? "",
    argsText: (tpl.launchCommand?.args ?? []).join(" "),
    resources: {
      cpu: nearestCpu(tpl.cpu),
      memoryGi: nearestMemoryGi(tpl.memoryGi),
      diskGi: primaryDiskGi(tpl.storage),
    },
    replicas: tpl.replicas ?? 1,
    autoShutdown: tpl.autoShutdown ?? false,
    idleMinutes: tpl.idleMinutes ?? 5,
    ports: (tpl.ports?.length ? tpl.ports : defaultTemplatePorts()).map(
      portDraft,
    ),
    envText: formatEnvText(tpl.env ?? []),
    storage: (tpl.storage ?? []).map(storageDraft),
    configMap: tpl.configMap ?? [],
  };
}

function toPayload(form: FormState) {
  const args = form.argsText
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return {
    name: form.name.trim(),
    description: form.description.trim() || undefined,
    image: form.image.trim(),
    imageRegistry: form.privateImage
      ? {
        username: form.registryUsername.trim(),
        password: form.registryPassword,
        serverAddress: form.registryServer.trim(),
      }
      : null,
    launchCommand: {
      ...(form.command.trim() ? { command: form.command.trim() } : {}),
      ...(args.length ? { args } : {}),
    },
    cpu: form.resources.cpu,
    memoryGi: form.resources.memoryGi,
    replicas: form.replicas,
    autoShutdown: form.autoShutdown,
    idleMinutes: form.idleMinutes,
    ports: form.ports.map(({ key: _key, ...port }) => port),
    storage: form.storage
      .filter((item) => item.path.trim())
      .map(({ key: _key, path, size }) => ({
        path: path.trim(),
        size,
        name: sealosStorageName(path),
      })),
    configMap: form.configMap
      .filter((c) => c.path.trim())
      .map((c) => ({ path: c.path.trim(), value: c.value ?? "" })),
  };
}

const templateDrawerPanelClass =
  "box-border max-w-[560px] px-6 pt-5 pb-6 [&>.ant-btn]:mt-3 [&>.ant-typography+.ant-btn]:mt-3 [&_.ant-form-item-control-input+.ant-form-item-extra]:mt-1 [&_.ant-form-item-control-input]:min-h-8 [&_.ant-form-item-extra]:mt-1 [&_.ant-form-item-extra]:text-xs [&_.ant-form-item-label>label]:h-8 [&_.ant-form-item-label>label]:leading-8 [&_.ant-form-item-label>label]:font-medium [&_.ant-form-item-label]:p-0! [&_.ant-form-item:last-child]:mb-0 [&_.ant-form-item]:mb-[18px] [&_.resource-config-form-item_.ant-form-item-control-input]:min-h-auto [&_.resource-config-form-item.ant-row]:items-start [&_.resource-config]:mt-1";

const templateDrawerEditTableClass =
  "overflow-hidden rounded-lg border border-[#f0f0f0] [&+_.ant-btn]:mt-3 [&_.ant-table-placeholder_.ant-table-cell]:px-3 [&_.ant-table-placeholder_.ant-table-cell]:py-6 [&_.ant-table-tbody>tr>td]:px-3 [&_.ant-table-tbody>tr>td]:py-2.5 [&_.ant-table-tbody>tr>td]:align-middle [&_.ant-table-thead>tr>th]:bg-[#fafafa] [&_.ant-table-thead>tr>th]:px-3 [&_.ant-table-thead>tr>th]:py-2.5 [&_.ant-table-thead>tr>th]:text-xs [&_.ant-table-thead>tr>th]:font-medium [&_.ant-table-thead>tr>th]:text-[#595959] [&_.ant-table]:m-0";

const replicaStepperClass =
  "w-[148px] [&_.ant-btn]:w-9 [&_.ant-btn]:px-0 [&_.ant-input-number-input]:text-center [&_.ant-input-number]:w-auto [&_.ant-input-number]:flex-1";

function focusTemplateTab(key: string) {
  document
    .querySelector<HTMLElement>(
      `.pro-drawer-tabs .ant-tabs-tab[data-node-key="${key}"]`,
    )
    ?.click();
}

function TemplateForm({
  saving,
  wide,
  children,
}: {
  saving: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Form
      layout="horizontal"
      disabled={saving}
      labelCol={{ flex: "96px" }}
      wrapperCol={{ flex: 1 }}
      labelAlign="right"
      colon={false}
    >
      <div className={cn(templateDrawerPanelClass, wide && "max-w-none")}>
        {children}
      </div>
    </Form>
  );
}

export function TemplateEditor({
  open,
  template,
  onClose,
  onSaved,
}: {
  open: boolean;
  template?: Template | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { message } = App.useApp();
  const editingId = template?.id ?? null;
  const [saving, setSaving] = useState(false);
  const [drawerSession, setDrawerSession] = useState(0);
  const [form, setForm] = useState<FormState>(emptyForm);
  const openKey = open ? editingId ?? "create" : "";
  const [syncedKey, setSyncedKey] = useState("");
  if (open && syncedKey !== openKey) {
    setSyncedKey(openKey);
    setForm(template ? fromTemplate(template) : emptyForm());
    setDrawerSession((n) => n + 1);
  }
  if (!open && syncedKey !== "") setSyncedKey("");

  async function save() {
    if (!form.name.trim()) {
      focusTemplateTab("basic");
      message.error("请填写显示名称");
      return;
    }
    if (!form.image.trim()) {
      focusTemplateTab("image");
      message.error("请填写镜像名");
      return;
    }
    if (form.privateImage) {
      if (
        !form.registryUsername.trim() ||
        !form.registryPassword ||
        !form.registryServer.trim()
      ) {
        focusTemplateTab("image");
        message.error("私有镜像需填写仓库地址、用户名和密码");
        return;
      }
    }
    if (!form.ports.length) {
      focusTemplateTab("network");
      message.error("至少配置一个网络端口");
      return;
    }
    const parsedEnv = parseEnvText(form.envText);
    if (!parsedEnv.ok) {
      focusTemplateTab("env");
      message.error(parsedEnv.error);
      return;
    }

    setSaving(true);
    try {
      const payload = { ...toPayload(form), env: parsedEnv.env };
      if (editingId) {
        await trpc.templates.update.mutate({ id: editingId, patch: payload });
        message.success("模板已更新");
      } else {
        await trpc.templates.create.mutate(payload);
        message.success("模板已创建");
      }
      onSaved();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ProDrawer
      title={editingId ? "编辑模板" : "新建模板"}
      open={open}
      size={880}
      closable={false}
      onClose={() => {
        if (!saving) onClose();
      }}
      key={drawerSession}
      defaultActiveTab="basic"
      extra={
        <Space>
          <Button disabled={saving} onClick={() => onClose()}>
            取消
          </Button>
          <Button type="primary" loading={saving} onClick={() => void save()}>
            保存
          </Button>
        </Space>
      }
      tabs={[
        {
          key: "basic",
          label: "基本信息",
          children: (
            <TemplateForm saving={saving}>
              {editingId ? (
                <Form.Item label="模板 ID">
                  <Input value={editingId} disabled />
                </Form.Item>
              ) : null}
              <Form.Item label="显示名称" required>
                <Input
                  value={form.name}
                  maxLength={64}
                  placeholder="模板显示名"
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                />
              </Form.Item>
              <Form.Item label="描述">
                <Input.TextArea
                  value={form.description}
                  maxLength={200}
                  rows={3}
                  placeholder="可选"
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      description: e.target.value,
                    }))
                  }
                />
              </Form.Item>
            </TemplateForm>
          ),
        },
        {
          key: "image",
          label: "镜像配置",
          children: (
            <TemplateForm saving={saving}>
              <Form.Item label="镜像名" required>
                <Input
                  value={form.image}
                  maxLength={256}
                  placeholder="nginx:alpine"
                  onChange={(e) =>
                    setForm((f) => ({ ...f, image: e.target.value }))
                  }
                />
              </Form.Item>
              <Form.Item
                label="私有镜像"
                style={{ marginBottom: form.privateImage ? 20 : 0 }}
              >
                <Switch
                  checked={form.privateImage}
                  onChange={(checked) =>
                    setForm((f) => ({ ...f, privateImage: checked }))
                  }
                />
              </Form.Item>
              {form.privateImage ? (
                <>
                  <Form.Item label="仓库地址" required>
                    <Input
                      value={form.registryServer}
                      placeholder="registry.example.com"
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          registryServer: e.target.value,
                        }))
                      }
                    />
                  </Form.Item>
                  <Form.Item label="用户名" required>
                    <Input
                      value={form.registryUsername}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          registryUsername: e.target.value,
                        }))
                      }
                    />
                  </Form.Item>
                  <Form.Item label="密码 / Token" required>
                    <Input.Password
                      value={form.registryPassword}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          registryPassword: e.target.value,
                        }))
                      }
                    />
                  </Form.Item>
                </>
              ) : null}
            </TemplateForm>
          ),
        },
        {
          key: "command",
          label: "运行命令",
          children: (
            <TemplateForm saving={saving}>
              <Form.Item label="Command">
                <Input
                  value={form.command}
                  placeholder="node（可留空）"
                  onChange={(e) =>
                    setForm((f) => ({ ...f, command: e.target.value }))
                  }
                />
              </Form.Item>
              <Form.Item label="Args">
                <Input
                  value={form.argsText}
                  placeholder="server.js --port 3000"
                  onChange={(e) =>
                    setForm((f) => ({ ...f, argsText: e.target.value }))
                  }
                />
              </Form.Item>
            </TemplateForm>
          ),
        },
        {
          key: "resources",
          label: "资源配置",
          children: (
            <TemplateForm saving={saving} wide>
              <Form.Item label="实例数">
                <Space.Compact className={replicaStepperClass}>
                  <Button
                    icon={<MinusOutlined />}
                    disabled={saving || form.replicas <= 1}
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        replicas: Math.max(1, f.replicas - 1),
                      }))
                    }
                  />
                  <InputNumber
                    min={1}
                    max={20}
                    controls={false}
                    value={form.replicas}
                    onChange={(v) =>
                      setForm((f) => ({
                        ...f,
                        replicas: Math.min(20, Math.max(1, Number(v) || 1)),
                      }))
                    }
                  />
                  <Button
                    icon={<PlusOutlined />}
                    disabled={saving || form.replicas >= 20}
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        replicas: Math.min(20, f.replicas + 1),
                      }))
                    }
                  />
                </Space.Compact>
              </Form.Item>
              <ResourceConfig
                layout="form"
                value={form.resources}
                onChange={(resources) =>
                  setForm((f) => ({ ...f, resources }))
                }
                disabled={saving}
                showDisk={false}
              />
              <IdleShutdownConfig
                value={{
                  autoShutdown: form.autoShutdown,
                  idleMinutes: form.idleMinutes,
                }}
                onChange={(idle) =>
                  setForm((f) => ({
                    ...f,
                    autoShutdown: idle.autoShutdown,
                    idleMinutes: idle.idleMinutes,
                  }))
                }
                disabled={saving}
              />
            </TemplateForm>
          ),
        },
        {
          key: "network",
          label: "网络配置",
          children: (
            <TemplateForm saving={saving} wide>
              <Table
                className={templateDrawerEditTableClass}
                size="small"
                pagination={false}
                rowKey="key"
                dataSource={form.ports}
                columns={[
                  {
                    title: "端口号",
                    dataIndex: "number",
                    width: 120,
                    render: (value, _, index) => (
                      <InputNumber
                        min={1}
                        max={65535}
                        value={value}
                        style={{ width: "100%" }}
                        onChange={(v) =>
                          setForm((f) => {
                            const ports = [...f.ports];
                            ports[index] = {
                              ...ports[index]!,
                              number: Number(v) || 80,
                            };
                            return { ...f, ports };
                          })
                        }
                      />
                    ),
                  },
                  {
                    title: "协议",
                    dataIndex: "protocol",
                    width: 130,
                    render: (value, _, index) => (
                      <Select
                        style={{ width: "100%" }}
                        value={value}
                        options={[
                          { value: "http", label: "HTTP" },
                          { value: "grpc", label: "GRPC" },
                          { value: "ws", label: "WS" },
                          { value: "tcp", label: "TCP" },
                          { value: "udp", label: "UDP" },
                          { value: "sctp", label: "SCTP" },
                        ]}
                        onChange={(protocol) =>
                          setForm((f) => {
                            const ports = [...f.ports];
                            ports[index] = {
                              ...ports[index]!,
                              protocol,
                            };
                            return { ...f, ports };
                          })
                        }
                      />
                    ),
                  },
                  {
                    title: "公网访问",
                    dataIndex: "isPublic",
                    width: 100,
                    align: "center",
                    render: (value, _, index) => (
                      <Switch
                        size="small"
                        checked={value}
                        onChange={(checked) =>
                          setForm((f) => {
                            const ports = [...f.ports];
                            ports[index] = {
                              ...ports[index]!,
                              isPublic: checked,
                            };
                            return { ...f, ports };
                          })
                        }
                      />
                    ),
                  },
                  {
                    title: "",
                    key: "action",
                    width: 64,
                    align: "right",
                    render: (_, __, index) => (
                      <Button
                        type="link"
                        danger
                        size="small"
                        disabled={form.ports.length <= 1}
                        style={{ paddingInline: 0 }}
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            ports: f.ports.filter((_, i) => i !== index),
                          }))
                        }
                      >
                        删除
                      </Button>
                    ),
                  },
                ]}
              />
              <Button
                type="dashed"
                block
                icon={<PlusOutlined />}
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    ports: [
                      ...f.ports,
                      freshPortDraft({
                        number: 80,
                        protocol: "http",
                        isPublic: true,
                      }),
                    ],
                  }))
                }
              >
                添加端口
              </Button>
            </TemplateForm>
          ),
        },
        {
          key: "storage",
          label: "目录映射",
          children: (
            <TemplateForm saving={saving} wide>
              <Table
                className={templateDrawerEditTableClass}
                size="small"
                pagination={false}
                rowKey="key"
                dataSource={form.storage}
                columns={[
                  {
                    title: "挂载路径",
                    dataIndex: "path",
                    render: (value, _, index) => (
                      <Input
                        value={value}
                        placeholder="/data"
                        onChange={(e) =>
                          setForm((f) => {
                            const storage = [...f.storage];
                            storage[index] = {
                              ...storage[index]!,
                              path: e.target.value,
                              name: sealosStorageName(e.target.value),
                            };
                            return { ...f, storage };
                          })
                        }
                      />
                    ),
                  },
                  {
                    title: "容量",
                    dataIndex: "size",
                    width: 140,
                    render: (value, _, index) => (
                      <Space.Compact block>
                        <InputNumber
                          min={1}
                          max={1000}
                          step={1}
                          value={parseSizeToGi(value)}
                          style={{ flex: 1, minWidth: 0 }}
                          onChange={(v) =>
                            setForm((f) => {
                              const storage = [...f.storage];
                              storage[index] = {
                                ...storage[index]!,
                                size: formatSizeGi(Number(v) || 1),
                              };
                              return { ...f, storage };
                            })
                          }
                        />
                        <Space.Addon>Gi</Space.Addon>
                      </Space.Compact>
                    ),
                  },
                  {
                    title: "",
                    key: "action",
                    width: 64,
                    align: "right",
                    render: (_, __, index) => (
                      <Button
                        type="link"
                        danger
                        size="small"
                        style={{ paddingInline: 0 }}
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            storage: f.storage.filter(
                              (_, i) => i !== index,
                            ),
                          }))
                        }
                      >
                        删除
                      </Button>
                    ),
                  },
                ]}
              />
              <Button
                type="dashed"
                block
                icon={<PlusOutlined />}
                onClick={() =>
                  setForm((f) => {
                    const path = nextStoragePath(f.storage.length);
                    return {
                      ...f,
                      storage: [
                        ...f.storage,
                        freshStorageDraft({
                          path,
                          size: "1Gi",
                          name: sealosStorageName(path),
                        }),
                      ],
                    };
                  })
                }
              >
                添加存储
              </Button>
            </TemplateForm>
          ),
        },
        {
          key: "configMap",
          label: "文件映射",
          children: (
            <TemplateForm saving={saving} wide>
              <Space
                orientation="vertical"
                size={12}
                style={{ width: "100%" }}
              >
                {form.configMap.map((item, index) => (
                  <div
                    key={index}
                    style={{
                      border: "1px solid #f0f0f0",
                      borderRadius: 8,
                      padding: 12,
                    }}
                  >
                    <Flex
                      align="center"
                      justify="space-between"
                      gap={12}
                      style={{ marginBottom: 10 }}
                    >
                      <Input
                        value={item.path}
                        placeholder="挂载路径，如 /etc/nginx/nginx.conf"
                        onChange={(e) =>
                          setForm((f) => {
                            const configMap = [...f.configMap];
                            configMap[index] = {
                              ...configMap[index]!,
                              path: e.target.value,
                            };
                            return { ...f, configMap };
                          })
                        }
                      />
                      <Button
                        type="link"
                        danger
                        size="small"
                        style={{ paddingInline: 0, flexShrink: 0 }}
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            configMap: f.configMap.filter(
                              (_, i) => i !== index,
                            ),
                          }))
                        }
                      >
                        删除
                      </Button>
                    </Flex>
                    <Input.TextArea
                      value={item.value}
                      rows={6}
                      placeholder="文件内容"
                      style={{ fontFamily: "var(--font-mono)" }}
                      onChange={(e) =>
                        setForm((f) => {
                          const configMap = [...f.configMap];
                          configMap[index] = {
                            ...configMap[index]!,
                            value: e.target.value,
                          };
                          return { ...f, configMap };
                        })
                      }
                    />
                  </div>
                ))}
                {form.configMap.length === 0 ? (
                  <Typography.Text type="secondary">
                    暂无 ConfigMap
                  </Typography.Text>
                ) : null}
                <Button
                  type="dashed"
                  block
                  icon={<PlusOutlined />}
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      configMap: [
                        ...f.configMap,
                        { path: "", value: "" },
                      ],
                    }))
                  }
                >
                  添加 ConfigMap
                </Button>
              </Space>
            </TemplateForm>
          ),
        },
        {
          key: "env",
          label: "环境变量",
          children: (
            <TemplateForm saving={saving} wide>
              <EnvTextEditor
                value={form.envText}
                disabled={saving}
                onChange={(envText) => setForm((current) => ({ ...current, envText }))}
              />
            </TemplateForm>
          ),
        },
      ]}
    />
  );
}
