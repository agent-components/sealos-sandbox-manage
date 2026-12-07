import { cn } from "@/shared/lib/cn";
import { ConsoleFormField } from "@/shared/ui/console/ConsoleFormField";
import {
  tfcFields,
  tfcInput,
  tfcSwitch,
  tfcSwitchHint,
  tfcSwitchRow,
} from "@/shared/ui/console/form-styles";
import type { TemplateFormBindings } from "../types";

export function TemplateImageSection({
  form,
  patch,
  saving,
  errors,
  clearError,
}: TemplateFormBindings) {
  return (
    <div className={tfcFields}>
      <ConsoleFormField label="镜像名" required error={errors.image}>
        <input
          className={cn(tfcInput, errors.image && "border-console-danger")}
          value={form.image}
          disabled={saving}
          maxLength={256}
          placeholder="例如 python:3.12-slim"
          onChange={(e) => {
            clearError("image");
            patch({ image: e.target.value });
          }}
        />
      </ConsoleFormField>
      <ConsoleFormField label="私有镜像">
        <div className={tfcSwitchRow}>
          <button
            type="button"
            role="switch"
            aria-checked={form.privateImage}
            className={tfcSwitch(form.privateImage)}
            disabled={saving}
            onClick={() => patch({ privateImage: !form.privateImage })}
          />
          <span className={tfcSwitchHint}>
            开启后需填写仓库地址、用户名和密码或 Token
          </span>
        </div>
      </ConsoleFormField>
      {form.privateImage ? (
        <>
          <ConsoleFormField label="仓库地址" required error={errors.registryServer}>
            <input
              className={cn(
                tfcInput,
                errors.registryServer && "border-console-danger",
              )}
              value={form.registryServer}
              disabled={saving}
              placeholder="请输入仓库地址"
              onChange={(e) => {
                clearError("registryServer");
                patch({ registryServer: e.target.value });
              }}
            />
          </ConsoleFormField>
          <ConsoleFormField label="用户名" required error={errors.registryUsername}>
            <input
              className={cn(
                tfcInput,
                errors.registryUsername && "border-console-danger",
              )}
              value={form.registryUsername}
              disabled={saving}
              placeholder="请输入用户名"
              onChange={(e) => {
                clearError("registryUsername");
                patch({ registryUsername: e.target.value });
              }}
            />
          </ConsoleFormField>
          <ConsoleFormField
            label="密码 / Token"
            required
            error={errors.registryPassword}
          >
            <input
              type="password"
              className={cn(
                tfcInput,
                errors.registryPassword && "border-console-danger",
              )}
              value={form.registryPassword}
              disabled={saving}
              placeholder="请输入密码或 Token"
              onChange={(e) => {
                clearError("registryPassword");
                patch({ registryPassword: e.target.value });
              }}
            />
          </ConsoleFormField>
        </>
      ) : null}
    </div>
  );
}