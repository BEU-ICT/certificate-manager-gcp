import { useCallback, useLayoutEffect, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

/**
 * Filters kept in the query string. `setFilters` sets the given parameters, removes those with an
 * empty value and keeps the rest.
 *
 * React Router's functional `setSearchParams` receives the parameters of the last render, so a
 * second change made before the page re-renders would drop the first one. This hook builds each
 * change on the latest requested parameters instead.
 */
export function useUrlFilters(): [URLSearchParams, (changes: Record<string, string>) => void] {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const latest = useRef(params);

  // Every completed navigation (also Back or a link) is the new starting point.
  useLayoutEffect(() => {
    latest.current = params;
  }, [location, params]);

  const setFilters = useCallback(
    (changes: Record<string, string>) => {
      const next = new URLSearchParams(latest.current);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      latest.current = next;
      setParams(next, { replace: true });
    },
    [setParams],
  );

  return [params, setFilters];
}
