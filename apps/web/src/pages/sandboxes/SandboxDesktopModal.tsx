import { useEffect, useState } from "react";
import { CloseOutlined } from "@ant-design/icons";
import { Alert, Button, Flex, Modal, Spin, Typography } from "antd";
import { trpc } from "@/api/trpc";
import {
  SANDBOX_DESKTOP_HEIGHT,
  SANDBOX_DESKTOP_WIDTH,
  sandboxDesktopUrl,
} from "@/domains/sandbox/desktop";

type Props = {
  sandboxId: string;
  open: boolean;
  onClose: () => void;
};

const VIEW_GUTTER = 48;
const HEADER_HEIGHT = 48;
/** Sealos running 后，6080/noVNC 仍可能晚几秒到一分钟才有公网地址。 */
const READY_POLL_MS = 3_000;
const READY_TIMEOUT_MS = 90_000;

/** 在视口里放下一块 1920×1080 的画面，并给出等比缩放。 */
function fitDesktop(viewportWidth: number, viewportHeight: number) {
  const maxWidth = Math.max(320, viewportWidth - VIEW_GUTTER);
  const maxHeight = Math.max(180, viewportHeight - VIEW_GUTTER - HEADER_HEIGHT);
  const width = Math.min(
    maxWidth,
    Math.floor((maxHeight * SANDBOX_DESKTOP_WIDTH) / SANDBOX_DESKTOP_HEIGHT),
  );
  const height = Math.round(
    (width * SANDBOX_DESKTOP_HEIGHT) / SANDBOX_DESKTOP_WIDTH,
  );
  return {
    width,
    height,
    scale: width / SANDBOX_DESKTOP_WIDTH,
  };
}

function isWaitingForDesktop(error: string) {
  return (
    error.includes("尚无公网地址") ||
    error.includes("请先开机") ||
    error.includes("未就绪")
  );
}

export function SandboxDesktopModal({ sandboxId, open, onClose }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fit, setFit] = useState(() => fitDesktop(1440, 900));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!open) return;
    const update = () =>
      setFit(fitDesktop(window.innerWidth, window.innerHeight));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [open]);

  useEffect(() => {
    if (!open || !sandboxId) {
      setUrl(null);
      setError(null);
      setWaiting(false);
      setLoading(false);
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();

    setUrl(null);
    setError(null);
    setWaiting(false);
    setLoading(true);

    const probe = async () => {
      try {
        const { sandbox } = await trpc.sandboxes.get.query({ id: sandboxId });
        if (cancelled) return;
        const result = sandboxDesktopUrl(sandbox);
        if (result.ok) {
          setUrl(result.url);
          setError(null);
          setWaiting(false);
          setLoading(false);
          return;
        }

        const elapsed = Date.now() - startedAt;
        if (isWaitingForDesktop(result.error) && elapsed < READY_TIMEOUT_MS) {
          setWaiting(true);
          setError(null);
          setLoading(true);
          timer = setTimeout(() => {
            void probe();
          }, READY_POLL_MS);
          return;
        }

        setError(
          isWaitingForDesktop(result.error)
            ? "沙箱已标记运行中，但 6080 桌面服务仍未就绪（公网地址未分配或 noVNC 未起来）。请稍后再试。"
            : result.error,
        );
        setWaiting(false);
        setLoading(false);
      } catch (err: unknown) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "打开桌面失败");
        setWaiting(false);
        setLoading(false);
      }
    };

    void probe();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [open, sandboxId, attempt]);

  return (
    <Modal
      title={
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <span style={{ fontSize: 20, fontWeight: 600, lineHeight: "28px" }}>
            桌面 · {sandboxId}
          </span>
          <button
            type="button"
            className="pro-drawer-icon-btn"
            aria-label="关闭"
            onClick={onClose}
          >
            <CloseOutlined />
          </button>
        </div>
      }
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      width={url ? fit.width : 520}
      centered
      destroyOnHidden
      styles={{
        container: {
          padding: 0,
          overflow: "hidden",
        },
        header: {
          flex: "none",
          margin: 0,
          padding: "8px 16px",
          borderBottom: "1px solid var(--ant-color-border)",
          background: "var(--ant-color-bg-container)",
        },
        body: {
          padding: 0,
          overflow: "hidden",
        },
      }}
    >
      {loading || waiting ? (
        <Flex
          vertical
          align="center"
          justify="center"
          gap={12}
          style={{ minHeight: 180, padding: 24 }}
        >
          <Spin />
          <Typography.Text type="secondary" style={{ textAlign: "center" }}>
            {waiting
              ? "沙箱已运行，正在等待 6080 桌面服务就绪（公网地址 / noVNC）…"
              : "正在连接桌面…"}
          </Typography.Text>
        </Flex>
      ) : error ? (
        <div style={{ padding: 24 }}>
          <Alert
            type="error"
            showIcon
            title={error}
            style={{ marginBottom: 16 }}
          />
          <Button
            type="primary"
            onClick={() => setAttempt((value) => value + 1)}
          >
            重试
          </Button>
        </div>
      ) : url ? (
        <div
          style={{
            width: fit.width,
            height: fit.height,
            overflow: "hidden",
            background: "#000",
            position: "relative",
          }}
        >
          <div
            style={{
              width: SANDBOX_DESKTOP_WIDTH,
              height: SANDBOX_DESKTOP_HEIGHT,
              transform: `scale(${fit.scale})`,
              transformOrigin: "top left",
            }}
          >
            <iframe
              src={url}
              title={`${sandboxId} 桌面`}
              scrolling="no"
              style={{
                display: "block",
                width: SANDBOX_DESKTOP_WIDTH,
                height: SANDBOX_DESKTOP_HEIGHT,
                border: 0,
                background: "#000",
              }}
              allow="clipboard-read; clipboard-write; fullscreen"
            />
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
