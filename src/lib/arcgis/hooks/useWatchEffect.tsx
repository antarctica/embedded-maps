import { type ReactiveWatchOptions, watch } from '@arcgis/core/core/reactiveUtils';
import * as React from 'react';

export function useWatchEffect<T>(
  getValue: () => T,
  callback: (newValue: T, oldValue: T | null | undefined) => void,
  options?: ReactiveWatchOptions,
) {
  React.useEffect(() => {
    // Watch for changes to value
    const handle = watch(getValue, callback, { initial: true, ...options });

    // Remove watch when component unmounts
    return () => {
      handle.remove();
    };
  }, [callback, getValue, options]);
}
