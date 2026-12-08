import { onTestFinished } from 'vitest';
import { server } from 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    routeFromHar: (har: string, url: string) => Promise<void>;
    unrouteHar: (url: string) => Promise<void>;
  }
}

/**
 * Serves requests matching the `url` glob from a Playwright HAR in `src/test/hars`, through
 * Playwright's routeFromHAR, as the Playwright suite did. `npm run test:visual:update-hars`
 * records the HAR again. Only in the `visual` project, which registers the commands.
 */
export async function routeFromHar(har: string, url: string): Promise<void> {
  await server.commands.routeFromHar(`src/test/hars/${har}`, url);
  onTestFinished(async () => {
    await server.commands.unrouteHar(url);
  });
}
