import { db as prisma } from '../../infrastructure/database';
import { listSandboxRecords } from '../sandboxes/record';
import { listTemplatesPage } from '../templates/store';

function startOfLocalDay(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function sandboxIdFromArguments(value: unknown): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const id = (value as Record<string, unknown>).id;
  return typeof id === 'string' && id.trim() ? id : null;
}

export async function getOverview(username: string) {
  const todayStart = startOfLocalDay();
  const now = new Date();
  const callWhere = {
    OR: [{ username }, { username: null }],
    startedAt: { gte: todayStart, lte: now },
  };

  const [records, templatesPage, todayCalls, todayFailures, recentRows] =
    await Promise.all([
      listSandboxRecords({ owner: username }),
      listTemplatesPage({ viewer: username }),
      prisma.callLog.count({ where: callWhere }),
      prisma.callLog.count({ where: { ...callWhere, ok: false } }),
      prisma.callLog.findMany({
        where: {
          OR: [{ username }, { username: null }],
        },
        orderBy: [{ startedAt: 'desc' }, { createdAt: 'desc' }],
        take: 5,
        select: {
          id: true,
          startedAt: true,
          arguments: true,
          operation: true,
          status: true,
          ok: true,
        },
      }),
    ]);

  let running = 0;
  let error = 0;
  let errorSampleName: string | null = null;
  for (const record of records) {
    if (record.state === 'running') running += 1;
    if (record.state === 'error') {
      error += 1;
      if (!errorSampleName) errorSampleName = record.sandboxId;
    }
  }

  const templates = [...templatesPage.list]
    .sort((a, b) => (b.sandboxCount ?? 0) - (a.sandboxCount ?? 0))
    .slice(0, 3)
    .map((item) => ({
      id: item.id,
      name: item.name,
      image: item.image,
      sandboxCount: item.sandboxCount ?? 0,
    }));

  return {
    stats: {
      sandboxTotal: records.length,
      running,
      error,
      errorSampleName,
      templateTotal: templatesPage.total,
      todayCalls,
      todayFailures,
    },
    templates,
    recentCalls: recentRows.map((row) => ({
      id: row.id,
      startedAt: row.startedAt.toISOString(),
      sandboxId: sandboxIdFromArguments(row.arguments),
      operation: row.operation,
      status: row.status,
      ok: row.ok,
    })),
  };
}
