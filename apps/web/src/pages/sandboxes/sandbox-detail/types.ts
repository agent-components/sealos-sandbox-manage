import type { SandboxPort } from "@/domains/sandbox/schema";
import type { SECTIONS } from "./constants";

export type SectionKey = (typeof SECTIONS)[number]["key"];
export type BusyKind = "stop" | "resume" | "delete" | "update" | "sync" | null;
export type PortDraft = SandboxPort & { key: string };