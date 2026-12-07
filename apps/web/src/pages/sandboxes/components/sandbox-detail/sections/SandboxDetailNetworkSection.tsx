import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import { ConsoleSelect } from "@/shared/ui/console/ConsoleSelect";
import { cn } from "@/shared/lib/cn";
import { PORT_PROTOCOLS } from "../constants";
import {
  consoleFieldInput,
  consoleSwitch,
  sdcAddRow,
  sdcHint,
  sdcKv,
  sdcPortsEditGrid,
  sdcTableHead,
  sdcTableRow,
  sdcTableWrap,
} from "../styles";
import type { PortDraft } from "../types";

export function SandboxDetailNetworkSection({
  ports,
  actionsDisabled,
  portsDirtyRef,
  setPorts,
  onClearFormError,
}: {
  ports: PortDraft[];
  actionsDisabled: boolean;
  portsDirtyRef: MutableRefObject<boolean>;
  setPorts: Dispatch<SetStateAction<PortDraft[]>>;
  onClearFormError: () => void;
}) {
  return (
    <div className={sdcKv}>
      <div className={sdcTableWrap}>
        <div className={cn(sdcTableHead, sdcPortsEditGrid, "grid")}>
          <span>端口号</span>
          <span>协议</span>
          <span>公网访问</span>
          <span />
        </div>
        {ports.map((port, index) => (
          <div key={port.key} className={cn(sdcTableRow, sdcPortsEditGrid)}>
            <input
              className={cn(consoleFieldInput, "h-9")}
              type="number"
              min={1}
              max={65535}
              value={port.number}
              disabled={actionsDisabled}
              onChange={(e) => {
                portsDirtyRef.current = true;
                const next = [...ports];
                next[index] = {
                  ...next[index]!,
                  number: Number(e.target.value) || 80,
                };
                setPorts(next);
                onClearFormError();
              }}
            />
            <ConsoleSelect
              value={port.protocol || "http"}
              disabled={actionsDisabled}
              triggerClassName="h-9"
              options={PORT_PROTOCOLS.map((item) => ({
                value: item.value,
                label: item.label,
              }))}
              onChange={(protocol) => {
                portsDirtyRef.current = true;
                const next = [...ports];
                next[index] = {
                  ...next[index]!,
                  protocol,
                };
                setPorts(next);
                onClearFormError();
              }}
            />
            <button
              type="button"
              role="switch"
              aria-checked={port.isPublic ?? true}
              className={consoleSwitch(port.isPublic ?? true)}
              disabled={actionsDisabled}
              onClick={() => {
                portsDirtyRef.current = true;
                const next = [...ports];
                next[index] = {
                  ...next[index]!,
                  isPublic: !(next[index]!.isPublic ?? true),
                };
                setPorts(next);
                onClearFormError();
              }}
            />
            <button
              type="button"
              className="cursor-pointer border-0 bg-transparent p-0 text-xs text-console-danger disabled:cursor-not-allowed disabled:opacity-40"
              disabled={actionsDisabled || ports.length <= 1}
              onClick={() => {
                portsDirtyRef.current = true;
                setPorts(ports.filter((_, i) => i !== index));
                onClearFormError();
              }}
            >
              删除
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className={sdcAddRow}
        disabled={actionsDisabled}
        onClick={() => {
          portsDirtyRef.current = true;
          setPorts([
            ...ports,
            {
              key: `port-${crypto.randomUUID()}`,
              number: 80,
              protocol: "http",
              isPublic: true,
              publicAddress: null,
              privateAddress: null,
            },
          ]);
          onClearFormError();
        }}
      >
        添加端口
      </button>
      {ports.some((port) => port.publicAddress || port.privateAddress) ? (
        <div className={sdcHint}>
          公网 / 内网地址由平台分配，保存后刷新可见。
        </div>
      ) : null}
    </div>
  );
}