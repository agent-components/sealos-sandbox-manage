import { sdcBack } from "./styles";

export function SandboxDetailPageHeader({
  onBack,
  error,
}: {
  onBack: () => void;
  error?: string;
}) {
  return (
    <header className="flex items-start justify-between gap-6">
      <div className="flex min-w-0 flex-col gap-2.5">
        <h1 className="m-0 text-[22px] font-semibold leading-[1.15] tracking-[-0.3px] text-console-text">
          沙箱详情
        </h1>
        {error ? (
          <p className="m-0 text-[13px] leading-[1.55] text-console-danger">
            {error}
          </p>
        ) : (
          <p className="m-0 text-[13px] leading-[1.55] text-console-muted">
            查看并编辑配置、输出，并执行停止、启动或回收。
          </p>
        )}
      </div>
      <button type="button" className={sdcBack} onClick={onBack}>
        {error ? "返回" : "返回列表"}
      </button>
    </header>
  );
}