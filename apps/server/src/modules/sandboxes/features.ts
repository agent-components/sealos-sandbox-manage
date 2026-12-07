import { SANDBOX_DESKTOP_PORT } from "./desktop";

export type SandboxFeaturePort = {
  number?: number | null;
  isPublic?: boolean | null;
};

export type SandboxFeatureEnv = {
  name?: string | null;
  value?: string | null;
};

export type SandboxFeatures = {
  ideEnabled: boolean;
  desktopEnabled: boolean;
};

const NOVNC_TOKEN_ENV = "NOVNC_TOKEN";
const IDE_PORT = 22;

function hasPublicPort(
  ports: SandboxFeaturePort[] | undefined,
  number: number
) {
  return (ports ?? []).some(
    (port) => port.number === number && port.isPublic !== false
  );
}

function hasNovncToken(env: SandboxFeatureEnv[] | undefined) {
  return (env ?? []).some(
    (item) =>
      (item.name ?? "").trim() === NOVNC_TOKEN_ENV &&
      Boolean((item.value ?? "").trim())
  );
}

/** 根据端口与环境变量推导排查能力（创建/更新时写入记录）。 */
export function deriveSandboxFeatures(
  ports: SandboxFeaturePort[] | undefined,
  env: SandboxFeatureEnv[] | undefined
): SandboxFeatures {
  return {
    ideEnabled: hasPublicPort(ports, IDE_PORT),
    desktopEnabled:
      hasPublicPort(ports, SANDBOX_DESKTOP_PORT) && hasNovncToken(env),
  };
}
