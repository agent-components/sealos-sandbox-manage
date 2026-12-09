export const API_PERMISSIONS = [
  {
    key: "listTemplates",
    group: "模板",
    label: "列出模板",
    method: "GET",
    path: "/templates",
  },
  {
    key: "getTemplate",
    group: "模板",
    label: "查询模板",
    method: "GET",
    path: "/templates/{id}",
  },
  {
    key: "createTemplate",
    group: "模板",
    label: "创建模板",
    method: "POST",
    path: "/templates",
  },
  {
    key: "updateTemplate",
    group: "模板",
    label: "更新模板",
    method: "PATCH",
    path: "/templates/{id}",
  },
  {
    key: "deleteTemplate",
    group: "模板",
    label: "删除模板",
    method: "DELETE",
    path: "/templates/{id}",
  },
  {
    key: "listSandboxes",
    group: "沙箱",
    label: "列出沙箱",
    method: "GET",
    path: "/sandboxes",
  },
  {
    key: "createSandbox",
    group: "沙箱",
    label: "创建沙箱",
    method: "POST",
    path: "/sandboxes",
  },
  {
    key: "getSandbox",
    group: "沙箱",
    label: "查询沙箱",
    method: "GET",
    path: "/sandboxes/{id}",
  },
  {
    key: "deleteSandbox",
    group: "沙箱",
    label: "删除沙箱",
    method: "DELETE",
    path: "/sandboxes/{id}",
  },
  {
    key: "stopSandbox",
    group: "沙箱",
    label: "停止沙箱",
    method: "POST",
    path: "/sandboxes/{id}/stop",
  },
  {
    key: "resumeSandbox",
    group: "沙箱",
    label: "恢复沙箱",
    method: "POST",
    path: "/sandboxes/{id}/resume",
  },
  {
    key: "syncSandboxFromTemplate",
    group: "沙箱",
    label: "同步模板",
    method: "POST",
    path: "/sandboxes/{id}/sync-template",
  },
  {
    key: "runSandboxCommand",
    group: "沙箱",
    label: "执行命令",
    method: "POST",
    path: "/sandboxes/{id}/commands",
  },
  {
    key: "getSandboxArtifact",
    group: "沙箱",
    label: "下载产物",
    method: "GET",
    path: "/sandboxes/{id}/artifacts",
  },
  {
    key: "fsRead",
    group: "文件",
    label: "读取文件",
    method: "POST",
    path: "/fs/read_file",
  },
  {
    key: "fsWrite",
    group: "文件",
    label: "写入文件",
    method: "POST",
    path: "/fs/write_file",
  },
  {
    key: "fsEdit",
    group: "文件",
    label: "编辑文件",
    method: "POST",
    path: "/fs/edit_file",
  },
  {
    key: "fsDelete",
    group: "文件",
    label: "删除文件",
    method: "POST",
    path: "/fs/delete_file",
  },
  {
    key: "fsGrep",
    group: "文件",
    label: "搜索文件",
    method: "POST",
    path: "/fs/grep_file",
  },
  {
    key: "fsGlob",
    group: "文件",
    label: "匹配文件",
    method: "POST",
    path: "/fs/glob_file",
  },
  {
    key: "fsExec",
    group: "文件",
    label: "执行",
    method: "POST",
    path: "/fs/exec",
  },
  {
    key: "getBilling",
    group: "用量",
    label: "查询用量",
    method: "GET",
    path: "/billing",
  },
] as const;

export type ApiPermissionKey = (typeof API_PERMISSIONS)[number]["key"];

const permissionKeySet = new Set<string>(
  API_PERMISSIONS.map((item) => item.key)
);

export function normalizePermissions(keys: string[]): ApiPermissionKey[] {
  const picked = new Set(keys);
  return API_PERMISSIONS.flatMap((item) =>
    picked.has(item.key) ? [item.key] : []
  );
}

export function isApiPermissionKey(key: string): key is ApiPermissionKey {
  return permissionKeySet.has(key);
}
