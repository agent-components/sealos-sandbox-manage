import type { ApiPermissionKey } from "../tokens/permissions";

/** 对外暴露的授权范围。新增 operation 时必须同时补 OPERATION_SCOPE。 */
export const OAUTH_SCOPES = [
  "sandbox:read",
  "sandbox:write",
  "sandbox:exec",
  "fs:read",
  "fs:write",
  "fs:exec",
  "template:read",
  "template:write",
  "billing:read",
] as const;

export type OAuthScope = (typeof OAUTH_SCOPES)[number];

const scopeSet = new Set<string>(OAUTH_SCOPES);

export function isOAuthScope(value: string): value is OAuthScope {
  return scopeSet.has(value);
}

type ScopePermission = Record<ApiPermissionKey, OAuthScope>;

/** 穷举映射：permissions 新增 operation 时 TypeScript 会报错，避免漏配。 */
const OPERATION_SCOPE: ScopePermission = {
  listSandboxes: "sandbox:read",
  getSandbox: "sandbox:read",
  getSandboxArtifact: "sandbox:read",
  createSandbox: "sandbox:write",
  deleteSandbox: "sandbox:write",
  stopSandbox: "sandbox:write",
  resumeSandbox: "sandbox:write",
  syncSandboxFromTemplate: "sandbox:write",
  runSandboxCommand: "sandbox:exec",
  fsRead: "fs:read",
  fsGrep: "fs:read",
  fsGlob: "fs:read",
  fsWrite: "fs:write",
  fsEdit: "fs:write",
  fsDelete: "fs:write",
  fsExec: "fs:exec",
  listTemplates: "template:read",
  getTemplate: "template:read",
  createTemplate: "template:write",
  updateTemplate: "template:write",
  deleteTemplate: "template:write",
  getBilling: "billing:read",
};

export function scopeForOperation(operation: string): OAuthScope | null {
  return OPERATION_SCOPE[operation as ApiPermissionKey] ?? null;
}

/** 供授权页分组展示，文案不绑定具体平台。 */
export const OAUTH_SCOPE_GROUPS = [
  {
    title: "沙箱",
    scopes: [
      { scope: "sandbox:read", label: "查看你的沙箱" },
      { scope: "sandbox:write", label: "创建、开机、关机、删除沙箱" },
      { scope: "sandbox:exec", label: "在沙箱内执行命令" },
    ],
  },
  {
    title: "文件",
    scopes: [
      { scope: "fs:read", label: "读取沙箱文件" },
      { scope: "fs:write", label: "修改沙箱文件" },
      { scope: "fs:exec", label: "执行脚本" },
    ],
  },
  {
    title: "模板",
    scopes: [
      { scope: "template:read", label: "查看模板" },
      { scope: "template:write", label: "管理模板" },
    ],
  },
  {
    title: "用量",
    scopes: [{ scope: "billing:read", label: "查看用量与账单" }],
  },
] as const;
