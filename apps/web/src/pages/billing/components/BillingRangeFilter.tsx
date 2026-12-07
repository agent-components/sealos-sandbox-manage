import { ConfigProvider, DatePicker } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import {
  BILLING_PICKER_THEME,
  billingRangePickerClass,
  billingRangePopupClass,
} from "../billingStyles";

type BillingRangeFilterProps = {
  range: [Dayjs, Dayjs];
  onRangeChange: (range: [Dayjs, Dayjs]) => void;
};

export function BillingRangeFilter({
  range,
  onRangeChange,
}: BillingRangeFilterProps) {
  return (
    <div className="flex min-w-0 flex-[1_1_360px] items-center justify-end gap-3 text-[13px] leading-none text-console-muted max-[720px]:flex-wrap">
      <span>统计区间</span>
      <ConfigProvider theme={BILLING_PICKER_THEME}>
        <DatePicker.RangePicker
          className={billingRangePickerClass}
          classNames={{ popup: { root: billingRangePopupClass } }}
          showTime
          allowClear={false}
          separator="至"
          format="YYYY-MM-DD HH:mm:ss"
          value={range}
          placeholder={["开始", "结束"]}
          presets={[
            { label: "本月", value: [dayjs().startOf("month"), dayjs()] },
            {
              label: "近 7 天",
              value: [dayjs().subtract(7, "day"), dayjs()],
            },
            {
              label: "近 30 天",
              value: [dayjs().subtract(30, "day"), dayjs()],
            },
          ]}
          onChange={(value) => {
            if (value?.[0] && value[1]) onRangeChange([value[0], value[1]]);
          }}
        />
      </ConfigProvider>
    </div>
  );
}