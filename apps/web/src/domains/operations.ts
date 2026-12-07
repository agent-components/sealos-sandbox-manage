const OPERATION_LABEL: Record<string, string> = {
  listSandboxes: "查看沙箱列表",
  createSandbox: "创建沙箱",
  getSandbox: "查看沙箱",
  deleteSandbox: "删除沙箱",
  syncSandboxFromTemplate: "同步模板",
  stopSandbox: "关机",
  resumeSandbox: "开机",
  runSandboxCommand: "执行命令",
  getSandboxArtifact: "下载产物",
  getBilling: "用量账单",
  fsRead: "读取文件",
  fsWrite: "写入文件",
  fsEdit: "编辑文件",
  fsDelete: "删除文件",
  fsGrep: "搜索文件",
  fsGlob: "匹配文件",
  fsExec: "容器内执行",
};

/** 调用日志中的 operation 展示名。 */
export function operationLabel(name: string) {
  return OPERATION_LABEL[name] ?? name;
}
