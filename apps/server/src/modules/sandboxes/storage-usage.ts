import { requireUser, resolveSandboxRegion } from '../auth/resolve';
import { execInPod } from '../sealos/kube';
import { createLaunchpadClient } from '../sealos/launchpad';
import { resolveRunningSandbox } from './command';

export type StorageUsageItem = {
  path: string;
  usedBytes: number | null;
  totalBytes: number | null;
  error: string | null;
};

export type StorageUsageReport = {
  items: StorageUsageItem[];
  checkedAt: string;
  detail: string | null;
};

function shellSingleQuote(value: string) {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

function buildScanCommand(paths: string[]) {
  const listed = paths.map(shellSingleQuote).join(' ');
  return `
set -- ${listed}
for p in "$@"; do
  if [ ! -e "$p" ]; then
    printf 'MISSING\\t%s\\n' "$p"
    continue
  fi
  line=$(df -Pk "$p" 2>/dev/null | awk 'NR==2 {print $2"\\t"$3}')
  if [ -z "$line" ]; then
    line=$(df -k "$p" 2>/dev/null | awk 'NR==2 {print $2"\\t"$3}')
  fi
  if [ -z "$line" ]; then
    printf 'ERROR\\t%s\\n' "$p"
    continue
  fi
  total_kb=$(printf '%s' "$line" | awk -F '\\t' '{print $1+0}')
  used_kb=$(printf '%s' "$line" | awk -F '\\t' '{print $2+0}')
  printf 'OK\\t%s\\t%s\\t%s\\n' "$used_kb" "$total_kb" "$p"
done
`.trim();
}

function parseScan(stdout: string, paths: string[]): StorageUsageItem[] {
  const byPath = new Map<string, StorageUsageItem>();
  for (const path of paths) {
    byPath.set(path, {
      path,
      usedBytes: null,
      totalBytes: null,
      error: '未返回占用数据',
    });
  }

  for (const raw of stdout.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split('\t');
    const kind = parts[0];
    if (kind === 'OK' && parts.length >= 4) {
      const usedKb = Number(parts[1]);
      const totalKb = Number(parts[2]);
      const path = parts.slice(3).join('\t');
      if (!byPath.has(path)) continue;
      byPath.set(path, {
        path,
        usedBytes: Number.isFinite(usedKb) ? usedKb * 1024 : null,
        totalBytes: Number.isFinite(totalKb) ? totalKb * 1024 : null,
        error: null,
      });
      continue;
    }
    if (kind === 'MISSING' && parts.length >= 2) {
      const path = parts.slice(1).join('\t');
      if (!byPath.has(path)) continue;
      byPath.set(path, {
        path,
        usedBytes: null,
        totalBytes: null,
        error: '路径不存在',
      });
      continue;
    }
    if (kind === 'ERROR' && parts.length >= 2) {
      const path = parts.slice(1).join('\t');
      if (!byPath.has(path)) continue;
      byPath.set(path, {
        path,
        usedBytes: null,
        totalBytes: null,
        error: '无法读取占用',
      });
    }
  }

  return paths.map(
    (path) =>
      byPath.get(path) ?? {
        path,
        usedBytes: null,
        totalBytes: null,
        error: '未返回占用数据',
      },
  );
}

export async function inspectStorageUsage(id: string): Promise<StorageUsageReport> {
  await requireUser();
  const region = await resolveSandboxRegion(id);
  const client = createLaunchpadClient({
    kubeconfig: region.kubeconfig,
    baseUrl: region.launchpadBase,
  });
  const app = await client.getApp(id);
  const paths = (app.storage ?? [])
    .map((item) => item.path?.trim() || '')
    .filter((path) => path.startsWith('/'));

  if (paths.length === 0) {
    return {
      items: [],
      checkedAt: new Date().toISOString(),
      detail: null,
    };
  }

  const target = await resolveRunningSandbox(id);
  const scan = await execInPod(target.kubeconfig, {
    pod: target.pod,
    container: target.container,
    command: ['/bin/sh', '-c', buildScanCommand(paths)],
    timeoutMs: 20_000,
  });

  const items = parseScan(scan.stdout, paths);
  let detail: string | null = null;
  if (scan.exitCode !== 0 && items.every((item) => item.usedBytes === null)) {
    detail = scan.stderr.trim() || '读取挂载卷占用失败';
  }

  return {
    items,
    checkedAt: new Date().toISOString(),
    detail,
  };
}
