import { protectedProcedure, router } from '../../trpc/trpc';
import { toTrpcError } from '../errors/map';
import * as overviewService from './overview.service';

export const overviewRouter = router({
  get: protectedProcedure.query(async ({ ctx }) => {
    try {
      return await overviewService.getOverview(ctx.user.username);
    } catch (error) {
      throw toTrpcError(error);
    }
  }),
});
