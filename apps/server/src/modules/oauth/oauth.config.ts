function positiveInt(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

/** OAuth 授权配置。issuer 来自环境变量，客户端由管理员在控制台注册。 */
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
