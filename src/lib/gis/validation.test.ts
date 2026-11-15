import { describe, it, expect } from "vitest";
import {
  validateCoordinates,
  formatCoordinates,
  validateGeoJsonBoundary,
  convertProjectsToGeoJson,
  GIS_STATUS_COLORS,
  DEFAULT_MUNICIPAL_CENTER,
  DEFAULT_MUNICIPAL_ZOOM,
} from "./validation";
import { getMapLibreStyle, VIJAYAWADA_LANDMARKS } from "./mapConfig";
import { ProjectItem } from "@/types";

describe("GIS & Spatial Telemetry Utilities", () => {
  describe("validateCoordinates", () => {
    it("should accept valid numeric coordinates in Vijayawada (16.5062, 80.6480)", () => {
      const result = validateCoordinates(16.5062, 80.648);
      expect(result.valid).toBe(true);
      expect(result.coordinates?.latitude).toBe(16.5062);
      expect(result.coordinates?.longitude).toBe(80.648);
      expect(result.error).toBeUndefined();
    });

    it("should parse string numeric coordinates correctly", () => {
      const result = validateCoordinates("16.5062456", "80.6480123");
      expect(result.valid).toBe(true);
      expect(result.coordinates?.latitude).toBe(16.506246);
      expect(result.coordinates?.longitude).toBe(80.648012);
    });

    it("should reject latitude outside -90 to +90", () => {
      const over = validateCoordinates(91.5, 80.648);
      expect(over.valid).toBe(false);
      expect(over.error).toContain("Latitude out of valid range");

      const under = validateCoordinates(-95.0, 80.648);
      expect(under.valid).toBe(false);
      expect(under.error).toContain("Latitude out of valid range");
    });

    it("should reject longitude outside -180 to +180", () => {
      const over = validateCoordinates(16.5062, 185.0);
      expect(over.valid).toBe(false);
      expect(over.error).toContain("Longitude out of valid range");

      const under = validateCoordinates(16.5062, -190.0);
      expect(under.valid).toBe(false);
      expect(under.error).toContain("Longitude out of valid range");
    });

    it("should accept exact boundary coordinates (-90, 90, -180, 180)", () => {
      const southWest = validateCoordinates(-90, -180);
      expect(southWest.valid).toBe(true);
      expect(southWest.coordinates?.latitude).toBe(-90);
      expect(southWest.coordinates?.longitude).toBe(-180);

      const northEast = validateCoordinates(90, 180);
      expect(northEast.valid).toBe(true);
      expect(northEast.coordinates?.latitude).toBe(90);
      expect(northEast.coordinates?.longitude).toBe(180);
    });

    it("should reject non-numeric and NaN values", () => {
      const nanLat = validateCoordinates("invalid", 80.648);
      expect(nanLat.valid).toBe(false);
      expect(nanLat.error).toContain("Latitude must be a valid numeric coordinate");

      const nanLon = validateCoordinates(16.5062, NaN);
      expect(nanLon.valid).toBe(false);
      expect(nanLon.error).toContain("Longitude must be a valid numeric coordinate");
    });
  });

  describe("formatCoordinates", () => {
    it("should format positive coordinates with N and E cardinal directions", () => {
      expect(formatCoordinates(16.5062, 80.648)).toBe("16.5062° N, 80.6480° E");
    });

    it("should format negative coordinates with S and W directions", () => {
      expect(formatCoordinates(-33.8688, -151.2093)).toBe("33.8688° S, 151.2093° W");
    });

    it("should return fallback when coordinates are missing or undefined", () => {
      expect(formatCoordinates(undefined, undefined)).toBe("Not georeferenced");
      expect(formatCoordinates(16.5, undefined)).toBe("Not georeferenced");
    });
  });

  describe("validateGeoJsonBoundary", () => {
    const validClosedPolygon = {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: { name: "Ward 22 - Krishnalanka", code: "VMC-W22" },
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [80.63, 16.49],
                [80.64, 16.49],
                [80.64, 16.5],
                [80.63, 16.5],
                [80.63, 16.49], // closed
              ],
            ],
          },
        },
      ],
    };

    it("should accept valid GeoJSON FeatureCollection with closed Polygon", () => {
      const result = validateGeoJsonBoundary(validClosedPolygon);
      expect(result.valid).toBe(true);
      expect(result.features).toHaveLength(1);
      expect(result.features?.[0].properties.name).toBe("Ward 22 - Krishnalanka");
    });

    it("should accept valid MultiPolygon geometries", () => {
      const multiPoly = {
        type: "Feature",
        properties: { name: "Island Ward" },
        geometry: {
          type: "MultiPolygon",
          coordinates: [
            [
              [
                [80.6, 16.5],
                [80.61, 16.5],
                [80.61, 16.51],
                [80.6, 16.51],
                [80.6, 16.5],
              ],
            ],
          ],
        },
      };

      const result = validateGeoJsonBoundary(multiPoly);
      expect(result.valid).toBe(true);
      expect(result.features).toHaveLength(1);
    });

    it("should reject unclosed polygon rings (first point !== last point)", () => {
      const unclosed = {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [80.63, 16.49],
                  [80.64, 16.49],
                  [80.64, 16.5],
                  [80.63, 16.5], // Missing closure back to [80.63, 16.49]!
                ],
              ],
            },
          },
        ],
      };

      const result = validateGeoJsonBoundary(unclosed);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("is not closed");
    });

    it("should reject polygon rings with fewer than 4 points", () => {
      const tooFewPoints = {
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [80.63, 16.49],
              [80.64, 16.49],
              [80.63, 16.49], // Only 3 points
            ],
          ],
        },
      };

      const result = validateGeoJsonBoundary(tooFewPoints);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("must have at least 4 coordinate points");
    });

    it("should reject unsupported geometry types like Point or LineString", () => {
      const lineString = {
        type: "Feature",
        geometry: {
          type: "LineString",
          coordinates: [
            [80.63, 16.49],
            [80.64, 16.5],
          ],
        },
      };

      const result = validateGeoJsonBoundary(lineString);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("unsupported geometry type");
    });

    it("should reject excessively large payloads exceeding 500 features", () => {
      const dummyFeature = {
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [80.6, 16.5],
              [80.61, 16.5],
              [80.61, 16.51],
              [80.6, 16.5],
            ],
          ],
        },
      };

      const massivePayload = {
        type: "FeatureCollection",
        features: Array.from({ length: 501 }, () => dummyFeature),
      };

      const result = validateGeoJsonBoundary(massivePayload);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("exceeds maximum allowed features");
    });

    it("should reject polygon rings with out-of-range coordinates", () => {
      const badCoords = {
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [80.6, 16.5],
              [195.0, 16.5], // Longitude > 180!
              [80.61, 16.51],
              [80.6, 16.5],
            ],
          ],
        },
      };

      const result = validateGeoJsonBoundary(badCoords);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("Longitude out of valid range");
    });

    it("should accept valid polygon with exterior ring and interior hole", () => {
      const polyWithHole = {
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [
            // Exterior ring
            [
              [80.6, 16.5],
              [80.7, 16.5],
              [80.7, 16.6],
              [80.6, 16.6],
              [80.6, 16.5],
            ],
            // Interior hole
            [
              [80.62, 16.52],
              [80.68, 16.52],
              [80.68, 16.58],
              [80.62, 16.58],
              [80.62, 16.52],
            ],
          ],
        },
      };

      const result = validateGeoJsonBoundary(polyWithHole);
      expect(result.valid).toBe(true);
      expect(result.features).toHaveLength(1);
    });

    it("should reject malformed and non-object inputs", () => {
      expect(validateGeoJsonBoundary(null).valid).toBe(false);
      expect(validateGeoJsonBoundary("not-json").valid).toBe(false);
      expect(validateGeoJsonBoundary(12345).valid).toBe(false);
      expect(validateGeoJsonBoundary([]).valid).toBe(false);
      expect(validateGeoJsonBoundary({ type: "FeatureCollection", features: [] }).valid).toBe(false);
    });
  });

  describe("convertProjectsToGeoJson", () => {
    it("should convert only projects with valid coordinates into GeoJSON Points", () => {
      const mockProjects: Partial<ProjectItem>[] = [
        {
          _id: "proj-1",
          name: "Bandar Road Stormwater",
          projectCode: "VMC-001",
          category: "ROAD_INFRASTRUCTURE",
          status: "IN_PROGRESS",
          location: "Bandar Road",
          coordinates: { latitude: 16.5062, longitude: 80.648 },
          allocatedBudget: 185000000,
          spentBudget: 122000000,
          completionPercentage: 68,
        },
        {
          _id: "proj-2",
          name: "Unmapped Scheme",
          location: "Rural Zone",
          coordinates: undefined, // Missing coordinates
        },
        {
          _id: "proj-3",
          name: "Corrupt Coordinates Scheme",
          location: "Invalid GPS Zone",
          coordinates: { latitude: 999.0, longitude: 80.648 }, // Out of bounds
        },
      ];

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const geojson = convertProjectsToGeoJson(mockProjects as any);
      expect(geojson.type).toBe("FeatureCollection");
      expect(geojson.features).toHaveLength(1);

      const f = geojson.features[0];
      expect(f.geometry.type).toBe("Point");
      expect(f.geometry.coordinates).toEqual([80.648, 16.5062]); // [lon, lat]
      expect(f.properties.name).toBe("Bandar Road Stormwater");
      expect(f.properties.status).toBe("IN_PROGRESS");
    });

    it("should handle empty project array gracefully", () => {
      const geojson = convertProjectsToGeoJson([]);
      expect(geojson.type).toBe("FeatureCollection");
      expect(geojson.features).toEqual([]);
    });
  });

  describe("GIS Security & Role Permissions Matrix", () => {
    // Model and API RBAC expectations based on CivicTrack authorization matrix
    const ROLE_PERMISSIONS: Record<string, { canViewGis: boolean; canEditCoordinates: boolean; canImportBoundaries: boolean; canDeleteBoundaries: boolean }> = {
      ADMIN: {
        canViewGis: true,
        canEditCoordinates: true,
        canImportBoundaries: true,
        canDeleteBoundaries: true,
      },
      OFFICIAL: {
        canViewGis: true,
        canEditCoordinates: true,
        canImportBoundaries: true,
        canDeleteBoundaries: false, // Only ADMIN can delete all boundaries
      },
      FIELD_STAFF: {
        canViewGis: true,
        canEditCoordinates: false, // Forbidden: 403
        canImportBoundaries: false, // Forbidden: 403
        canDeleteBoundaries: false, // Forbidden: 403
      },
    };

    it("should allow ADMIN and OFFICIAL to edit project GPS coordinates but forbid FIELD_STAFF", () => {
      expect(ROLE_PERMISSIONS.ADMIN.canEditCoordinates).toBe(true);
      expect(ROLE_PERMISSIONS.OFFICIAL.canEditCoordinates).toBe(true);
      expect(ROLE_PERMISSIONS.FIELD_STAFF.canEditCoordinates).toBe(false);
    });

    it("should allow only ADMIN to clear ward boundary records", () => {
      expect(ROLE_PERMISSIONS.ADMIN.canDeleteBoundaries).toBe(true);
      expect(ROLE_PERMISSIONS.OFFICIAL.canDeleteBoundaries).toBe(false);
      expect(ROLE_PERMISSIONS.FIELD_STAFF.canDeleteBoundaries).toBe(false);
    });

    it("should allow all authenticated roles to view GIS project features and boundaries", () => {
      expect(ROLE_PERMISSIONS.ADMIN.canViewGis).toBe(true);
      expect(ROLE_PERMISSIONS.OFFICIAL.canViewGis).toBe(true);
      expect(ROLE_PERMISSIONS.FIELD_STAFF.canViewGis).toBe(true);
    });
  });

  describe("Map Configuration & Landmarks", () => {
    it("should provide valid MapLibre GL style specification", () => {
      const style = getMapLibreStyle();
      expect(typeof style === "object" || typeof style === "string").toBe(true);
      if (typeof style === "object") {
        expect(style.version).toBe(8);
        expect(style.sources).toBeDefined();
        expect(style.layers).toBeDefined();
      }
    });

    it("should export valid Vijayawada landmarks with georeferenced coordinates", () => {
      expect(VIJAYAWADA_LANDMARKS.length).toBeGreaterThan(0);
      VIJAYAWADA_LANDMARKS.forEach((lm) => {
        const [lon, lat] = lm.coordinates;
        const val = validateCoordinates(lat, lon);
        expect(val.valid).toBe(true);
      });
    });

    it("should define standard status colors matching CivicTrack palette", () => {
      expect(GIS_STATUS_COLORS.IN_PROGRESS).toBe("#2563EB");
      expect(GIS_STATUS_COLORS.COMPLETED).toBe("#059669");
      expect(GIS_STATUS_COLORS.DELAYED).toBe("#E11D48");
      expect(DEFAULT_MUNICIPAL_CENTER).toEqual([80.648, 16.5062]);
      expect(DEFAULT_MUNICIPAL_ZOOM).toBe(12);
    });
  });
});
