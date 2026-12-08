import {
  authenticateUser,
  clearUserToken,
  issueUserToken,
  updateUserPassword,
  type PublicUser,
} from "../auth/users";
import { AuthError } from "../sealos/errors";

export async function loginWithPassword(
  username: string,
  password: string
): Promise<{ user: PublicUser; token: string }> {
  const user = await authenticateUser(username.trim(), password);
  if (!user) {
    throw new AuthError("用户名或密码错误");
  }
  const token = await issueUserToken(user.username);
  return { user, token };
}

export async function changePassword(
  username: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  if (currentPassword === newPassword) {
    throw new AuthError("新密码不能与当前密码相同", 400);
  }
  const updated = await updateUserPassword(
    username,
    currentPassword,
    newPassword
  );
  if (!updated) {
    throw new AuthError("当前密码不正确", 400);
  }
}

export async function logoutWithToken(token: string | null): Promise<void> {
  if (!token) return;
  await clearUserToken(token);
}
