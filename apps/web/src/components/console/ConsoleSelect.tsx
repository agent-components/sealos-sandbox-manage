import { useEffect, useId, useRef, useState } from 'react';
import './console-select.css';

export type ConsoleSelectOption<T extends string | number = string> = {
  value: T;
  label: string;
};

export function ConsoleSelect<T extends string | number = string>({
  value,
  options,
  disabled,
  invalid,
  placeholder = '请选择',
  onChange,
}: {
  value: T | '';
  options: ConsoleSelectOption<T>[];
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find((item) => item.value === value);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="console-select" ref={rootRef}>
      <button
        type="button"
        className={[
          'console-select-trigger',
          open ? 'is-open' : '',
          invalid ? 'is-invalid' : '',
          !selected ? 'is-placeholder' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => {
          if (!disabled) setOpen((current) => !current);
        }}
      >
        <span>{selected?.label ?? placeholder}</span>
        <svg className="console-select-caret" width="12" height="12" viewBox="0 0 12 12" aria-hidden>
          <path
            d="M2.5 4.5L6 8L9.5 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <ul id={listId} className="console-select-menu" role="listbox">
          {options.map((item) => {
            const active = item.value === value;
            return (
              <li key={String(item.value)} role="option" aria-selected={active}>
                <button
                  type="button"
                  className={`console-select-option${active ? ' is-active' : ''}`}
                  onClick={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                >
                  <span>{item.label}</span>
                  {active ? (
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
                      <path
                        d="M2.5 6.2L4.8 8.5L9.5 3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
