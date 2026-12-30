import { useState, useEffect, useCallback } from 'react';

type UseDataLoaderOptions<T> = {
  immediate?: boolean;
  onError?: (error: Error) => void;
};

type UseDataLoaderResult<T> = {
  data: T | null;
  loading: boolean;
  error: string;
  load: () => Promise<void>;
  setData: (data: T | null) => void;
};

export function useDataLoader<T>(
  loader: () => Promise<T>,
  options: UseDataLoaderOptions<T> = {},
): UseDataLoaderResult<T> {
  const { immediate = true, onError } = options;
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await loader();
      setData(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Gagal memuat data';
      setError(errorMessage);
      if (onError) {
        onError(err instanceof Error ? err : new Error(errorMessage));
      }
    } finally {
      setLoading(false);
    }
  }, [loader, onError]);

  useEffect(() => {
    if (immediate) {
      void load();
    }
  }, [immediate, load]);

  return {
    data,
    loading,
    error,
    load,
    setData,
  };
}
