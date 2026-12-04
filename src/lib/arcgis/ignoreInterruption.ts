import { isAbortError } from '@arcgis/core/core/promiseUtils.js';

// Navigation rejects with an AbortError when the visitor interrupts it.
export function ignoreInterruption(navigation: Promise<unknown>): void {
  navigation.catch((error: unknown) => {
    if (!isAbortError(error)) throw error;
  });
}
