import { TRPCError } from "@trpc/server";
import { publicProcedure, protectedProcedure, router } from "../../trpc/trpc";
import { changePasswordInputSchema, loginInputSchema } from "./auth.schema";
import {
  changePassword,
  loginWithPassword,
  logoutWithToken,
} from "./auth.service";
import { readUserToken } from "./users";
import { toTrpcError } from "../errors/map";

export const authRouter = router({
  login: publicProcedure.input(loginInputSchema).mutation(async ({ input }) => {
    try {
      return await loginWithPassword(input.username, input.password);
    } catch (error) {
      throw toTrpcError(error);
    }
  }),
  me: protectedProcedure.query(({ ctx }) => ctx.user),
  token: protectedProcedure.query(async ({ ctx }) => {
    const token = await readUserToken(ctx.user.username);
    if (!token) {
      throw new TRPCError({ code: "NOT_FOUND", message: "当前用户没有令牌" });
    }
    return { token };
  }),
  logout: protectedProcedure.mutation(async ({ ctx }) => {
    await logoutWithToken(ctx.token);
  }),
  changePassword: protectedProcedure
    .input(changePasswordInputSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        await changePassword(
          ctx.user.username,
          input.currentPassword,
          input.newPassword
        );
      } catch (error) {
        throw toTrpcError(error);
      }
    }),
});
