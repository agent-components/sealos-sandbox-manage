import { cn } from "@/shared/lib/cn";
import type { Sandbox } from "@/domains/sandbox/schema";
import { sdcHint, sdcKv, sdcKvItem, sdcLabel, sdcValue } from "../styles";

type SandboxView = {
  image: Sandbox["image"];
  imageRegistry: Sandbox["imageRegistry"];
  launchCommand: Sandbox["launchCommand"];
  storage: NonNullable<Sandbox["storage"]>;
  configMap: NonNullable<Sandbox["configMap"]>;
};

export function SandboxDetailImageSection({
  view,
  applyTemplatePending,
}: {
  view: SandboxView;
  applyTemplatePending: boolean;
}) {
  return (
    <div className={sdcKv}>
      {applyTemplatePending ? (
        <div className={sdcHint}>已应用最新模板（未保存）</div>
      ) : null}
      <div className={sdcKvItem}>
        <div className={sdcLabel}>镜像名</div>
        <div className={cn(sdcValue, "font-console-mono")}>
          {view.image || "—"}
        </div>
      </div>
      <div className={sdcKvItem}>
        <div className={sdcLabel}>私有镜像仓库</div>
        <div className={sdcValue}>
          {view.imageRegistry ? (
            <>
              <div className={cn(sdcValue, "font-console-mono")}>
                {view.imageRegistry.serverAddress || "已配置"}
              </div>
              {view.imageRegistry.username ? (
                <div className="text-console-muted" style={{ marginTop: 4 }}>
                  用户 {view.imageRegistry.username}
                </div>
              ) : null}
            </>
          ) : (
            "—"
          )}
        </div>
      </div>
    </div>
  );
}