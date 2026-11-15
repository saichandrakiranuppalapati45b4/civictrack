import { GeoJsonFeature, GeoJsonFeatureCollection, ProjectItem } from "@/types";

export interface CoordinateValidationResult {
  valid: boolean;
  error?: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
}

/**
 * Validates latitude and longitude ranges.
 * Latitude must be between -90 and 90 degrees.
 * Longitude must be between -180 and 180 degrees.
 */
export function validateCoordinates(
  lat: unknown,
  lon: unknown
): CoordinateValidationResult {
  const latitude = typeof lat === "string" ? parseFloat(lat) : Number(lat);
  const longitude = typeof lon === "string" ? parseFloat(lon) : Number(lon);

  if (isNaN(latitude) || typeof latitude !== "number" || !isFinite(latitude)) {
    return {
      valid: false,
      error: "Latitude must be a valid numeric coordinate",
    };
  }

  if (isNaN(longitude) || typeof longitude !== "number" || !isFinite(longitude)) {
    return {
      valid: false,
      error: "Longitude must be a valid numeric coordinate",
    };
  }

  if (latitude < -90 || latitude > 90) {
    return {
      valid: false,
      error: `Latitude out of valid range (-90 to +90 degrees). Provided: ${latitude}`,
    };
  }

  if (longitude < -180 || longitude > 180) {
    return {
      valid: false,
      error: `Longitude out of valid range (-180 to +180 degrees). Provided: ${longitude}`,
    };
  }

  return {
    valid: true,
    coordinates: {
      latitude: Number(latitude.toFixed(6)),
      longitude: Number(longitude.toFixed(6)),
    },
  };
}

/**
 * Formats coordinates for clean UI display (e.g. 16.506200° N, 80.648000° E).
 */
export function formatCoordinates(lat?: number, lon?: number): string {
  if (lat === undefined || lon === undefined || isNaN(lat) || isNaN(lon)) {
    return "Not georeferenced";
  }

  const latDir = lat >= 0 ? "N" : "S";
  const lonDir = lon >= 0 ? "E" : "W";

  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lon).toFixed(4)}° ${lonDir}`;
}

export interface GeoJsonValidationResult {
  valid: boolean;
  error?: string;
  features?: GeoJsonFeature[];
}

export const MAX_FEATURES_PER_IMPORT = 500;
export const MAX_POINTS_PER_RING = 50000;

/**
 * Validates GeoJSON structure for municipal boundaries (Polygons & MultiPolygons).
 * Ensures coordinates are within geographic boundaries and polygons are closed.
 */
export function validateGeoJsonBoundary(input: unknown): GeoJsonValidationResult {
  if (!input || typeof input !== "object") {
    return { valid: false, error: "Input must be a valid GeoJSON object" };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = input as any;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let rawFeatures: any[] = [];

  if (raw.type === "FeatureCollection" && Array.isArray(raw.features)) {
    rawFeatures = raw.features;
  } else if (raw.type === "Feature" && raw.geometry) {
    rawFeatures = [raw];
  } else if (raw.type === "Polygon" || raw.type === "MultiPolygon") {
    rawFeatures = [
      {
        type: "Feature",
        geometry: raw,
        properties: raw.properties || {},
      },
    ];
  } else {
    return {
      valid: false,
      error:
        "Unsupported GeoJSON structure. Expected FeatureCollection, Feature, Polygon, or MultiPolygon.",
    };
  }

  if (rawFeatures.length === 0) {
    return {
      valid: false,
      error: "GeoJSON dataset contains no features",
    };
  }

  if (rawFeatures.length > MAX_FEATURES_PER_IMPORT) {
    return {
      valid: false,
      error: `GeoJSON dataset exceeds maximum allowed features (${MAX_FEATURES_PER_IMPORT} features per import). Provided: ${rawFeatures.length}`,
    };
  }

  const validatedFeatures: GeoJsonFeature[] = [];

  for (let i = 0; i < rawFeatures.length; i++) {
    const feature = rawFeatures[i];
    if (!feature || feature.type !== "Feature" || !feature.geometry) {
      return {
        valid: false,
        error: `Feature #${i + 1} is missing a valid geometry object`,
      };
    }

    const { type, coordinates } = feature.geometry;

    if (type !== "Polygon" && type !== "MultiPolygon") {
      return {
        valid: false,
        error: `Feature #${i + 1} has unsupported geometry type "${type}". Only Polygon and MultiPolygon are permitted for ward boundaries.`,
      };
    }

    if (!Array.isArray(coordinates) || coordinates.length === 0) {
      return {
        valid: false,
        error: `Feature #${i + 1} contains empty or invalid coordinates array`,
      };
    }

    // Helper to validate a linear ring: Array of [lon, lat] points
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const validateRing = (ring: any[], ringName: string): string | null => {
      if (!Array.isArray(ring) || ring.length < 4) {
        return `${ringName} must have at least 4 coordinate points (triangle + closure)`;
      }

      if (ring.length > MAX_POINTS_PER_RING) {
        return `${ringName} exceeds maximum allowed points (${MAX_POINTS_PER_RING})`;
      }

      for (let pIdx = 0; pIdx < ring.length; pIdx++) {
        const pt = ring[pIdx];
        if (!Array.isArray(pt) || pt.length < 2) {
          return `${ringName} point #${pIdx + 1} is not a valid [lon, lat] coordinate`;
        }

        const [lon, lat] = pt;
        const coordVal = validateCoordinates(lat, lon);
        if (!coordVal.valid) {
          return `${ringName} point #${pIdx + 1} invalid: ${coordVal.error}`;
        }
      }

      // Check closure
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        return `${ringName} is not closed (first point [${first.join(",")}] must equal last point [${last.join(",")}])`;
      }

      return null;
    };

    if (type === "Polygon") {
      for (let rIdx = 0; rIdx < coordinates.length; rIdx++) {
        const ringErr = validateRing(
          coordinates[rIdx],
          `Feature #${i + 1} Polygon ring #${rIdx + 1}`
        );
        if (ringErr) return { valid: false, error: ringErr };
      }
    } else if (type === "MultiPolygon") {
      for (let pIdx = 0; pIdx < coordinates.length; pIdx++) {
        const poly = coordinates[pIdx];
        if (!Array.isArray(poly) || poly.length === 0) {
          return {
            valid: false,
            error: `Feature #${i + 1} MultiPolygon part #${pIdx + 1} is empty`,
          };
        }
        for (let rIdx = 0; rIdx < poly.length; rIdx++) {
          const ringErr = validateRing(
            poly[rIdx],
            `Feature #${i + 1} MultiPolygon part #${pIdx + 1} ring #${rIdx + 1}`
          );
          if (ringErr) return { valid: false, error: ringErr };
        }
      }
    }

    validatedFeatures.push({
      type: "Feature",
      id: feature.id || `boundary-${i + 1}`,
      geometry: {
        type,
        coordinates,
      },
      properties: {
        name:
          feature.properties?.name ||
          feature.properties?.WARD_NAME ||
          feature.properties?.wardName ||
          feature.properties?.NAME ||
          `Ward Feature ${i + 1}`,
        code:
          feature.properties?.code ||
          feature.properties?.WARD_NO ||
          feature.properties?.wardNumber ||
          feature.properties?.CODE,
        ...feature.properties,
      },
    });
  }

  return {
    valid: true,
    features: validatedFeatures,
  };
}

