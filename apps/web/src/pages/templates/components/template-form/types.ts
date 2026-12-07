import type { TemplateFormState } from "../../template-form-model";

export type FieldErrors = Partial<
  Record<
    | "name"
    | "image"
    | "registryServer"
    | "registryUsername"
    | "registryPassword"
    | "createId",
    string
  >
>;

export type TemplateFormBindings = {
  form: TemplateFormState;
  patch: (partial: Partial<TemplateFormState>) => void;
  saving: boolean;
  errors: FieldErrors;
  clearError: (key: keyof FieldErrors) => void;
  editingId: string | null;
};