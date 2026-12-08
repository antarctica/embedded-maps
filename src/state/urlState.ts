import { createParser, useQueryStates } from 'nuqs';
import { z } from 'zod';

import {
  DEFAULT_CENTER,
  DEFAULT_REGIONAL_EXTENT,
  DEFAULT_SHOW_ASSET_POPUP,
  DEFAULT_SHOW_FULLSCREEN_BUTTON,
  DEFAULT_SHOW_GLOBE_OVERVIEW,
  DEFAULT_SHOW_GRATICULE,
  DEFAULT_SHOW_RESET_BUTTON,
  DEFAULT_SHOW_ZOOM_BUTTON,
  DEFAULT_THEME,
} from '@/lib/config/mapParamDefaults';

// The URL contract is documented in docs/openapi.yml.

/** `[longitude, latitude]` */
export const CoordinatePair = z.tuple([z.number(), z.number()]);
export type CoordinatePair = z.infer<typeof CoordinatePair>;

export function isCoordinatePair(value: unknown): value is CoordinatePair {
  return CoordinatePair.safeParse(value).success;
}

/** `[minLon, minLat, maxLon, maxLat]`. `minLon > maxLon` crosses the antimeridian. */
export const BBox = z.tuple([z.number(), z.number(), z.number(), z.number()]);
export type BBox = z.infer<typeof BBox>;

const StyledMapPoint = z.object({
  longitude: z.number(),
  latitude: z.number(),
  color: z.string().optional(),
  size: z.number().optional(),
});

export const MapPoint = z.union([CoordinatePair, StyledMapPoint]);
export type MapPoint = z.infer<typeof MapPoint>;

/** One value, or a JSON array of them, read as an array. */
function oneOrMany<T extends z.ZodType>(item: T) {
  return z.union([item.transform((value) => [value]), z.array(item)]);
}

/** Present without a value (`?ctrl-zoom`) means true. */
const Flag = z.union([z.literal('').transform(() => true), z.boolean()]);

// Asset types are positive numbers. A bare `?asset-type` reads as 0, which was always ignored.
const AssetType = z.coerce.number().positive();

/**
 * A read-only parser for one query value. Like the router this replaced, a value is read as
 * JSON when it parses (`6`, `[1,2]`, `false`) and as plain text otherwise (`bsk1`).
 * Invalid values read as missing, so the default applies.
 */
function parseAs<T extends z.ZodType>(schema: T) {
  return createParser<z.output<T>>({
    parse(value) {
      let json: unknown = value;
      try {
        json = JSON.parse(value);
      } catch {
        // Plain text.
      }
      const result = schema.safeParse(json);
      return result.success ? result.data : null;
    },
    serialize: (value) => JSON.stringify(value),
  });
}

const parsers = {
  zoom: parseAs(z.number()),
  scale: parseAs(z.number()),
  centre: parseAs(CoordinatePair),
  bbox: parseAs(oneOrMany(BBox)),
  bboxForceRegionalExtent: parseAs(Flag).withDefault(DEFAULT_REGIONAL_EXTENT),
  points: parseAs(oneOrMany(MapPoint)),
  portalItemIds: parseAs(oneOrMany(z.string())),
  showZoomButton: parseAs(Flag).withDefault(DEFAULT_SHOW_ZOOM_BUTTON),
  showResetButton: parseAs(Flag).withDefault(DEFAULT_SHOW_RESET_BUTTON),
  showFullscreenButton: parseAs(Flag).withDefault(DEFAULT_SHOW_FULLSCREEN_BUTTON),
  theme: parseAs(z.enum(['bsk1', 'bsk2'])).withDefault(DEFAULT_THEME),
  showGlobeOverview: parseAs(Flag).withDefault(DEFAULT_SHOW_GLOBE_OVERVIEW),
  assetIds: parseAs(oneOrMany(z.string().min(1))),
  assetTypes: parseAs(oneOrMany(AssetType).transform((types) => types.map(String))),
  assetForcePopup: parseAs(Flag).withDefault(DEFAULT_SHOW_ASSET_POPUP),
  showGraticule: parseAs(Flag).withDefault(DEFAULT_SHOW_GRATICULE),
};

const urlKeys = {
  bboxForceRegionalExtent: 'bbox-force-regional-extent',
  portalItemIds: 'layers',
  showZoomButton: 'ctrl-zoom',
  showResetButton: 'ctrl-reset',
  showFullscreenButton: 'ctrl-fullscreen',
  showGlobeOverview: 'globe-overview',
  assetIds: 'asset-id',
  assetTypes: 'asset-type',
  assetForcePopup: 'asset-force-popup',
  showGraticule: 'ctrl-graticule',
} as const;

export interface MapParams {
  zoom: number | undefined;
  scale: number | undefined;
  centre: CoordinatePair | undefined;
  bbox: BBox[] | undefined;
  bboxForceRegionalExtent: boolean;
  points: MapPoint[] | undefined;
  portalItemIds: string[] | undefined;
  showZoomButton: boolean;
  showResetButton: boolean;
  showFullscreenButton: boolean;
  theme: 'bsk1' | 'bsk2';
  showGlobeOverview: boolean;
  assetIds: string[] | undefined;
  assetTypes: string[] | undefined;
  assetForcePopup: boolean;
  showGraticule: boolean;
}

/** The map parameters from the URL, with defaults and location precedence applied. */
export function useMapParams(): MapParams {
  const [query] = useQueryStates(parsers, { urlKeys });
  const params: MapParams = {
    ...query,
    zoom: query.zoom ?? undefined,
    scale: query.scale ?? undefined,
    centre: query.centre ?? undefined,
    bbox: query.bbox ?? undefined,
    points: query.points ?? undefined,
    portalItemIds: query.portalItemIds ?? undefined,
    assetIds: query.assetIds ?? undefined,
    assetTypes: query.assetTypes ?? undefined,
  };

  // Location precedence: assets, then bbox or points, then centre.
  if (params.assetIds || params.assetTypes) {
    params.bbox = undefined;
    params.centre = undefined;
  } else if (params.bbox || params.points) {
    params.centre = undefined;
  } else {
    params.centre ??= DEFAULT_CENTER;
  }

  if (params.zoom !== undefined) {
    params.scale = undefined;
  }

  return params;
}
