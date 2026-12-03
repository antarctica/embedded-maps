import type Extent from '@arcgis/core/geometry/Extent';
import type Polygon from '@arcgis/core/geometry/Polygon';
import Graphic from '@arcgis/core/Graphic';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import UniqueValueRenderer from '@arcgis/core/renderers/UniqueValueRenderer';
import CIMSymbol from '@arcgis/core/symbols/CIMSymbol';

type Rgba = [number, number, number, number];

const RED: Rgba = [204, 0, 51, 255];
const RED_FILL: Rgba = [204, 0, 51, 51];
const WHITE: Rgba = [255, 255, 255, 255];

// The SDK relates scale to pixels at 96 dpi: one pixel covers scale × 0.0254 / 96 map units.
const PIXELS_PER_METRE_AT_SCALE_1 = 96 / 0.0254;

// SDK 5.2 bug: the 2D renderer converts a symbol's scale limits to zoom levels of its
// 512 px feature tiling and reads zoom 0 as "no limit" (`scaleToZoom(maxScale) || 100` in
// views/2d/engine/webgl/shaderGraph/techniques/fill/meshWriterUtils.js). A limit at or above
// that tiling's level 0 scale (about 1:296 million) is ignored, so the marker would draw
// over the fill. Polygons that switch beyond this are at least 10 px across at every scale
// below it, so they draw as fills only.
const MAX_SWITCH_SCALE = 295_828_763;

/**
 * The scale at which an extent's diagonal is `pixels` long on screen. Zoomed in further
 * (a smaller scale), it is longer. The extent must be in a metre-based spatial reference.
 */
export function scaleAtPixelSize(extent: Extent, pixels: number): number {
  return (Math.hypot(extent.width, extent.height) / pixels) * PIXELS_PER_METRE_AT_SCALE_1;
}

// Shown from `switchScale` inwards, or at every scale when it is 0.
function fill(switchScale: number): CIMSymbol {
  return new CIMSymbol({
    data: {
      type: 'CIMSymbolReference',
      minScale: switchScale,
      maxScale: 0,
      symbol: {
        type: 'CIMPolygonSymbol',
        symbolLayers: [
          { type: 'CIMSolidStroke', enable: true, width: 1, color: RED },
          { type: 'CIMSolidFill', enable: true, color: RED_FILL },
        ],
      },
    },
  });
}

// Shown beyond `switchScale`: a dot inside the polygon.
function marker(switchScale: number): CIMSymbol {
  return new CIMSymbol({
    data: {
      type: 'CIMSymbolReference',
      minScale: 0,
      maxScale: switchScale,
      symbol: {
        type: 'CIMPolygonSymbol',
        symbolLayers: [
          {
            type: 'CIMVectorMarker',
            enable: true,
            size: 6,
            anchorPointUnits: 'Relative',
            frame: { xmin: -5, ymin: -5, xmax: 5, ymax: 5 },
            markerPlacement: {
              type: 'CIMMarkerPlacementPolygonCenter',
              method: 'OnPolygon',
              offsetX: 0,
              offsetY: 0,
              clipAtBoundary: false,
            },
            markerGraphics: [
              {
                type: 'CIMMarkerGraphic',
                geometry: { curveRings: [[[0, 5], { a: [[0, 5], [0, 0], 0, 1] }]] },
                symbol: {
                  type: 'CIMPolygonSymbol',
                  symbolLayers: [
                    { type: 'CIMSolidStroke', enable: true, width: 1, color: WHITE },
                    { type: 'CIMSolidFill', enable: true, color: RED },
                  ],
                },
              },
            ],
          },
        ],
      },
    },
  });
}

interface ScaleAwarePolygonLayerOptions {
  polygons: Polygon[];
  title?: string;
  // The on-screen diagonal, in pixels, below which a polygon shows as a marker.
  pixelThreshold?: number;
}

/**
 * Polygons that each show as a marker when they are too small to see on screen.
 * Each polygon switches at its own scale, from its size.
 */
export function createScaleAwarePolygonLayer({
  polygons,
  title,
  pixelThreshold = 10,
}: ScaleAwarePolygonLayerOptions): FeatureLayer {
  const source = polygons.map(
    (geometry, index) => new Graphic({ geometry, attributes: { ObjectID: index + 1 } }),
  );

  return new FeatureLayer({
    title,
    source,
    fields: [{ name: 'ObjectID', alias: 'ObjectID', type: 'oid' }],
    objectIdField: 'ObjectID',
    geometryType: 'polygon',
    spatialReference: polygons[0]?.spatialReference,
    renderer: new UniqueValueRenderer({
      field: 'ObjectID',
      uniqueValueInfos: polygons.map((polygon, index) => {
        const value = index + 1;
        const switchScale = polygon.extent ? scaleAtPixelSize(polygon.extent, pixelThreshold) : 0;
        if (!switchScale || switchScale >= MAX_SWITCH_SCALE) {
          return { value, symbol: fill(0) };
        }
        return { value, symbol: fill(switchScale), alternateSymbols: [marker(switchScale)] };
      }),
    }),
  });
}
