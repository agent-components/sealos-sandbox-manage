export const BILLING_METRICS: Array<{
  costKey: "cpuCost" | "memoryCost" | "storageCost" | "portCost";
  label: string;
  color: string;
}> = [
  { costKey: "cpuCost", label: "CPU", color: "#0e8f80" },
  { costKey: "memoryCost", label: "内存", color: "#3d7a9a" },
  { costKey: "storageCost", label: "存储", color: "#8aa0ae" },
  { costKey: "portCost", label: "端口", color: "#c47b4a" },
];