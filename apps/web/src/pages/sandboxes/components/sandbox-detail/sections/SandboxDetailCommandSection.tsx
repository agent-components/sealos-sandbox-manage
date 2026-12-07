import { cn } from "@/shared/lib/cn";
import type { Sandbox } from "@/domains/sandbox/schema";
import { sdcKv, sdcKvItem, sdcLabel, sdcValue } from "../styles";

type SandboxView = {
  image: Sandbox["image"];
  imageRegistry: Sandbox["imageRegistry"];
  launchCommand: Sandbox["launchCommand"];
  storage: NonNullable<Sandbox["storage"]>;
  configMap: NonNullable<Sandbox["configMap"]>;
};

export function SandboxDetailCommandSection({ view }: { view: SandboxView }) {
  return (
    <div className={sdcKv}>
      <div className={sdcKvItem}>
        <div className={sdcLabel}>Command</div>
        <div className={cn(sdcValue, "font-console-mono")}>
          {view.launchCommand?.command?.trim() || "—"}
        </div>
      </div>
      <div className={sdcKvItem}>
        <div className={sdcLabel}>Args</div>
        <div className={cn(sdcValue, "font-console-mono")}>
          {(view.launchCommand?.args ?? []).join(" ") || "—"}
        </div>
      </div>
    </div>
  );
}