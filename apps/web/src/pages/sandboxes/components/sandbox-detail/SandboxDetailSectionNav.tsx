import { cn } from "@/shared/lib/cn";
import { SECTIONS } from "./constants";
import { consoleSurface, sdcNavItem } from "./styles";
import type { SectionKey } from "./types";

export function SandboxDetailSectionNav({
  section,
  onSectionChange,
}: {
  section: SectionKey;
  onSectionChange: (key: SectionKey) => void;
}) {
  return (
    <nav
      className={cn(
        consoleSurface,
        "flex min-h-[480px] flex-col gap-0.5 rounded-console-md py-1 max-[960px]:min-h-0 max-[960px]:flex-row max-[960px]:flex-wrap max-[960px]:gap-1 max-[960px]:p-2",
      )}
      aria-label="沙箱详情分区"
    >
      {SECTIONS.map((item) => (
        <button
          key={item.key}
          type="button"
          className={sdcNavItem(section === item.key)}
          onClick={() => onSectionChange(item.key)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}