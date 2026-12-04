import { type ReactiveWatchOptions, watch } from '@arcgis/core/core/reactiveUtils.js';
import * as React from 'react';

/**
 * Subscribes to an ArcGIS reactive value and returns its current snapshot.
 * `getValue` must be stable and return a stable reference while unchanged.
 */
export function useWatchValue<T>(getValue: () => T, options?: ReactiveWatchOptions): T {
  const subscribe = React.useCallback(
    (onStoreChange: () => void) => {
      const handle = watch(getValue, onStoreChange, options);
      return () => {
        handle.remove();
      };
    },
    [getValue, options],
  );

  return React.useSyncExternalStore(subscribe, getValue);
}

export function useWatchState<T>(
  getValue: () => T,
  deps: React.DependencyList,
  options?: ReactiveWatchOptions,
): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo
  const stableGetValue = React.useCallback(getValue, deps);

  return useWatchValue(stableGetValue, options);
}
