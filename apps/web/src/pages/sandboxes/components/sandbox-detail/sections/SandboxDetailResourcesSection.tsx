import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { ConsoleSelect } from "@/shared/ui/console/ConsoleSelect";
import { cn } from "@/shared/lib/cn";
import type { Sandbox } from "@/domains/sandbox/schema";
import {
  CPU_OPTIONS,
  MEMORY_OPTIONS,
  type ResourceSpec,
} from "@/domains/sealos/resources";
import {
  consoleFieldInput,
  consoleSwitch,
  sdcKv,
  sdcKvItem,
  sdcLabel,
  sdcValue,
} from "../styles";

export function SandboxDetailResourcesSection({
  sandbox,
  resources,
  autoShutdown,
  idleMinutes,
  actionsDisabled,
  resourcesDirtyRef,
  idleDirtyRef,
  setResources,
  setAutoShutdown,
  setIdleMinutes,
  onClearFormError,
}: {
  sandbox: Sandbox;
  resources: ResourceSpec;
  autoShutdown: boolean;
  idleMinutes: number;
  actionsDisabled: boolean;
  resourcesDirtyRef: MutableRefObject<boolean>;
  idleDirtyRef: MutableRefObject<boolean>;
  setResources: Dispatch<SetStateAction<ResourceSpec | null>>;
  setAutoShutdown: Dispatch<SetStateAction<boolean>>;
  setIdleMinutes: Dispatch<SetStateAction<number>>;
  onClearFormError: () => void;
}) {
  return (
    <div className={sdcKv}>
      <div className={sdcKvItem}>
        <div className={sdcLabel}>CPU</div>
        <ConsoleSelect
          value={resources.cpu}
          disabled={actionsDisabled}
          options={CPU_OPTIONS.map((cpu) => ({
            value: cpu,
            label: `${cpu} 核`,
          }))}
          onChange={(cpu) => {
            resourcesDirtyRef.current = true;
            setResources((current) =>
              current ? { ...current, cpu } : current,
            );
            onClearFormError();
          }}
        />
      </div>
      <div className={sdcKvItem}>
        <div className={sdcLabel}>内存</div>
        <ConsoleSelect
          value={resources.memoryGi}
          disabled={actionsDisabled}
          options={MEMORY_OPTIONS.map((item) => ({
            value: item.gi,
            label: item.label,
          }))}
          onChange={(memoryGi) => {
            resourcesDirtyRef.current = true;
            setResources((current) =>
              current ? { ...current, memoryGi } : current,
            );
            onClearFormError();
          }}
        />
      </div>
      <div className={sdcKvItem}>
        <div className={sdcLabel}>实例数</div>
        <div className={sdcValue}>{sandbox.replicas}</div>
      </div>
      <div className={sdcKvItem}>
        <div className={sdcLabel}>空闲关机</div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={autoShutdown}
            className={consoleSwitch(autoShutdown)}
            disabled={actionsDisabled}
            onClick={() => {
              idleDirtyRef.current = true;
              setAutoShutdown((value) => !value);
              onClearFormError();
            }}
          />
          <span className="text-[13px] text-console-text">启用空闲自动关机</span>
        </div>
        {autoShutdown ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[13px] text-console-muted [&_input]:h-9 [&_input]:w-[88px]">
            <span>空闲超过</span>
            <input
              className={cn(consoleFieldInput, "h-9")}
              type="number"
              min={5}
              max={10080}
              value={idleMinutes}
              disabled={actionsDisabled}
              onChange={(e) => {
                idleDirtyRef.current = true;
                setIdleMinutes(
                  Math.min(10080, Math.max(5, Number(e.target.value) || 5)),
                );
                onClearFormError();
              }}
            />
            <span>分钟后关机</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}