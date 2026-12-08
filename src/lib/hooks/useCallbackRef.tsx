import * as React from 'react';

/**
 * Returns a function with a stable identity that always calls the latest `callback`, so it can
 * be passed as a prop or an effect dependency without re-rendering or re-running the effect.
 */
function useCallbackRef<Args extends unknown[], Result>(
  callback: (...args: Args) => Result,
): (...args: Args) => Result {
  const callbackRef = React.useRef(callback);

  React.useEffect(() => {
    callbackRef.current = callback;
  });

  // https://github.com/facebook/react/issues/19240
  return React.useCallback((...args: Args) => callbackRef.current(...args), []);
}

export { useCallbackRef };
