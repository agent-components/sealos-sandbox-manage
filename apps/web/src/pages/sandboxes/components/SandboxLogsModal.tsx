import { useCallback, useEffect, useState } from "react";
import { App, Button, Flex, Select, Space, Typography } from "antd";
import { ProDrawer } from "listpage-components/ProDrawer";
import { trpc } from "@/api/trpc";
type Props = {
  sandboxId: string;
  open: boolean;
  onClose: () => void;
};

export function SandboxLogsModal({ sandboxId, open, onClose }: Props) {
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);
  const [pods, setPods] = useState<
    { name: string; phase: string; container: string; ready: boolean }[]
  >([]);
  const [pod, setPod] = useState<string | null>(null);
  const [logs, setLogs] = useState("");
  const [hint, setHint] = useState<string | undefined>();

  const load = useCallback(
    async (podName?: string | null) => {
      if (!sandboxId) return;
      setLoading(true);
      try {
        const res = await trpc.sandboxes.logs.query({
          id: sandboxId,
          pod: podName || undefined,
          tailLines: 800,
        });
        setPods(res.pods);
        setPod(res.pod);
        setLogs(res.logs);
        setHint("message" in res ? res.message : undefined);
      } catch (err) {
        message.error(err instanceof Error ? err.message : "加载日志失败");
      } finally {
        setLoading(false);
      }
    },
    [sandboxId, message],
  );

  useEffect(() => {
    if (!open) return;
    setLogs("");
    setHint(undefined);
    setPod(null);
    void load();
  }, [open, sandboxId, load]);

  return (
    <ProDrawer
      title={`日志 · ${sandboxId}`}
      open={open}
      size="large"
      closable={false}
      onClose={onClose}
      extra={
        <Space>
          <Button onClick={onClose}>关闭</Button>
          <Button
            type="primary"
            loading={loading}
            onClick={() => void load(pod)}
          >
            刷新
          </Button>
        </Space>
      }
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          minHeight: 0,
          padding: "16px 20px 20px",
        }}
      >
        <Flex align="center" gap={12} style={{ marginBottom: 12 }} wrap>
          <Typography.Text type="secondary">Pod</Typography.Text>
          <Select
            style={{ minWidth: 320 }}
            placeholder={pods.length ? "选择 Pod" : "暂无 Pod"}
            value={pod ?? undefined}
            disabled={!pods.length || loading}
            options={pods.map((p) => ({
              value: p.name,
              label: `${p.name}（${p.phase}）`,
            }))}
            onChange={(value) => {
              setPod(value);
              void load(value);
            }}
          />
        </Flex>
        {hint ? (
          <Typography.Paragraph type="warning" style={{ marginBottom: 8 }}>
            {hint}
          </Typography.Paragraph>
        ) : null}
        <pre className="m-0 min-h-0 flex-1 overflow-auto rounded-console-md border-0 bg-black/[0.04] p-3 font-console-mono text-xs leading-[1.55] break-words whitespace-pre-wrap text-console-text shadow-[var(--shadow-console-soft)] dark:bg-white/[0.06]">
          {loading && !logs ? "加载中…" : logs || "（无日志输出）"}
        </pre>
      </div>
    </ProDrawer>
  );
}
