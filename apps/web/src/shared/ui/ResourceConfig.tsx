import { Form, InputNumber, Slider, Space } from "antd";
import { cn } from "@/shared/lib/cn";
import {
  CPU_OPTIONS,
  MEMORY_OPTIONS,
  nearestCpu,
  nearestMemoryGi,
  type ResourceSpec,
} from "@/domains/sealos/resources";

type Props = {
  value: ResourceSpec;
  onChange: (next: ResourceSpec) => void;
  disabled?: boolean;
  /** Sealos quota 不含磁盘；模板侧由独立 storage 配置。沙箱创建/改配可保留。 */
  showDisk?: boolean;
  /** form：模板表单 Form.Item；stack：沙箱详情 / 创建弹窗 */
  layout?: "form" | "stack";
};

const sliderClassName =
  "my-2.5 ml-2 mr-10 mb-[26px] [&_.ant-slider-dot]:hidden [&_.ant-slider-mark-text]:translate-x-0! [&_.ant-slider-mark-text]:text-left [&_.ant-slider-mark-text]:text-xs [&_.ant-slider-mark-text]:whitespace-nowrap";

function sliderMarks(labels: readonly string[]) {
  return Object.fromEntries(labels.map((label, index) => [index, label]));
}

export function ResourceConfig({
  value,
  onChange,
  disabled,
  showDisk = true,
  layout = "stack",
}: Props) {
  const cpuIndex = Math.max(0, CPU_OPTIONS.indexOf(nearestCpu(value.cpu)));
  const memoryIndex = Math.max(
    0,
    MEMORY_OPTIONS.findIndex((m) => m.gi === nearestMemoryGi(value.memoryGi)),
  );
  const cpuLabels = CPU_OPTIONS.map(String);
  const memoryLabels = MEMORY_OPTIONS.map((item) => item.label);

  const cpuSlider = (
    <Slider
      className={sliderClassName}
      min={0}
      max={CPU_OPTIONS.length - 1}
      step={1}
      value={cpuIndex}
      disabled={disabled}
      tooltip={{ formatter: (i) => cpuLabels[i ?? 0] }}
      marks={sliderMarks(cpuLabels)}
      onChange={(i) =>
        onChange({
          ...value,
          cpu: CPU_OPTIONS[i]!,
        })
      }
    />
  );

  const memorySlider = (
    <Slider
      className={sliderClassName}
      min={0}
      max={MEMORY_OPTIONS.length - 1}
      step={1}
      value={memoryIndex}
      disabled={disabled}
      tooltip={{ formatter: (i) => memoryLabels[i ?? 0] }}
      marks={sliderMarks(memoryLabels)}
      onChange={(i) =>
        onChange({
          ...value,
          memoryGi: MEMORY_OPTIONS[i]!.gi,
        })
      }
    />
  );

  const diskControl = (
    <Space.Compact>
      <InputNumber
        min={1}
        max={1000}
        step={1}
        value={value.diskGi}
        disabled={disabled}
        style={{ width: 160 }}
        onChange={(v) =>
          onChange({
            ...value,
            diskGi: Math.min(1000, Math.max(1, Number(v) || 1)),
          })
        }
      />
      <Space.Addon disabled={disabled}>Gi</Space.Addon>
    </Space.Compact>
  );

  if (layout === "form") {
    return (
      <>
        <Form.Item
          label="CPU"
          className="[&.ant-row]:items-start [&_.ant-form-item-control-input]:min-h-auto"
        >
          {cpuSlider}
        </Form.Item>
        <Form.Item
          label="内存"
          className="[&.ant-row]:items-start [&_.ant-form-item-control-input]:min-h-auto"
        >
          {memorySlider}
        </Form.Item>
        {showDisk ? (
          <Form.Item label="本地存储">{diskControl}</Form.Item>
        ) : null}
      </>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-1",
        disabled && "pointer-events-none opacity-[0.55]",
      )}
    >
      <div className="flex items-start gap-3">
        <div className="h-8 w-[72px] shrink-0 font-medium leading-8 text-[rgba(0,0,0,0.88)]">
          CPU
        </div>
        <div className="min-w-0 flex-1">{cpuSlider}</div>
      </div>

      <div className="flex items-start gap-3">
        <div className="h-8 w-[72px] shrink-0 font-medium leading-8 text-[rgba(0,0,0,0.88)]">
          内存
        </div>
        <div className="min-w-0 flex-1">{memorySlider}</div>
      </div>

      {showDisk ? (
        <div className="flex items-start gap-3">
          <div className="h-8 w-[72px] shrink-0 font-medium leading-8 text-[rgba(0,0,0,0.88)]">
            本地存储
          </div>
          <div className="min-w-0 flex-1">{diskControl}</div>
        </div>
      ) : null}
    </div>
  );
}
