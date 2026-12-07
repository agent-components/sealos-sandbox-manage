import type { ReactNode } from "react";
import {
  tfcError,
  tfcField,
  tfcHint,
  tfcLabel,
  tfcRequired,
} from "@/shared/ui/console/form-styles";

export function ConsoleFormField({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className={tfcField}>
      <div className={tfcLabel}>
        {label}
        {required ? <span className={tfcRequired}> *</span> : null}
      </div>
      {children}
      {error ? <div className={tfcError}>{error}</div> : null}
      {!error && hint ? <div className={tfcHint}>{hint}</div> : null}
    </div>
  );
}
