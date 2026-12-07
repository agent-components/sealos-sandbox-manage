import { useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';

export function ConsoleTagInput({
  value,
  disabled,
  invalid,
  placeholder = '输入后回车，可添加多个',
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
  const [draft, setDraft] = useState('');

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
    setDraft('');
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      commit(draft);
      return;
    }
    if (event.key === 'Backspace' && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div
      className={cn(
        'flex min-h-10 flex-wrap items-center gap-2 border border-console-line bg-console-panel py-1.5 px-2.5 focus-within:border-console-accent box-border rounded-[2px]',
        invalid && 'border-console-danger',
        className,
      )}
    >
      {value.map((tag) => (
        <span
          key={tag}
          className="inline-flex h-6 items-center gap-1.5 bg-console-accent-muted py-0 px-2 text-xs leading-none text-console-accent rounded-[2px]"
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
        className="h-[26px] min-w-[140px] flex-1 border-0 bg-transparent text-[13px] text-console-text outline-none placeholder:text-console-placeholder disabled:cursor-not-allowed"
        value={draft}
        disabled={disabled}
        placeholder={value.length ? '继续添加' : placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => commit(draft)}
      />
    </div>
  );
}