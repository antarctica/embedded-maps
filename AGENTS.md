# Agent instructions

BAS Embedded Maps. Websites and applications embed a simple map by iframe, built from URL parameters: a point, a bounding box or the latest position of a BAS asset, on a basemap and projection that suit the region. It is a static single-page app. React and TypeScript on Vite, with the ArcGIS Maps SDK for JavaScript.

## Defaults

- I lead the design and decisions. You help with the tasks I give you.
- Do what the prompt asks. Do not add libraries, patterns or scope it did not ask for.
- Smallest change that solves the task. Read the code you touch and match its names and layout.
- No git commit, push or merge unless the prompt asks.
- No secrets or credentials in code.
- British spelling. Short, plain sentences. No em dashes, and no `--` in their place.

## The URL is a public API

- Other sites embed `https://embedded-maps.data.bas.ac.uk/v1/` with query parameters. Changing what an existing parameter does breaks their maps.
- Add parameters. Do not rename, remove or change the meaning of one within `/v1`.
- `src/state/urlState.ts` is the only reader of the URL. A parameter change updates `docs/openapi.yml` and the README "Parameters" section in the same change.

## Releases stay simple

- The README "Release process" is what the person releasing does. Keep it working as written.
- CI triggers stay the same: `main` publishes stage, and a tag publishes prod.
- Anything that needs new release-time setup, such as a GitLab variable, is agreed with the releaser first.

## Comments

Code documents itself. Comments are rare.

- Add a comment only when the code cannot carry the reason: a library quirk, a hidden dependency, a constraint that is not visible in the call.
- No decision history: no "we chose X because", no debate notes.
- Do not restate what the code already says.
- If a comment runs past two lines, rename or restructure the code instead.

```ts
// Bad: decision history
// Switched from command classes to step functions so each step can be tested.

// Bad: repeats the code
// Set the spatial reference to 3031.
view.spatialReference = antarctic.spatialReference;

// Good: names a fact the code cannot show
// Destroying a map destroys its basemap, so each map gets its own.
map.basemap = new Basemap({ portalItem: { id } });
```

## Configuration

- Portal item IDs, layer styles and parameter defaults live in `src/lib/config`. No IDs or URLs elsewhere in `src/`.
- One build serves every environment. Do not add per-environment builds or mode files.

## React and TypeScript

- Strict TypeScript. No `any`.
- Namespace React imports: `import * as React from 'react'`. No `React.FC`. Use function declarations with explicit return types. ESLint enforces both.
- React Aria Components for interactive UI. Tailwind and `tailwind-variants` for styling.

## ArcGIS

- Use map components (`arcgis-map`, `arcgis-scene`, `arcgis-popup`) and core APIs. No widgets and no `view.popup`.
- The map is built by step functions in `src/map`. The projection is chosen once, by `resolveProjection`, before the view exists.
- Controls get the view with `useCurrentMapView()` and read it with `useWatchState` (`src/lib/arcgis`).
- An embed can have more than one view (the map and the globe overview). Keep the view registry in `ArcViewContext`.

## Tests

Tests are behavioural, not structural. A test describes what a visitor can observe: a URL opens the Arctic, the zoom-in button is disabled at the closest zoom, the asset's popup is open.

- Every control and component has its own test.
- Tests run in Chromium with Vitest browser mode. `src/test/README.md` explains the tiers and helpers.
- Test each behaviour against the cheapest real map that has it:
  - No map: our own logic or rendering, given props.
  - View behaviour (camera, scale, zoom, layers, symbols): a blank map, new for each test, with `renderBlankMap` or `renderWithBlankMap`.
  - What a URL opens (region, framing, controls, assets): the whole app with `renderApp`, in `*.integration.test.tsx`, against the live basemaps and asset service.
  - The look of the whole embed: a screenshot in `App.visual.test.tsx`. Only where the behaviour is pixels.
- Never mock the map. Use MSW `worker.use()` only to force an ArcGIS failure.
- Do not assert on private functions, internal state, call counts or the order of internal calls.
- A rename or an extracted function leaves every test green. If a refactor keeps the behaviour and a test fails, the test is tied to the structure. Change the test.
- The expected value is a literal you know is right. Do not compute it with the same logic as the code.
- Do not assert on content Esri or the portal controls: attribution text, basemap scales, where an asset is now. Compare against what the map or the service reports.
- Tests go in the same change as the code.

## Check the docs, not memory

React, Vite, Vitest, nuqs, React Aria and the ArcGIS Maps SDK change often. Read the current docs for the installed version before you write setup or config code.
