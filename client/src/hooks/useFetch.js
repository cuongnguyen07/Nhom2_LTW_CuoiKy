import { useState, useEffect, useCallback, useRef } from 'react';

export default function useFetch(fetcher, queryKey = '', enabled = true) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const fetcherRef = useRef(fetcher);

  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  const refetch = useCallback(() => {
    setReloadCount((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const controller = new AbortController();
    let active = true;

    const execute = async () => {
      setError(null);
      try {
        const res = await fetcherRef.current(controller.signal);
        if (active) {
          setData(res.data ?? res);
        }
      } catch (err) {
        if (err.name !== 'CanceledError' && err.name !== 'AbortError' && active) {
          const message = err.response?.data?.message || err.message || 'Không thể tải dữ liệu';
          setError(message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    execute();

    return () => {
      active = false;
      controller.abort();
    };
  }, [queryKey, enabled, reloadCount]);

  return { data, loading: enabled ? loading : false, error, refetch };
}
