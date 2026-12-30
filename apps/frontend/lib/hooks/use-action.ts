import { useState, useCallback } from 'react';

type UseActionOptions = {
  onSuccess?: () => void | Promise<void>;
  onError?: (error: Error) => void;
};

type UseActionResult = {
  saving: boolean;
  error: string;
  notice: string;
  execute: <T>(fn: () => Promise<T>, successMessage?: string) => Promise<T | undefined>;
  clearError: () => void;
  clearNotice: () => void;
  reset: () => void;
};

export function useAction(options: UseActionOptions = {}): UseActionResult {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const execute = useCallback(
    async <T>(fn: () => Promise<T>, successMessage?: string): Promise<T | undefined> => {
      setSaving(true);
      setError('');
      setNotice('');

      try {
        const result = await fn();
        if (successMessage) {
          setNotice(successMessage);
        }
        if (options.onSuccess) {
          await options.onSuccess();
        }
        return result;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Terjadi kesalahan';
        setError(errorMessage);
        if (options.onError) {
          options.onError(err instanceof Error ? err : new Error(errorMessage));
        }
        return undefined;
      } finally {
        setSaving(false);
      }
    },
    [options.onSuccess, options.onError],
  );

  const clearError = useCallback(() => setError(''), []);
  const clearNotice = useCallback(() => setNotice(''), []);
  const reset = useCallback(() => {
    setError('');
    setNotice('');
    setSaving(false);
  }, []);

  return {
    saving,
    error,
    notice,
    execute,
    clearError,
    clearNotice,
    reset,
  };
}
