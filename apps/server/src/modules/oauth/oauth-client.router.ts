import { TRPCError } from "@trpc/server";
import { adminProcedure, router } from "../../trpc/trpc";
import { toTrpcError } from "../errors/map";
import {
  oauthClientIdInputSchema,
  upsertOAuthClientInputSchema,
} from "./oauth-client.schema";
import {
  OAuthClientError,
  listOAuthClients,
  oauthScopeCatalog,
  removeOAuthClient,
  upsertOAuthClient,
} from "./oauth-client.service";

function rethrow(error: unknown): never {
  if (error instanceof OAuthClientError) {
    throw new TRPCError({
      code:
        error.status === 404
          ? "NOT_FOUND"
          : error.status === 409
            ? "CONFLICT"
            : "BAD_REQUEST",
      message: error.message,
    });
  }
  throw toTrpcError(error);
}

export const oauthClientRouter = router({
  scopes: adminProcedure.query(() => oauthScopeCatalog()),
  list: adminProcedure.query(async () => {
    try {
      return await listOAuthClients();
    } catch (error) {
      rethrow(error);
    }
  }),
  upsert: adminProcedure
    .input(upsertOAuthClientInputSchema)
    .mutation(async ({ input }) => {
      try {
        return await upsertOAuthClient(input);
      } catch (error) {
        rethrow(error);
      }
    }),
  remove: adminProcedure
    .input(oauthClientIdInputSchema)
    .mutation(async ({ input }) => {
      try {
        await removeOAuthClient(input.id);
        return { ok: true as const };
      } catch (error) {
        rethrow(error);
      }
    }),
});
