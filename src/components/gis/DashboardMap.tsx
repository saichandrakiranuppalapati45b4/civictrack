"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  MapPin,
  Search,
  RotateCcw,
  Upload,
  Maximize2,
  Loader2,
  Info,
  CheckCircle2,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getMapLibreStyle, ensureMapLibreWorker } from "@/lib/gis/mapConfig";
import {
  DEFAULT_MUNICIPAL_CENTER,
  DEFAULT_MUNICIPAL_ZOOM,
  GIS_STATUS_COLORS,
} from "@/lib/gis/validation";
import {
  GeoJsonFeatureCollection,
  UserSession,
} from "@/types";
import { formatCurrency } from "@/lib/utils";

interface DashboardMapProps {
  currentUser?: UserSession | null;
  onOpenImportModal?: () => void;
  className?: string;
}

export function DashboardMap({
  currentUser,
  onOpenImportModal,
  className = "",
}: DashboardMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const activePopupRef = useRef<maplibregl.Popup | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  // Data states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projectGeoJson, setProjectGeoJson] = useState<GeoJsonFeatureCollection>({
    type: "FeatureCollection",
    features: [],
  });
  const [boundaryGeoJson, setBoundaryGeoJson] = useState<GeoJsonFeatureCollection>({
    type: "FeatureCollection",
    features: [],
  });
  const [datasetAvailable, setDatasetAvailable] = useState<boolean>(false);

  const [summary, setSummary] = useState({
    totalProjects: 0,
    mappedProjects: 0,
    unmappedProjects: 0,
  });

  // Filters
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  // Layer Visibility
  const [showMarkers, setShowMarkers] = useState(true);
  const [showClusters, setShowClusters] = useState(true);
  const [showBoundaries, setShowBoundaries] = useState(true);

  // Fetch GIS Projects & Boundaries data
  const fetchGisData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (search) query.set("search", search);
      if (selectedStatus !== "ALL") query.set("status", selectedStatus);
      if (selectedCategory !== "ALL") query.set("category", selectedCategory);

      const [projRes, bndRes] = await Promise.all([
        fetch(`/api/gis/projects?${query.toString()}`),
        fetch("/api/gis/boundaries"),
      ]);

      if (!projRes.ok) throw new Error("Failed to load GIS project telemetry");
      const projData = await projRes.json();
      if (projData.success) {
        setProjectGeoJson(projData.geojson);
        if (projData.summary) {
          setSummary(projData.summary);
        }
      }

      if (bndRes.ok) {
        const bndData = await bndRes.json();
        if (bndData.success) {
          setBoundaryGeoJson(bndData.boundaries);
          setDatasetAvailable(bndData.datasetAvailable);
        }
      }
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Error fetching GIS data");
    } finally {
      setLoading(false);
    }
  }, [search, selectedStatus, selectedCategory]);

  useEffect(() => {
    fetchGisData();
  }, [fetchGisData]);

  // Initialize MapLibre GL instance
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    ensureMapLibreWorker();

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: getMapLibreStyle(),
      center: DEFAULT_MUNICIPAL_CENTER,
      zoom: DEFAULT_MUNICIPAL_ZOOM,
      attributionControl: { compact: true },
    });

    // Add navigation controls
    map.addControl(
      new maplibregl.NavigationControl({
        showCompass: true,
        showZoom: true,
        visualizePitch: true,
      }),
      "top-right"
    );

    map.addControl(new maplibregl.FullscreenControl(), "top-right");

    map.on("error", (e) => {
      // Suppress noisy cancelled requests during rapid pan
      if (e.error && (e.error as { status?: number }).status !== 0) {
        console.warn("MapLibre telemetry notice:", e.error?.message || e);
      }
    });

    map.on("load", () => {
      // 1. Add Ward Boundaries Source & Layers
      map.addSource("ward-boundaries", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      // Boundary Fill
      map.addLayer({
        id: "ward-boundaries-fill",
        type: "fill",
        source: "ward-boundaries",
        paint: {
          "fill-color": "#2563EB",
          "fill-opacity": 0.08,
        },
      });

      // Boundary Outline
      map.addLayer({
        id: "ward-boundaries-line",
        type: "line",
        source: "ward-boundaries",
        paint: {
          "line-color": "#3B82F6",
          "line-width": 1.5,
          "line-dasharray": [2, 1],
        },
      });

      // 2. Add Projects GeoJSON Source with Clustering
      map.addSource("projects-source", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
        cluster: true,
        clusterMaxZoom: 14,
        clusterRadius: 45,
      });

      // Cluster Circles Layer
      map.addLayer({
        id: "clusters",
        type: "circle",
        source: "projects-source",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": [
            "step",
            ["get", "point_count"],
            "#3B82F6", // 2-4 projects (Blue)
            5,
            "#1D4ED8", // 5-9 projects (Darker blue)
            10,
            "#1E40AF", // 10+ projects
          ],
          "circle-radius": [
            "step",
            ["get", "point_count"],
            18,
            5,
            24,
            10,
            30,
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      });

      // Cluster Count Labels
      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: "projects-source",
        filter: ["has", "point_count"],
        layout: {
          "text-field": "{point_count_abbreviated}",
          "text-size": 12,
        },
        paint: {
          "text-color": "#ffffff",
        },
      });

      // Unclustered Project Points Layer
      map.addLayer({
        id: "unclustered-projects",
        type: "circle",
        source: "projects-source",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": [
            "match",
            ["get", "status"],
            "COMPLETED",
            GIS_STATUS_COLORS.COMPLETED,
            "IN_PROGRESS",
            GIS_STATUS_COLORS.IN_PROGRESS,
            "DELAYED",
            GIS_STATUS_COLORS.DELAYED,
            "ON_HOLD",
            GIS_STATUS_COLORS.ON_HOLD,
            "PLANNED",
            GIS_STATUS_COLORS.PLANNED,
            "#2563EB",
          ],
          "circle-radius": 8,
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#ffffff",
        },
      });

      // Click on cluster zooms into it
      map.on("click", "clusters", (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
        const features = map.queryRenderedFeatures(e.point, {
          layers: ["clusters"],
        });
        const clusterId = features[0]?.properties?.cluster_id;
        const source = map.getSource("projects-source") as maplibregl.GeoJSONSource;

        if (source && clusterId !== undefined) {
          source.getClusterExpansionZoom(clusterId).then((zoom: number) => {
            const geom = features[0].geometry as GeoJSON.Point;
            map.easeTo({
              center: geom.coordinates as [number, number],
              zoom,
            });
          });
        }
      });

      // Click on unclustered project shows detailed popup
      map.on("click", "unclustered-projects", (e: maplibregl.MapMouseEvent & { features?: maplibregl.MapGeoJSONFeature[] }) => {
        if (!e.features || !e.features[0]) return;
        const feature = e.features[0];
        const geom = feature.geometry as GeoJSON.Point;
        const props = feature.properties || {};

        if (activePopupRef.current) {
          activePopupRef.current.remove();
        }

        const statusColor = GIS_STATUS_COLORS[props.status] || "#2563EB";
        const formattedBudget = formatCurrency(Number(props.allocatedBudget) || 0);

        const popupHtml = `
          <div style="font-family: inherit; padding: 4px; min-width: 220px; max-width: 280px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
              <span style="font-family: monospace; font-size: 10px; font-weight: bold; background: #eff6ff; color: #1d4ed8; padding: 2px 6px; border-radius: 4px; border: 1px solid #bfdbfe;">
                ${props.projectCode || "SCHEME"}
              </span>
              <span style="font-size: 10px; font-weight: bold; color: ${statusColor}; text-transform: uppercase;">
                ${(props.status || "").replace(/_/g, " ")}
              </span>
            </div>
            <h4 style="font-weight: 700; font-size: 13px; color: #0f172a; margin: 0 0 4px 0; line-height: 1.3;">
              ${props.name}
            </h4>
            <p style="font-size: 11px; color: #64748b; margin: 0 0 8px 0;">
              📍 ${props.location}
            </p>
            <div style="background: #f8fafc; border-radius: 6px; padding: 6px 8px; margin-bottom: 8px; font-size: 11px; border: 1px solid #e2e8f0;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span style="color: #64748b;">Budget:</span>
                <strong style="color: #0f172a;">${formattedBudget}</strong>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                <span style="color: #64748b;">Progress:</span>
                <strong style="color: #047857;">${props.completionPercentage}%</strong>
              </div>
              <div style="width: 100%; height: 5px; background: #e2e8f0; border-radius: 9999px; overflow: hidden;">
                <div style="width: ${props.completionPercentage}%; height: 100%; background: #047857;"></div>
              </div>
            </div>
            <a href="/projects/${props.id}" style="display: block; text-align: center; background: #2563EB; color: #ffffff; padding: 6px 10px; border-radius: 6px; text-decoration: none; font-size: 11px; font-weight: 600;">
              Inspect Project Details →
            </a>
          </div>
        `;

        const popup = new maplibregl.Popup({
          offset: 14,
          closeButton: true,
          maxWidth: "320px",
        })
          .setLngLat(geom.coordinates as [number, number])
          .setHTML(popupHtml)
          .addTo(map);

        activePopupRef.current = popup;
      });

      // Cursor changes on hover
      map.on("mouseenter", "clusters", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "clusters", () => {
        map.getCanvas().style.cursor = "";
      });
      map.on("mouseenter", "unclustered-projects", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "unclustered-projects", () => {
        map.getCanvas().style.cursor = "";
      });
    });

    // Attach ResizeObserver to keep canvas crisp during responsive layout changes
    if (typeof ResizeObserver !== "undefined" && mapContainerRef.current) {
      const observer = new ResizeObserver(() => {
        if (mapRef.current) {
          mapRef.current.resize();
        }
      });
      observer.observe(mapContainerRef.current);
      resizeObserverRef.current = observer;
    }

    mapRef.current = map;

    return () => {
      resizeObserverRef.current?.disconnect();
      activePopupRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync Project GeoJSON data to map source
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    if (map.isStyleLoaded()) {
      const source = map.getSource("projects-source") as maplibregl.GeoJSONSource;
      if (source) {
        source.setData(projectGeoJson as unknown as GeoJSON.FeatureCollection);
      }
    } else {
      map.once("load", () => {
        const source = map.getSource("projects-source") as maplibregl.GeoJSONSource;
        if (source) {
          source.setData(projectGeoJson as unknown as GeoJSON.FeatureCollection);
        }
      });
    }
  }, [projectGeoJson]);

  // Sync Boundary GeoJSON data to map source
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    if (map.isStyleLoaded()) {
      const source = map.getSource("ward-boundaries") as maplibregl.GeoJSONSource;
      if (source) {
        source.setData(boundaryGeoJson as unknown as GeoJSON.FeatureCollection);
      }
    } else {
      map.once("load", () => {
        const source = map.getSource("ward-boundaries") as maplibregl.GeoJSONSource;
        if (source) {
          source.setData(boundaryGeoJson as unknown as GeoJSON.FeatureCollection);
        }
      });
    }
  }, [boundaryGeoJson]);

  // Handle Layer Visibility Toggles
  useEffect(() => {
    if (!mapRef.current || !mapRef.current.isStyleLoaded()) return;
    const map = mapRef.current;

    // Toggle markers & clusters
    const markerVisibility = showMarkers ? "visible" : "none";
    if (map.getLayer("unclustered-projects")) {
      map.setLayoutProperty("unclustered-projects", "visibility", markerVisibility);
    }

    const clusterVisibility = showMarkers && showClusters ? "visible" : "none";
    if (map.getLayer("clusters")) {
      map.setLayoutProperty("clusters", "visibility", clusterVisibility);
    }
    if (map.getLayer("cluster-count")) {
      map.setLayoutProperty("cluster-count", "visibility", clusterVisibility);
    }

    // Toggle boundary layers
    const boundaryVisibility = showBoundaries ? "visible" : "none";
    if (map.getLayer("ward-boundaries-fill")) {
      map.setLayoutProperty("ward-boundaries-fill", "visibility", boundaryVisibility);
    }
    if (map.getLayer("ward-boundaries-line")) {
      map.setLayoutProperty("ward-boundaries-line", "visibility", boundaryVisibility);
    }
  }, [showMarkers, showClusters, showBoundaries]);

  // Fit bounds to all project points
  const handleFitAllProjects = () => {
    if (!mapRef.current) return;
    if (projectGeoJson.features.length === 0) {
      mapRef.current.flyTo({
        center: DEFAULT_MUNICIPAL_CENTER,
        zoom: DEFAULT_MUNICIPAL_ZOOM,
      });
      return;
    }

    const bounds = new maplibregl.LngLatBounds();
    projectGeoJson.features.forEach((f) => {
      if (
        f.geometry?.type === "Point" &&
        Array.isArray(f.geometry.coordinates) &&
        f.geometry.coordinates.length >= 2 &&
        typeof f.geometry.coordinates[0] === "number" &&
        typeof f.geometry.coordinates[1] === "number" &&
        !isNaN(f.geometry.coordinates[0]) &&
        !isNaN(f.geometry.coordinates[1])
      ) {
        bounds.extend(f.geometry.coordinates as [number, number]);
      }
    });

    if (bounds.isEmpty()) {
      mapRef.current.flyTo({
        center: DEFAULT_MUNICIPAL_CENTER,
        zoom: DEFAULT_MUNICIPAL_ZOOM,
      });
      return;
    }

    mapRef.current.fitBounds(bounds, {
      padding: { top: 60, bottom: 60, left: 60, right: 60 },
      maxZoom: 15,
    });
  };

  const handleResetFilters = () => {
    setSearch("");
    setSelectedStatus("ALL");
    setSelectedCategory("ALL");
  };

  return (
    <Card className={`overflow-hidden border border-border p-0 bg-surface shadow-xs flex flex-col ${className}`}>
      {/* Top Controls & Filter Bar */}
      <div className="p-3 sm:p-4 border-b border-border bg-slate-50/70 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-primary flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                Municipal GIS Telemetry Map
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-blue-50 text-primary border border-blue-200">
                  MapLibre GL
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Spatial tracking, marker clustering &amp; administrative ward overlay
              </p>
            </div>
          </div>

          {/* Action buttons & Stats pill */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-medium text-slate-600 bg-surface border border-border px-2.5 py-1 rounded-md">
              Mapped: <strong className="text-primary">{summary.mappedProjects}</strong> / {summary.totalProjects}
            </span>

            {onOpenImportModal && currentUser && (currentUser.role === "ADMIN" || currentUser.role === "OFFICIAL") && (
              <Button
                variant="outline"
                size="sm"
                onClick={onOpenImportModal}
                className="text-xs flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                Import Ward GeoJSON
              </Button>
            )}

            {(search || selectedStatus !== "ALL" || selectedCategory !== "ALL") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
                title="Reset search and filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </Button>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={handleFitAllProjects}
              className="text-xs flex items-center gap-1"
              title="Fit map to all visible projects"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Fit Projects
            </Button>
          </div>
        </div>

        {/* Filter Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
          {/* Keyword Search */}
          <div className="relative sm:col-span-2">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by project name, code, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface border border-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full bg-surface border border-border rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="ALL">All Statuses</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="DELAYED">Delayed / Risk</option>
              <option value="PLANNED">Planned</option>
              <option value="ON_HOLD">On Hold</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-surface border border-border rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="ALL">All Categories</option>
              <option value="ROAD_INFRASTRUCTURE">Road Infrastructure</option>
              <option value="WATER_FACILITIES">Water Facilities</option>
              <option value="SANITATION">Sanitation</option>
              <option value="LIGHTING">Lighting</option>
              <option value="WASTE_MANAGEMENT">Waste Management</option>
              <option value="PUBLIC_BUILDINGS">Public Buildings</option>
            </select>
          </div>
        </div>

        {/* Error notification */}
        {error && (
          <div className="flex items-center gap-1.5 p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            <Info className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Boundary Dataset Status Indicator */}
        {!datasetAvailable && (
          <div className="flex items-center justify-between p-2 rounded-lg bg-amber-50/80 border border-amber-200 text-amber-800 text-[11px]">
            <div className="flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                <strong>Official Ward Boundaries:</strong> Dataset unavailable. Showing project location coordinates.
              </span>
            </div>
            {onOpenImportModal && currentUser && (currentUser.role === "ADMIN" || currentUser.role === "OFFICIAL") && (
              <button
                type="button"
                onClick={onOpenImportModal}
                className="text-amber-900 font-bold hover:underline shrink-0 ml-2"
              >
                + Import Verified GeoJSON
              </button>
            )}
          </div>
        )}

        {datasetAvailable && (
          <div className="flex items-center gap-1.5 p-1.5 px-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200 text-emerald-800 text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              <strong>Verified Ward Boundaries Active:</strong> {boundaryGeoJson.features.length} administrative boundaries mapped.
            </span>
          </div>
        )}
      </div>

      {/* Map Canvas with Floating Controls & Legend */}
      <div className="relative w-full h-[450px] sm:h-[500px] bg-slate-100">
        <div ref={mapContainerRef} className="w-full h-full" />

        {loading && (
          <div className="absolute inset-0 bg-surface/40 backdrop-blur-2xs flex items-center justify-center z-10">
            <div className="flex items-center gap-2 bg-surface px-4 py-2 rounded-lg shadow-md border border-border text-xs text-slate-700 font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
              Updating GIS Telemetry...
            </div>
          </div>
        )}

        {/* Floating Layer Controls (Bottom Left) */}
        <div className="absolute bottom-3 left-3 z-10 bg-surface/95 backdrop-blur-xs border border-border rounded-lg p-2.5 shadow-sm text-xs space-y-1.5 max-w-[200px]">
          <p className="font-bold text-[11px] text-slate-700 uppercase tracking-wider mb-1">
            Layer Controls
          </p>
          <label className="flex items-center gap-1.5 text-slate-600 hover:text-slate-900 cursor-pointer text-[11px]">
            <input
              type="checkbox"
              checked={showMarkers}
              onChange={(e) => setShowMarkers(e.target.checked)}
              className="rounded text-primary focus:ring-0"
            />
            <span>Project Markers</span>
          </label>
          <label className="flex items-center gap-1.5 text-slate-600 hover:text-slate-900 cursor-pointer text-[11px]">
            <input
              type="checkbox"
              checked={showClusters}
              onChange={(e) => setShowClusters(e.target.checked)}
              disabled={!showMarkers}
              className="rounded text-primary focus:ring-0"
            />
            <span>Marker Clustering</span>
          </label>
          <label className="flex items-center gap-1.5 text-slate-600 hover:text-slate-900 cursor-pointer text-[11px]">
            <input
              type="checkbox"
              checked={showBoundaries}
              onChange={(e) => setShowBoundaries(e.target.checked)}
              className="rounded text-primary focus:ring-0"
            />
            <span>Ward Boundaries</span>
          </label>
        </div>

        {/* Floating Legend (Bottom Right) */}
        <div className="absolute bottom-3 right-12 z-10 hidden sm:block bg-surface/95 backdrop-blur-xs border border-border rounded-lg p-2.5 shadow-sm text-[11px] space-y-1">
          <p className="font-bold text-[10px] text-slate-500 uppercase tracking-wider mb-1">
            Status Legend
          </p>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" />
            <span className="text-slate-700">In Progress</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
            <span className="text-slate-700">Completed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 shrink-0" />
            <span className="text-slate-700">Delayed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-600 shrink-0" />
            <span className="text-slate-700">Planned</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
