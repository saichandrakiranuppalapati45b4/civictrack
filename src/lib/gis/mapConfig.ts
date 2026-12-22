import { StyleSpecification, setWorkerUrl } from "maplibre-gl";

export const MAPLIBRE_WORKER_URL = "/maplibre-gl-worker.mjs";

let workerConfigured = false;

/**
 * Configures MapLibre GL to load its self-contained ES module worker
 * from /public instead of relying on Webpack's internal worker bundling.
 */
export function ensureMapLibreWorker(): void {
  if (typeof window === "undefined" || workerConfigured) return;
  setWorkerUrl(MAPLIBRE_WORKER_URL);
  workerConfigured = true;
}

/**
 * Returns the MapLibre GL style specification for CivicTrack.
 * Uses clean CartoDB Positron / OSM tiles with light blue accents by default.
 * Fully configurable via NEXT_PUBLIC_MAP_STYLE_URL or NEXT_PUBLIC_MAP_TILE_URL.
 */
export function getMapLibreStyle(): string | StyleSpecification {
  // 1. If an explicit vector style URL is provided via environment
  if (process.env.NEXT_PUBLIC_MAP_STYLE_URL) {
    return process.env.NEXT_PUBLIC_MAP_STYLE_URL;
  }

  // 2. High-performance, clean CartoDB Positron raster tiles with no API key requirement
  const baseTileUrl =
    process.env.NEXT_PUBLIC_MAP_TILE_URL ||
    "https://basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png";

  const tiles = baseTileUrl.includes("basemaps.cartocdn.com")
    ? [
        baseTileUrl,
        baseTileUrl.replace("basemaps.cartocdn.com", "a.basemaps.cartocdn.com"),
        baseTileUrl.replace("basemaps.cartocdn.com", "b.basemaps.cartocdn.com"),
        baseTileUrl.replace("basemaps.cartocdn.com", "c.basemaps.cartocdn.com"),
      ]
    : [baseTileUrl];

  return {
    version: 8,
    sources: {
      "civic-base-tiles": {
        type: "raster",
        tiles,
        tileSize: 256,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>',
      },
    },
    layers: [
      {
        id: "civic-base-tiles-layer",
        type: "raster",
        source: "civic-base-tiles",
        minzoom: 0,
        maxzoom: 20,
      },
    ],
  };
}

/**
 * Known civic landmarks in Vijayawada for rapid coordinate snapping
 */
export const VIJAYAWADA_LANDMARKS: { name: string; coordinates: [number, number] }[] = [
  { name: "VMC Head Office", coordinates: [80.6480, 16.5062] },
  { name: "Benz Circle (M.G. Road)", coordinates: [80.6534, 16.5008] },
  { name: "Police Control Room", coordinates: [80.6186, 16.5165] },
  { name: "Krishnalanka Riverfront", coordinates: [80.6310, 16.4950] },
  { name: "Bhavanipuram STP Complex", coordinates: [80.5980, 16.5240] },
  { name: "Gunadala Hillock Reservoir", coordinates: [80.6680, 16.5190] },
  { name: "Prakasam Barrage", coordinates: [80.6050, 16.5070] },
];
