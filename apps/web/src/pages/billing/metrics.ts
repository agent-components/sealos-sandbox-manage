export const BILLING_METRICS: Array<{
  costKey: "cpuCost" | "memoryCost" | "storageCost" | "portCost";
  label: string;
  color: string;
}> = [
  { costKey: "cpuCost", label: "CPU", color: "#2563eb" },
  { costKey: "memoryCost", label: "内存", color: "#60a5fa" },
  { costKey: "storageCost", label: "存储", color: "#93c5fd" },
  { costKey: "portCost", label: "端口", color: "#cbd5e1" },
];