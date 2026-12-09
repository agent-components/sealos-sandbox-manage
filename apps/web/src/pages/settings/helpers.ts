import type { BillingPrices } from "@/api/types";

export const MAX_RETENTION_DAYS = 3650;

export type SettingsSection = "cluster" | "logs" | "clients";

export const SECTIONS: { key: SettingsSection; label: string }[] = [
  { key: "cluster", label: "集群" },
  { key: "logs", label: "日志保留" },
  { key: "clients", label: "应用" },
];

export const PRICE_FIELDS: { key: keyof BillingPrices; label: string }[] = [
  { key: "cpu", label: "CPU（元/核·小时）" },
  { key: "memory", label: "内存（元/GB·小时）" },
  { key: "storage", label: "存储（元/GB·小时）" },
  { key: "port", label: "公网端口（元/个·小时）" },
];

export function parseRetentionDays(raw: string) {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > MAX_RETENTION_DAYS)
    return null;
  return value;
}

export function sanitizePrice(raw: string) {
  const cleaned = raw.replace(/[^\d.]/g, "");
  const dot = cleaned.indexOf(".");
  if (dot < 0) return cleaned.slice(0, 8);
  return `${cleaned.slice(0, dot).slice(0, 8)}.${cleaned
    .slice(dot + 1)
    .replace(/\./g, "")
    .slice(0, 8)}`;
}

export function parsePrice(raw: string) {
  const text = raw.trim();
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0) return null;
  return value;
}

export function formatTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("zh-CN", { hour12: false });
}