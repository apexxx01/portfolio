import { logger } from "@/lib/logger";

interface LkgEntry<T> {
  value: T;
  updatedAt: number;
}

const lkgStore = new Map<string, LkgEntry<unknown>>();

export function setLkg<T>(key: string, value: T): void {
  lkgStore.set(key, { value, updatedAt: Date.now() });
}

export function getLkg<T>(key: string): LkgEntry<T> | undefined {
  return lkgStore.get(key) as LkgEntry<T> | undefined;
}

export function clearLkg(): void {
  lkgStore.clear();
}

export async function withLkgFallback<T>(
  key: string,
  fetcher: () => Promise<T>,
  defaultFallback: () => T,
): Promise<{ data: T; degraded: boolean }> {
  try {
    const fresh = await fetcher();
    setLkg(key, fresh);
    return { data: fresh, degraded: false };
  } catch (err) {
    logger.warn("lkg_fallback_activated", { key, err });
    const cached = getLkg<T>(key);
    if (cached) {
      return { data: cached.value, degraded: true };
    }
    return { data: defaultFallback(), degraded: true };
  }
}
