import EsriMap from '@arcgis/core/Map';
import type MapView from '@arcgis/core/views/MapView';
import { describe, expect, test } from 'vitest';

import { type MapStep, runMapSteps, runViewSteps, type ViewStep } from './steps';

describe('runMapSteps', () => {
  test('runs the steps in order and collects their view steps', async () => {
    const ran: string[] = [];
    const viewStep: ViewStep = () => Promise.resolve();
    const step =
      (name: string, returns?: ViewStep): MapStep =>
      () => {
        ran.push(name);
        return Promise.resolve(returns);
      };

    const { viewSteps, errors } = await runMapSteps(new EsriMap(), [
      step('first', viewStep),
      step('second'),
      step('third', viewStep),
    ]);

    expect(ran).toEqual(['first', 'second', 'third']);
    expect(viewSteps).toEqual([viewStep, viewStep]);
    expect(errors).toEqual([]);
  });

  test('records a failing step and still runs the others', async () => {
    const failure = new Error('layer failed');
    const viewStep: ViewStep = () => Promise.resolve();

    const { viewSteps, errors } = await runMapSteps(new EsriMap(), [
      () => Promise.reject(failure),
      () => Promise.resolve(viewStep),
    ]);

    expect(viewSteps).toEqual([viewStep]);
    expect(errors).toEqual([failure]);
  });
});

describe('runViewSteps', () => {
  test('waits for each step before starting the next', async () => {
    const ran: string[] = [];
    const step =
      (name: string, delay: number): ViewStep =>
      async () => {
        await new Promise((resolve) => setTimeout(resolve, delay));
        ran.push(name);
      };

    await runViewSteps({} as MapView, [step('slow', 20), step('fast', 0)]);

    expect(ran).toEqual(['slow', 'fast']);
  });
});
