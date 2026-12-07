import { consoleSectionNavItem, consoleSurface } from "@/shared/ui/console/control";
import { cn } from "@/shared/lib/cn";
import { SECTIONS, type SettingsSection } from "../settings-helpers";

type SettingsSectionNavProps = {
  section: SettingsSection;
  onSectionChange: (section: SettingsSection) => void;
};

export function SettingsSectionNav({
  section,
  onSectionChange,
}: SettingsSectionNavProps) {
  return (
    <nav
      className={cn(consoleSurface, "flex flex-col gap-0.5 py-2")}
      aria-label="设置分区"
    >
      {SECTIONS.map((item) => (
        <button
          key={item.key}
          type="button"
          className={consoleSectionNavItem(section === item.key)}
          aria-current={section === item.key ? "page" : undefined}
          onClick={() => onSectionChange(item.key)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}