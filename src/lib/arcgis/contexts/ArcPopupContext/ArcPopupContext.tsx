import * as React from 'react';

/** Resolves with the popup element once PopupControl has mounted it. */
export type WhenPopupMounted = () => Promise<HTMLArcgisPopupElement>;

type ArcPopupContextValue = {
  popupRef: React.RefObject<HTMLArcgisPopupElement | null>;
  onPopupMount: (popup: HTMLArcgisPopupElement) => void;
  whenPopupMounted: WhenPopupMounted;
};

export const ArcPopupContext = React.createContext<ArcPopupContextValue | undefined>(undefined);
