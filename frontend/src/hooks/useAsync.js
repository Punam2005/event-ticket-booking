import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Runs an async loader and tracks { data, error, loading }.
 * Results from stale calls are ignored, so fast typing never shows old results.
 *
 * @param {() => Promise<any>} loader memoise with useCallback; re-runs when it changes
 */
export function useAsync(loader) {
  const [state, setState] = useState({ data: undefined, error: null, loading: true });
  const latestCall = useRef(0);

  const run = useCallback(async () => {
    const call = ++latestCall.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await loader();
      if (call === latestCall.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (call === latestCall.current) setState((s) => ({ ...s, error, loading: false }));
    }
  }, [loader]);

  useEffect(() => {
    run();
  }, [run]);

  const setData = useCallback((update) => setState((s) => ({ ...s, data: update(s.data) })), []);

  return { ...state, reload: run, setData };
}
