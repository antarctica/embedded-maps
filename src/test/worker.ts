import { http, passthrough } from 'msw';
import { setupWorker } from 'msw/browser';

// Map tests run against live ArcGIS by default. A test can still mock any of
// these requests with worker.use().
const arcgisHosts = /^https:\/\/([\w-]+\.)*(arcgis\.com|arcgisonline\.com)\//;

export const worker = setupWorker(http.all(arcgisHosts, () => passthrough()));
