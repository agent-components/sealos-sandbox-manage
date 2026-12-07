import { useEffect, useState } from "react";
import {
  App,
  Collapse,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Typography,
} from "antd";
import { EnvTextEditor } from "@/shared/ui/EnvTextEditor";
import { IdleShutdownConfig } from "@/shared/ui/IdleShutdownConfig";
import { ResourceConfig } from "@/shared/ui/ResourceConfig";
import { trpc } from "@/api/trpc";
import type { RegionPublic } from "@/api/types";
import { formatEnvText, parseEnvText } from "@/domains/env-text";
import { TagsSchema } from "@/domains/sandbox/schema";
import {
  DEFAULT_RESOURCES,
  nearestCpu,
  nearestMemoryGi,
  type ResourceSpec,
} from "@/domains/sealos/resources";
import type { Template } from "@/domains/template/schema";
import { primaryDiskGi } from "@/domains/template/schema";

export function CreateSandboxModal({
  open,
  onClose,
  onSaved,
  onNavigateTemplates,
  initialTemplateId = null,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  onNavigateTemplates?: () => void;
  initialTemplateId?: string | null;
}) {
  const { message } = App.useApp();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [regions, setRegions] = useState<RegionPublic[]>([]);
  const [regionId, setRegionId] = useState<RegionPublic["id"] | null>(null);
  const [resources, setResources] = useState<ResourceSpec>(DEFAULT_RESOURCES);
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [createName, setCreateName] = useState("");
  const [createTags, setCreateTags] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [createEnvText, setCreateEnvText] = useState("");
  const [createIdle, setCreateIdle] = useState({
    autoShutdown: false,
    idleMinutes: 5,
  });

  function applyTemplate(tpl: Template) {
    setTemplateId(tpl.id);
    setResources({
      cpu: nearestCpu(tpl.cpu),
      memoryGi: nearestMemoryGi(tpl.memoryGi),
      diskGi: primaryDiskGi(tpl.storage),
    });
    setCreateEnvText(formatEnvText(tpl.env ?? []));
    setCreateIdle({
      autoShutdown: tpl.autoShutdown ?? false,
      idleMinutes: tpl.idleMinutes ?? 5,
    });
  }

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void Promise.all([trpc.templates.list.query(), trpc.regions.list.query()])
      .then(([tplRes, regionRes]) => {
        if (cancelled) return;
        if (tplRes.list.length === 0) {
          message.warning("请先创建模板，再创建沙箱");
          onClose();
          onNavigateTemplates?.();
          return;
        }
        if (regionRes.list.length === 0) {
          message.error(
            "尚未配置 Sealos 区域，请联系管理员在「系统设置」中填写",
          );
          onClose();
          return;
        }
        setTemplates(tplRes.list);
        setRegions(regionRes.list);
        const preferred =
          regionRes.list.find((r) => r.isDefault) ?? regionRes.list[0]!;
        setRegionId(preferred.id);
        const preferredTemplate =
          (initialTemplateId
            ? tplRes.list.find((item) => item.id === initialTemplateId)
            : undefined) ?? tplRes.list[0]!;
        applyTemplate(preferredTemplate);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        message.error(err instanceof Error ? err.message : "加载失败");
        onClose();
      });
    return () => {
      cancelled = true;
    };
    // 浮层挂载时加载一次。列表自动刷新会重渲染，不能把 onClose 放进依赖。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialTemplateId]);

  function onSelectTemplate(id: string) {
    const tpl = templates.find((t) => t.id === id);
    if (tpl) applyTemplate(tpl);
  }

  async function create() {
    if (!templateId) {
      message.error("请选择模板");
      return;
    }
    if (!regionId) {
      message.error("请选择区域");
      return;
    }
    const name = createName.trim();
    if (name) {
      if (name.length > 48 || !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(name)) {
        message.error(
          "ID 只能包含小写字母、数字和连字符，长度 1–48，且首尾为字母或数字",
        );
        return;
      }
    }
    const parsedTags = TagsSchema.safeParse(createTags);
    if (!parsedTags.success) {
      message.error(parsedTags.error.issues[0]?.message ?? "标签无效");
      return;
    }
    const parsedEnv = parseEnvText(createEnvText);
    if (!parsedEnv.ok) {
      setAdvancedOpen(true);
      message.error(parsedEnv.error);
      return;
    }
    setCreating(true);
    try {
      await trpc.sandboxes.create.mutate({
        templateId,
        regionId,
        cpu: resources.cpu,
        memoryGi: resources.memoryGi,
        diskGi: resources.diskGi,
        env: parsedEnv.env,
        tags: parsedTags.data,
        autoShutdown: createIdle.autoShutdown,
        idleMinutes: createIdle.idleMinutes,
        ...(name ? { name } : {}),
      });
      message.success("沙箱已创建");
      onSaved();
    } catch (err) {
      message.error(err instanceof Error ? err.message : "创建失败");
    } finally {
      setCreating(false);
    }
  }

  return (
    <Modal
      title="新建沙箱"
      open={open}
      onCancel={() => {
        if (!creating) onClose();
      }}
      centered
      destroyOnHidden
      width={560}
      confirmLoading={creating}
      okText="创建"
      cancelText="取消"
      okButtonProps={{ disabled: !templateId || !regionId }}
      cancelButtonProps={{ disabled: creating }}
      onOk={() => void create()}
    >
      <Form
        layout="horizontal"
        disabled={creating}
        labelCol={{ flex: "88px" }}
        wrapperCol={{ flex: 1 }}
        labelAlign="right"
        colon={false}
      >
        <Form.Item label="区域" required>
          <Select
            value={regionId}
            placeholder="请选择区域"
            options={regions.map((r) => ({
              value: r.id,
              label: r.isDefault ? `${r.name}（默认）` : r.name,
            }))}
            onChange={setRegionId}
          />
        </Form.Item>
        <Form.Item label="模板" required>
          <Select
            value={templateId}
            placeholder="请选择模板"
            options={templates.map((t) => ({
              value: t.id,
              label: `${t.name}（${t.id}）`,
            }))}
            onChange={onSelectTemplate}
          />
        </Form.Item>
        <Form.Item label="沙箱 ID">
          <Input
            value={createName}
            placeholder="留空则自动生成"
            maxLength={48}
            onChange={(e) => setCreateName(e.target.value.toLowerCase())}
          />
        </Form.Item>
        <Form.Item label="标签">
          <Select
            mode="tags"
            value={createTags}
            placeholder="输入后回车，可添加多个"
            tokenSeparators={[","]}
            open={false}
            suffixIcon={null}
            onChange={(values: string[]) =>
              setCreateTags(values.map((value) => value.trim()).filter(Boolean))
            }
          />
        </Form.Item>
        <Collapse
          ghost
          size="small"
          activeKey={advancedOpen ? ["advanced"] : []}
          onChange={(keys) => {
            const next = Array.isArray(keys) ? keys : [keys];
            setAdvancedOpen(next.includes("advanced"));
          }}
          items={[
            {
              key: "advanced",
              label: "高级配置",
              children: (
                <Space
                  orientation="vertical"
                  size={20}
                  style={{ width: "100%" }}
                >
                  <div>
                    <Typography.Text
                      strong
                      style={{ display: "block", marginBottom: 10 }}
                    >
                      环境变量
                    </Typography.Text>
                    <EnvTextEditor
                      value={createEnvText}
                      disabled={creating}
                      onChange={setCreateEnvText}
                    />
                  </div>
                  <div>
                    <Typography.Text
                      strong
                      style={{ display: "block", marginBottom: 10 }}
                    >
                      规格
                    </Typography.Text>
                    <ResourceConfig
                      value={resources}
                      onChange={setResources}
                      disabled={creating}
                      showDisk={false}
                    />
                    <div style={{ marginTop: 28 }}>
                      <IdleShutdownConfig
                        value={createIdle}
                        onChange={setCreateIdle}
                        disabled={creating}
                        layout="stack"
                      />
                    </div>
                  </div>
                </Space>
              ),
            },
          ]}
        />
      </Form>
    </Modal>
  );
}
