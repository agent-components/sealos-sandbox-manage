import type { SandboxState } from '@/modules/sandbox/schema';

const STATUS_UI: Record<
  SandboxState,
  { label: string; className: string }
> = {
  running: { label: '运行中', className: 'sandboxes-console-status-running' },
  stopped: { label: '已停止', className: 'sandboxes-console-status-stopped' },
  error: { label: '异常', className: 'sandboxes-console-status-error' },
  starting: { label: '创建中', className: 'sandboxes-console-status-starting' },
};

export function SandboxStatusPill({ state }: { state: SandboxState }) {
  const item = STATUS_UI[state];
  return (
    <span className={`sandboxes-console-status ${item.className}`}>
      <i className="sandboxes-console-status-dot" aria-hidden />
      {item.label}
    </span>
  );
}
