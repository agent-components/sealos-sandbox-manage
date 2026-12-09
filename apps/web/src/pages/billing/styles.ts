import { theme } from "antd";
import { cn } from "@/shared/lib/cn";

export const BILLING_PICKER_THEME = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorPrimary: "#2563eb",
    colorBgElevated: "#ffffff",
    colorBgContainer: "#ffffff",
    colorBorder: "transparent",
    colorSplit: "rgba(16, 24, 40, 0.08)",
    colorText: "#101828",
    colorTextPlaceholder: "#98a2b3",
    borderRadius: 8,
    fontSize: 13,
    controlHeight: 44,
    motion: false,
  },
  components: {
    DatePicker: {
      activeBorderColor: "transparent",
      hoverBorderColor: "transparent",
      cellActiveWithRangeBg: "rgba(0, 122, 255, 0.12)",
      cellHoverWithRangeBg: "rgba(0, 122, 255, 0.08)",
      cellRangeBorderColor: "transparent",
    },
  },
};

export const billingRangePickerClass = cn(
  "h-11 w-full max-w-[430px] rounded-console-sm border-0 bg-black/[0.04] px-3.5",
  "shadow-none transition-[background-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
  "hover:bg-black/[0.06] focus-within:bg-white focus-within:shadow-[var(--shadow-console-focus)]",
  "dark:bg-white/[0.08] dark:hover:bg-white/[0.12] dark:focus-within:bg-[#2c2c2e]",
  "[&.ant-picker]:border-0 [&.ant-picker]:shadow-none",
  "[&.ant-picker-focused]:border-0 [&.ant-picker-focused]:shadow-none",
  "[&_.ant-picker-active-bar]:bg-console-accent",
  "[&_.ant-picker-input>input]:font-console-mono [&_.ant-picker-input>input]:text-[13px] [&_.ant-picker-input>input]:text-console-text",
  "[&_.ant-picker-separator]:text-console-muted",
  "[&_.ant-picker-suffix]:text-console-muted [&_.ant-picker-suffix_.anticon]:text-console-muted",
);

/* 外壳轻玻璃；内层面板保持实底。不加自定义入场动画，避免与 antd 动效叠闪 */
export const billingRangePopupClass = cn(
  "!rounded-console-md !border-0 !bg-[rgba(255,255,255,0.96)] !p-0",
  "!shadow-[var(--shadow-console-glass)]",
  "backdrop-blur-[16px] backdrop-saturate-150",
  "[transform:translateZ(0)]",
  "[&_.ant-picker-panel-container]:border-0 [&_.ant-picker-panel-container]:bg-transparent [&_.ant-picker-panel-container]:shadow-none",
  "[&_.ant-picker-panels]:border-0",
  "[&_.ant-picker-panel]:border-0 [&_.ant-picker-panel]:bg-transparent",
  "[&_.ant-picker-datetime-panel]:border-0",
  "[&_.ant-picker-time-panel]:border-l [&_.ant-picker-time-panel]:border-[rgba(0,0,0,0.06)]",
  "[&_.ant-picker-presets]:border-r [&_.ant-picker-presets]:border-[rgba(0,0,0,0.06)]",
  "[&_.ant-picker-presets_ul_li]:rounded-console-sm [&_.ant-picker-presets_ul_li]:text-console-text",
  "[&_.ant-picker-presets_ul_li:hover]:!bg-black/[0.04]",
  "[&_.ant-picker-cell-in-view.ant-picker-cell-in-range]:before:!bg-console-accent-muted",
  "[&_.ant-picker-cell-in-view.ant-picker-cell-range-start:not(.ant-picker-cell-range-start-single)]:before:!bg-console-accent-muted",
  "[&_.ant-picker-cell-in-view.ant-picker-cell-range-end:not(.ant-picker-cell-range-end-single)]:before:!bg-console-accent-muted",
  "[&_.ant-picker-cell-in-view.ant-picker-cell-selected_.ant-picker-cell-inner]:!bg-console-accent",
  "[&_.ant-picker-time-panel-cell-selected_.ant-picker-time-panel-cell-inner]:!bg-console-accent-muted",
  "[&_.ant-picker-time-panel-cell-selected_.ant-picker-time-panel-cell-inner]:!text-console-accent",
  "[&_.ant-picker-footer]:border-t [&_.ant-picker-footer]:border-[rgba(0,0,0,0.06)]",
  "[&_.ant-picker-now-btn]:text-console-accent",
  "[&_.ant-picker-ok_button]:h-9 [&_.ant-picker-ok_button]:rounded-console-sm [&_.ant-picker-ok_button]:border-0",
);

export const billingTableGrid =
  "grid grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))_minmax(72px,0.9fr)] items-center gap-3 px-4 max-[720px]:gap-2 max-[720px]:text-xs";