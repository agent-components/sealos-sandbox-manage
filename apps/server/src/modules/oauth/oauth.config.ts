function positiveInt(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

/** OAuth 授权配置。issuer 与客户端均来自环境变量/数据库，代码里不写死域名。 */
export const oauthConfig = {
  /** 功能总开关 */
  enabled: process.env.OAUTH_ENABLED !== "false",
  /** issuer（沙箱服务自身地址） */
  issuer: (process.env.PUBLIC_BASE_URL ?? "").trim().replace(/\/+$/, ""),
  accessTokenTtlSec: positiveInt("OAUTH_ACCESS_TOKEN_TTL", 3600),
  refreshTokenTtlSec: positiveInt("OAUTH_REFRESH_TOKEN_TTL", 30 * 24 * 60 * 60),
  codeTtlSec: positiveInt("OAUTH_CODE_TTL", 60),
  /** 允许回环地址任意端口（桌面端 Authorization Code + PKCE） */
  allowLoopback: process.env.OAUTH_ALLOW_LOOPBACK !== "false",
};

/** 客户端初始化数据：只有配置了才写入，缺省不创建任何 client。 */
export function bootstrapClientConfig() {
  const clientId = process.env.OAUTH_CLIENT_ID?.trim();
  if (!clientId) return null;
  const redirectUris = splitList(process.env.OAUTH_CLIENT_REDIRECT_URIS);
  if (redirectUris.length === 0) return null;
  return {
    clientId,
    name: process.env.OAUTH_CLIENT_NAME?.trim() || clientId,
    description: process.env.OAUTH_CLIENT_DESCRIPTION?.trim() || null,
    redirectUris,
    allowedScopes: splitList(process.env.OAUTH_CLIENT_SCOPES),
  };
}

function splitList(value?: string): string[] {
  return (value ?? "")
    .split(/[,\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}
