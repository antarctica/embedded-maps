import * as React from 'react';

import { ArcPopupContext } from './ArcPopupContext';

export function ArcPopupProvider({ children }: React.PropsWithChildren): React.ReactElement {
  const popupRef = React.useRef<HTMLArcgisPopupElement | null>(null);
  // The view can be ready before PopupControl mounts, because the map renders its controls
  // only once it has a view. Steps that open the popup wait for it here.
  const [firstMount] = React.useState(() => {
    let resolve: (popup: HTMLArcgisPopupElement) => void = () => undefined;
    const promise = new Promise<HTMLArcgisPopupElement>((resolvePromise) => {
      resolve = resolvePromise;
    });
    return { promise, resolve };
  });

  const onPopupMount = React.useCallback(
    (popup: HTMLArcgisPopupElement) => {
      popupRef.current = popup;
      firstMount.resolve(popup);
    },
    [firstMount],
  );

  const whenPopupMounted = React.useCallback(
    () => (popupRef.current ? Promise.resolve(popupRef.current) : firstMount.promise),
    [firstMount],
  );

  const value = React.useMemo(
    () => ({ popupRef, onPopupMount, whenPopupMounted }),
    [onPopupMount, whenPopupMounted],
  );

  return <ArcPopupContext.Provider value={value}>{children}</ArcPopupContext.Provider>;
}