/**
 * Converts ProjectItem list to GeoJSON FeatureCollection for MapLibre GL.
 */
export function convertProjectsToGeoJson(
  projects: ProjectItem[]
): GeoJsonFeatureCollection {
  const features: GeoJsonFeature[] = [];

  for (const p of projects) {
    if (
      p.coordinates &&
      typeof p.coordinates.latitude === "number" &&
      typeof p.coordinates.longitude === "number" &&
      !isNaN(p.coordinates.latitude) &&
      !isNaN(p.coordinates.longitude) &&
      p.coordinates.latitude >= -90 &&
      p.coordinates.latitude <= 90 &&
      p.coordinates.longitude >= -180 &&
      p.coordinates.longitude <= 180
    ) {
      features.push({
        type: "Feature",
        id: p._id,
        geometry: {
          type: "Point",
          coordinates: [p.coordinates.longitude, p.coordinates.latitude],
        },
        properties: {
          id: p._id,
          name: p.name,
          projectCode: p.projectCode || "",
          category: p.category,
          status: p.status,
          priority: p.priority,
          location: p.location,
          completionPercentage: p.completionPercentage,
          allocatedBudget: p.allocatedBudget,
          spentBudget: p.spentBudget,
        },
      });
    }
  }

  return {
    type: "FeatureCollection",
    features,
  };
}

/**
 * Map status colors matching CivicTrack design system.
 */
export const GIS_STATUS_COLORS: Record<string, string> = {
  IN_PROGRESS: "#2563EB", // Primary Blue
  COMPLETED: "#059669",   // Emerald Green
  DELAYED: "#E11D48",     // Rose Red
  ON_HOLD: "#D97706",     // Amber Yellow
  PLANNED: "#7C3AED",     // Purple
};

/**
 * Default center coordinate (Vijayawada, AP).
 * Longitude: 80.6480, Latitude: 16.5062
 */
export const DEFAULT_MUNICIPAL_CENTER: [number, number] = [80.648, 16.5062];
export const DEFAULT_MUNICIPAL_ZOOM = 12;
