import type { Sandbox } from "@/domains/sandbox/schema";
import { sdcKv, sdcKvItem, sdcLabel, sdcOutputBox } from "../styles";

type SandboxView = {
  image: Sandbox["image"];
  imageRegistry: Sandbox["imageRegistry"];
  launchCommand: Sandbox["launchCommand"];
  storage: NonNullable<Sandbox["storage"]>;
  configMap: NonNullable<Sandbox["configMap"]>;
};

export function SandboxDetailConfigMapSection({ view }: { view: SandboxView }) {
  if (view.configMap.length === 0) {
    return <div className="text-console-muted">暂无文件映射</div>;
  }

  return (
    <div className={sdcKv}>
      {view.configMap.map((item, index) => (
        <div key={`${item.path}-${index}`} className={sdcKvItem}>
          <div className={sdcLabel}>{item.path || "未命名路径"}</div>
          <pre className={sdcOutputBox}>{item.value || "（空）"}</pre>
        </div>
      ))}
    </div>
  );
}