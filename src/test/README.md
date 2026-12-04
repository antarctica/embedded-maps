# Tests

Tests run in Vitest browser mode: real Chromium, through Playwright. Map tests use a real ArcGIS map. We never mock it. A mock could only check that a method was called, and the behaviour we care about, such as which basemap a URL picks, comes from the SDK.

Test what a visitor sees or what the map reports, never which function or class ran.

A real map is not free, so each test uses the cheapest map that has the behaviour it checks:

| Tier      | Use it when the behaviour depends on         | Helper                               | Needs                               |
| --------- | -------------------------------------------- | ------------------------------------ | ----------------------------------- |
| No map    | Our own logic or rendering, given props      | `render` from `vitest-browser-react` | Nothing                             |
| Blank map | The map view: camera, scale, layers, symbols | `renderBlankMap` (`./map`)           | The ArcGIS SDK CDN                  |
| Live app  | What a URL opens: region, framing, controls  | `renderApp` (`./app`)                | ArcGIS Online and the asset service |

```sh
npm test                                  # run once, every project
npm run test:watch                        # re-run on change
npx vitest run --project browser          # skip the live tests
npx vitest run --project integration      # only the live tests
```

## Blank map

`renderBlankMap()` renders an `arcgis-map` with no basemap or layers, in Web Mercator unless you pass a `spatialReference`. It sets Web Mercator zoom levels, because without them the map has no zoom limits. Each test gets a new map, and the usual React cleanup removes it.

```tsx
import { expect, test } from 'vitest';

import { renderBlankMap } from '@/test/map';

test('shows the layer', async () => {
  const { map } = await renderBlankMap();
  // ...
});
```

`renderWithBlankMap(ui)` renders `ui` inside the map once its view is ready, under `ArcInternalViewProvider`, so `useCurrentMapView()` gives the map's view, as it does inside `ArcMapView`. Use it for map controls.

```tsx
import { renderWithBlankMap } from '@/test/map';

test('zooms the map in', async () => {
  const { screen, map } = await renderWithBlankMap(<ZoomControl />);
  // ...
});
```

`runStep(map, step)` runs a map step against the map, then its view step against the view. `isOnScreen(map, point)` checks a point is within the map, to a pixel.

The first run after a new import can time out across many files while Vite re-optimises dependencies and reloads the page. Run it again before looking for a cause.

## Live app

`renderApp(search)` renders the whole app as a visitor opening `search` would, with the real basemaps and the live asset service, and waits for the map to be ready. These tests are `*.integration.test.tsx` and run in the `integration` project, which allows 30 s a test and retries once. Before they run, `integration.setup.ts` checks the asset service answers, so an outage fails once with a reason.

The assets move, so asset tests ask the service where they are now and check the map frames those positions. When the service has none of the types the test uses, the test is skipped.

## Network

Every map, blank ones included, loads the SDK's workers and assets from `js.arcgis.com`. `worker.ts` passes ArcGIS requests through MSW, so a test can force a failure with `worker.use()`. Handlers reset after every test.

## Accessibility

`accessibilityViolations(element)` from `./axe` runs the axe-core WCAG A and AA rules on an element and lists what fails. Expect it to equal `[]`.

## 3D

The Globe (`arcgis-scene`) renders in headless Chromium, including in the CI image (`mcr.microsoft.com/playwright`), without xvfb.
