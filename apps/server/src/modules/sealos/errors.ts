export class SealosApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "SealosApiError";
    this.status = status;
    this.details = details;
  }
}

export class AuthError extends Error {
  status: number;
  /** 机器可读错误码，供客户端判断是否刷新令牌 */
  code?: string;
  /** 附加响应头，如 WWW-Authenticate */
  headers?: Record<string, string>;

  constructor(
    message = "未授权",
    status = 401,
    options?: { code?: string; headers?: Record<string, string> }
  ) {
    super(message);
    this.name = "AuthError";
    this.status = status;
    this.code = options?.code;
    this.headers = options?.headers;
  }
}
