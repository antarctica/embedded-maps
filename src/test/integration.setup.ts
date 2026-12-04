import { ASSETLAYERPORTALID } from '../lib/config/assetLayer';

// Runs in Node before the integration tests, so a down service fails once, with a reason,
// instead of as a timeout in every test.
const portal = 'https://www.arcgis.com';

async function json(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`HTTP ${String(response.status)}`);
  const body: unknown = await response.json();
  if (typeof body === 'object' && body !== null && 'error' in body) {
    throw new Error(JSON.stringify(body.error));
  }
  return body;
}

async function assetServiceProblem(): Promise<string | null> {
  const itemUrl = `${portal}/sharing/rest/content/items/${ASSETLAYERPORTALID}?f=json`;
  try {
    const item = await json(itemUrl);
    if (typeof item !== 'object' || item === null || !('url' in item)) {
      return `${itemUrl} has no service URL`;
    }
    const serviceUrl = String(item.url);
    await json(`${serviceUrl}/0/query?where=1%3D1&returnCountOnly=true&f=json`);
    return null;
  } catch (error) {
    return `${itemUrl}: ${error instanceof Error ? error.message : String(error)}`;
  }
}

export default async function checkAssetServiceReachable(): Promise<void> {
  const problem = await assetServiceProblem();
  if (problem) {
    throw new Error(
      `Integration tests need the live asset service, and ${problem}. ` +
        'Run `npx vitest run --project browser` to skip them.',
    );
  }
}
