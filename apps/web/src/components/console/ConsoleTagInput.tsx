import { useState, type KeyboardEvent } from 'react';
import './console-tag-input.css';

export function ConsoleTagInput({
  value,
  disabled,
  invalid,
  placeholder = '输入后回车，可添加多个',
  onChange,
}: {
  value: string[];
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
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
    <div className={`console-tag-input${invalid ? ' is-invalid' : ''}`}>
      {value.map((tag) => (
        <span key={tag} className="console-tag-input-chip">
          {tag}
          <button
            type="button"
            aria-label={`移除 ${tag}`}
            disabled={disabled}
            onClick={() => onChange(value.filter((item) => item !== tag))}
          >
            ×
          </button>
        </span>
      ))}
      <input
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
