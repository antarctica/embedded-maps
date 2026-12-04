import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { render, type RenderResult } from 'vitest-browser-react';

import { App } from '@/components/App/App';
import { setupTailwindVariants } from '@/lib/helpers/tailwind-utils';

import { defaultMapSize, type MapSize, readyMap } from './map';

setupTailwindVariants();

/** Renders the whole app as a visitor opening `search` would, and waits for the map. */
export async function renderApp(
  search: string,
  { size = defaultMapSize }: { size?: MapSize } = {},
): Promise<{ screen: RenderResult; map: HTMLArcgisMapElement }> {
  const screen = await render(
    <NuqsTestingAdapter searchParams={search}>
      <div className="relative" style={{ width: size.width, height: size.height }}>
        <App />
      </div>
    </NuqsTestingAdapter>,
  );
  return { screen, map: await readyMap(screen.container) };
}
