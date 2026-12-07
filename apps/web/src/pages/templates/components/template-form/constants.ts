export const PORT_PROTOCOLS = [
  { value: "http", label: "HTTP" },
  { value: "grpc", label: "GRPC" },
  { value: "ws", label: "WS" },
  { value: "tcp", label: "TCP" },
  { value: "udp", label: "UDP" },
  { value: "sctp", label: "SCTP" },
] as const;