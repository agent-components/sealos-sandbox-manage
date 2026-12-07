export const SECTIONS = [
  { key: "basic", label: "基本信息" },
  { key: "image", label: "镜像配置" },
  { key: "command", label: "运行命令" },
  { key: "resources", label: "资源配置" },
  { key: "network", label: "网络配置" },
  { key: "storage", label: "目录映射" },
  { key: "configMap", label: "文件映射" },
  { key: "env", label: "环境变量" },
  { key: "callLogs", label: "调用日志" },
  { key: "diagnose", label: "排查工具" },
] as const;

export const PORT_PROTOCOLS = [
  { value: "http", label: "HTTP" },
  { value: "grpc", label: "GRPC" },
  { value: "ws", label: "WS" },
  { value: "tcp", label: "TCP" },
  { value: "udp", label: "UDP" },
  { value: "sctp", label: "SCTP" },
] as const;