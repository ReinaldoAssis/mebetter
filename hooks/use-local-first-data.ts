"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface CacheEnvelope<T> {
  timestamp: number;
  data: T;
}

interface UseLocalFirstDataOptions<T> {
  key: string;
  fetcher: () => Promise<T>;
  fallbackData: T;
  ttlMs?: number;
}

interface UseLocalFirstDataResult<T> {
  data: T;
  isLoading: boolean;
  isSyncing: boolean;
  isFromCache: boolean;
  refresh: () => Promise<void>;
}

const DEFAULT_TTL_MS = 5 * 60 * 1000;

export function useLocalFirstData<T>({
  key,
  fetcher,
  fallbackData,
  ttlMs = DEFAULT_TTL_MS,
}: UseLocalFirstDataOptions<T>): UseLocalFirstDataResult<T> {
  const storageKey = useMemo(() => `mb-cache:${key}`, [key]);
  const fetcherRef = useRef(fetcher);
  const [data, setData] = useState<T>(fallbackData);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isFromCache, setIsFromCache] = useState(false);

  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  const refresh = useCallback(async () => {
    setIsSyncing(true);
    try {
      const fresh = await fetcherRef.current();
      setData(fresh);
      setIsFromCache(false);
      if (typeof window !== "undefined") {
        const envelope: CacheEnvelope<T> = {
          timestamp: Date.now(),
          data: fresh,
        };
        window.localStorage.setItem(storageKey, JSON.stringify(envelope));
      }
    } finally {
      setIsLoading(false);
      setIsSyncing(false);
    }
  }, [storageKey]);

  useEffect(() => {
    let hadFreshCache = false;

    if (typeof window !== "undefined") {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as CacheEnvelope<T>;
          const isFresh = Date.now() - parsed.timestamp < ttlMs;
          setData(parsed.data);
          setIsFromCache(true);
          setIsLoading(false);
          hadFreshCache = isFresh;
        } catch {
          window.localStorage.removeItem(storageKey);
        }
      }
    }

    // Always revalidate in background. If cache is fresh, run sync lazily.
    if (hadFreshCache) {
      void refresh();
      return;
    }

    void refresh();
  }, [refresh, storageKey, ttlMs]);

  return { data, isLoading, isSyncing, isFromCache, refresh };
}
