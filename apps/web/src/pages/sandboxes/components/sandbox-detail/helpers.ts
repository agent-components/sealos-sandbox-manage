import type { SandboxEnv, SandboxPort } from "@/domains/sandbox/schema";
import { normalizeEnv } from "@/domains/sandbox/template-apply-diff";
import type { PortDraft } from "./types";

export function sameTags(left: string[], right: string[]) {
  if (left.length !== right.length) return false;
  return left.every((tag, index) => tag === right[index]);
}

export function sameEnv(left: SandboxEnv[], right: SandboxEnv[]) {
  const a = normalizeEnv(left);
  const b = normalizeEnv(right);
  if (a.length !== b.length) return false;
  return a.every(
    (item, index) =>
      item.name === b[index]?.name && item.value === b[index]?.value,
  );
}

export function samePorts(left: PortDraft[], right: SandboxPort[]) {
  if (left.length !== right.length) return false;
  return left.every((port, index) => {
    const other = right[index];
    return (
      !!other &&
      port.number === other.number &&
      (port.protocol || "http") === (other.protocol || "http") &&
      Boolean(port.isPublic) === Boolean(other.isPublic)
    );
  });
}

export function portsFromSandbox(ports: SandboxPort[] | undefined): PortDraft[] {
  const list = ports?.length
    ? ports
    : [
        {
          number: 80,
          protocol: "http" as const,
          isPublic: true,
          publicAddress: null,
          privateAddress: null,
        },
      ];
  return list.map((port, index) => ({
    ...port,
    protocol: port.protocol || "http",
    isPublic: port.isPublic ?? true,
    publicAddress: port.publicAddress ?? null,
    privateAddress: port.privateAddress ?? null,
    key: `port-${index}-${port.number}`,
  }));
}

export function formatCreatedAt(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${month}月${day}日 ${hh}:${mm}`;
}

export function formatRunningDuration(
  startedAt?: string | null,
  nowMs = Date.now(),
) {
  if (!startedAt) return "—";
  const start = Date.parse(startedAt);
  if (!Number.isFinite(start)) return "—";
  const totalSec = Math.max(0, Math.floor((nowMs - start) / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  if (hours > 0) return `${hours}小时${minutes}分`;
  if (minutes > 0) return `${minutes}分${seconds}秒`;
  return `${seconds}秒`;
}

export function formatStorageUsedPercent(
  usedBytes: number | null | undefined,
  totalBytes: number | null | undefined,
) {
  if (
    usedBytes == null ||
    totalBytes == null ||
    !Number.isFinite(usedBytes) ||
    !Number.isFinite(totalBytes) ||
    usedBytes < 0 ||
    totalBytes <= 0
  ) {
    return "—";
  }
  const percent = (usedBytes / totalBytes) * 100;
  if (percent > 0 && percent < 0.1) return "<0.1%";
  return `${percent.toFixed(percent >= 10 ? 0 : 1)}%`;
}