import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ShellBreadcrumbItem } from './utils/shellBreadcrumb';

type ShellBreadcrumbContextValue = {
  override: ShellBreadcrumbItem[] | null;
  setOverride: (crumbs: ShellBreadcrumbItem[] | null) => void;
};

const ShellBreadcrumbContext = createContext<ShellBreadcrumbContextValue | null>(null);

export function ShellBreadcrumbProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<ShellBreadcrumbItem[] | null>(null);
  const value = useMemo(() => ({ override, setOverride }), [override]);
  return (
    <ShellBreadcrumbContext.Provider value={value}>{children}</ShellBreadcrumbContext.Provider>
  );
}

/** Replace the shell TopHeader trail while this page is mounted (Figma breadcrumb). */
export function useShellBreadcrumbTrail(crumbs: ShellBreadcrumbItem[] | null) {
  const setOverride = useContext(ShellBreadcrumbContext)?.setOverride;

  useEffect(() => {
    if (!setOverride) return;
    setOverride(crumbs);
    return () => {
      setOverride(null);
    };
  }, [crumbs, setOverride]);
}

export function useShellBreadcrumbOverride(): ShellBreadcrumbItem[] | null {
  return useContext(ShellBreadcrumbContext)?.override ?? null;
}
