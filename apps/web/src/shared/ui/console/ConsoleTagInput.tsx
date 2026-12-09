import { useState, type KeyboardEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { consoleControlChrome, consoleControlInvalid } from "./control";

export function ConsoleTagInput({
  value,
  disabled,
  invalid,
  placeholder = "输入后回车，可添加多个",
  className,
  onChange,
}: {
  value: string[];
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
  className?: string;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");

  function commit(raw: string) {
    const parts = raw
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const merged = [...value];
    for (const part of parts) {
      if (!merged.includes(part)) merged.push(part);
    }
    onChange(merged);
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit(draft);
      return;
    }
    if (event.key === "Backspace" && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div
      className={cn(
        consoleControlChrome,
        "flex min-h-11 flex-wrap items-center gap-1.5 px-3.5 py-2",
        "focus-within:border-console-accent focus-within:bg-white focus-within:shadow-[var(--shadow-console-focus)]",
        "dark:focus-within:bg-[#1c1f26]",
        invalid && consoleControlInvalid,
        className,
      )}
    >
      {value.map((tag) => (
        <span
          key={tag}
          className="inline-flex min-h-6 items-center gap-1 rounded-console-sm bg-console-accent-muted px-2 text-[12px] leading-none text-console-accent"
        >
          {tag}
          <button
            type="button"
            className="cursor-pointer border-0 bg-transparent p-0 text-sm leading-none text-console-muted hover:text-console-text"
            aria-label={`移除 ${tag}`}
            disabled={disabled}
            onClick={() => onChange(value.filter((item) => item !== tag))}
          >
            ×
          </button>
        </span>
      ))}
      <input
        className="h-6 min-w-[8rem] flex-1 border-0 bg-transparent p-0 text-[14px] leading-5 text-console-text outline-none placeholder:text-console-placeholder disabled:cursor-not-allowed"
        value={draft}
        disabled={disabled}
        placeholder={value.length ? "继续添加" : placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => commit(draft)}
      />
    </div>
  );
}
