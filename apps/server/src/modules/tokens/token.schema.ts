import { z } from 'zod';

export const listTokensInputSchema = z.object({
  current: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(100).optional(),
});

export const createTokenInputSchema = z.object({
  name: z.string().trim().min(1, '请输入名称').max(64, '名称过长'),
});

export const deleteTokenInputSchema = z.object({
  id: z.string().min(1),
});
