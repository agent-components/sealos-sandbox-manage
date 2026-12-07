import { useMemo, type ReactNode } from 'react';
import { AppProvider, useProTheme } from 'listpage-components';
import { readHarnessThemeId } from '@/modules/runtime/harness-query';

export function AntdProvider({ children }: { children: ReactNode }) {
  const defaultThemeId = useMemo(() => readHarnessThemeId() ?? undefined, []);
  const theme = useProTheme({ defaultThemeId });

  return (
    <div className="sandbox-root">
      <AppProvider {...theme.appProviderProps}>{children}</AppProvider>
    </div>
  );
}
