import type { Sandbox } from "@/domains/sandbox/schema";
import { cn } from "@/shared/lib/cn";
import { sdcBtnGhost, sdcHint, sdcToolCard } from "../styles";

export function SandboxDetailDiagnoseSection({
  sandbox,
  canUseDiagnose,
  actionsDisabled,
  ideOpening,
  onOpenDesktop,
  onOpenIde,
  onOpenDiskCheck,
}: {
  sandbox: Sandbox;
  canUseDiagnose: boolean;
  actionsDisabled: boolean;
  ideOpening: boolean;
  onOpenDesktop: () => void;
  onOpenIde: () => void;
  onOpenDiskCheck: () => void;
}) {
  return (
    <div className="flex max-w-[720px] flex-col gap-4">
      <div className="flex flex-col gap-2.5">
        {sandbox.desktopEnabled ? (
          <div className={sdcToolCard}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="text-sm font-medium text-console-text">桌面</div>
              <div className="text-xs leading-normal text-console-muted">
                远程桌面（固定 6080）。沙箱 running
                后桌面服务仍可能稍晚就绪，打开时会自动等待。
              </div>
            </div>
            <button
              type="button"
              className={cn(sdcBtnGhost, "shrink-0 whitespace-nowrap")}
              disabled={!canUseDiagnose || actionsDisabled}
              onClick={onOpenDesktop}
            >
              {canUseDiagnose ? "打开桌面" : "需运行中"}
            </button>
          </div>
        ) : null}
        {sandbox.ideEnabled ? (
          <div className={sdcToolCard}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="text-sm font-medium text-console-text">IDE</div>
              <div className="text-xs leading-normal text-console-muted">
                用 Cursor 远程打开沙箱，改代码深挖。
              </div>
            </div>
            <button
              type="button"
              className={cn(sdcBtnGhost, "shrink-0 whitespace-nowrap")}
              disabled={!canUseDiagnose || actionsDisabled || ideOpening}
              onClick={onOpenIde}
            >
              {ideOpening
                ? "打开中…"
                : canUseDiagnose
                  ? "打开 IDE"
                  : "需运行中"}
            </button>
          </div>
        ) : null}
        <div className={sdcToolCard}>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="text-sm font-medium text-console-text">
              可写层占用
            </div>
            <div className="text-xs leading-normal text-console-muted">
              检查镜像可写层是否逼近 Sealos 100MB 上限（与目录映射 PVC
              无关）。容器异常且怀疑装包撑爆临时盘时使用。
            </div>
          </div>
          <button
            type="button"
            className={cn(sdcBtnGhost, "shrink-0 whitespace-nowrap")}
            disabled={!canUseDiagnose || actionsDisabled}
            onClick={onOpenDiskCheck}
          >
            {canUseDiagnose ? "开始检查" : "需运行中"}
          </button>
        </div>
      </div>
      {!sandbox.desktopEnabled && !sandbox.ideEnabled ? (
        <div className={sdcHint}>
          当前沙箱未配置桌面（6080 + NOVNC_TOKEN）或 IDE（22
          公网）前置条件，仅保留可写层占用检查。
        </div>
      ) : null}
    </div>
  );
}