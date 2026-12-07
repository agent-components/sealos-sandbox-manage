import type { FilterConfig } from "listpage-components";

export type TemplateFilters = {
  q?: string;
};

export const templateFilters: FilterConfig<TemplateFilters> = {
  items: [
    {
      name: "q",
      label: "关键词",
      placeholder: "名称、ID 或镜像",
    },
  ],
};
