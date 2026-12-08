import type { CoordinatePair } from '@/state/urlState';

import type { MapStep } from './steps';

export function centreOn(centre: CoordinatePair): MapStep {
  return () =>
    Promise.resolve(async (view) => {
      await view.goTo({ target: centre }, { animate: false });
    });
}
