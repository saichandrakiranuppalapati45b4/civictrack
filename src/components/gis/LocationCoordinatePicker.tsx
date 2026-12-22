"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  MapPin,
  Crosshair,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  getMapLibreStyle,
  ensureMapLibreWorker,
  VIJAYAWADA_LANDMARKS,
} from "@/lib/gis/mapConfig";
import {
  validateCoordinates,
  DEFAULT_MUNICIPAL_CENTER,
  DEFAULT_MUNICIPAL_ZOOM,
  formatCoordinates,
} from "@/lib/gis/validation";

interface LocationCoordinatePickerProps {
  initialLatitude?: number;
  initialLongitude?: number;
  initialLocation?: string;
  onCoordinatesChange?: (coords: { latitude: number; longitude: number }) => void;
  onLocationChange?: (location: string) => void;
  onSave?: (coords: { latitude: number; longitude: number; location?: string }) => Promise<void>;
  readOnly?: boolean;
  className?: string;
}

export function LocationCoordinatePicker({
  initialLatitude,
  initialLongitude,
  initialLocation = "",
  onCoordinatesChange,
  onLocationChange,
  onSave,
  readOnly = false,
  className = "",
}: LocationCoordinatePickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  const onCoordinatesChangeRef = useRef(onCoordinatesChange);
  onCoordinatesChangeRef.current = onCoordinatesChange;
  const onLocationChangeRef = useRef(onLocationChange);
  onLocationChangeRef.current = onLocationChange;

  const [latInput, setLatInput] = useState<string>(
    initialLatitude !== undefined ? String(initialLatitude) : ""
  );
  const [lonInput, setLonInput] = useState<string>(
    initialLongitude !== undefined ? String(initialLongitude) : ""
  );
  const [locationName, setLocationName] = useState<string>(initialLocation);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Sync internal state if initial props change
  useEffect(() => {
    if (initialLatitude !== undefined) setLatInput(String(initialLatitude));
    if (initialLongitude !== undefined) setLonInput(String(initialLongitude));
    if (initialLocation) setLocationName(initialLocation);
  }, [initialLatitude, initialLongitude, initialLocation]);

  // Update marker position on the map
  const updateMapMarker = useCallback((lng: number, lat: number, pan = true) => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    if (!markerRef.current) {
      const el = document.createElement("div");
      el.className = "cursor-grab";
      el.innerHTML = `
        <div style="background: #2563EB; color: white; border-radius: 9999px; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2); border: 2.5px solid white;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
        </div>
      `;

      const marker = new maplibregl.Marker({
        element: el,
        draggable: !readOnly,
      })
        .setLngLat([lng, lat])
        .addTo(map);

      if (!readOnly) {
        marker.on("dragend", () => {
          const pos = marker.getLngLat();
          setLatInput(pos.lat.toFixed(6));
          setLonInput(pos.lng.toFixed(6));
          setValidationError(null);
          onCoordinatesChangeRef.current?.({
            latitude: Number(pos.lat.toFixed(6)),
            longitude: Number(pos.lng.toFixed(6)),
          });
        });
      }

      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat([lng, lat]);
    }

    if (pan) {
      map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 13) });
    }
  }, [readOnly]);

  // Initialize MapLibre GL once on mount
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    ensureMapLibreWorker();

    const initialCenter: [number, number] =
      initialLongitude !== undefined && initialLatitude !== undefined
        ? [initialLongitude, initialLatitude]
        : DEFAULT_MUNICIPAL_CENTER;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: getMapLibreStyle(),
      center: initialCenter,
      zoom: initialLongitude !== undefined ? 14 : DEFAULT_MUNICIPAL_ZOOM,
      attributionControl: { compact: true },
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: true, showZoom: true }),
      "top-right"
    );

    map.on("error", (e) => {
      // Suppress noisy cancelled requests during rapid pan
      if (e.error && (e.error as { status?: number }).status !== 0) {
        console.warn("MapLibre coordinate picker notice:", e.error?.message || e);
      }
    });

    map.on("load", () => {
      if (initialLongitude !== undefined && initialLatitude !== undefined) {
        updateMapMarker(initialLongitude, initialLatitude, false);
      }
    });

    if (!readOnly) {
      map.on("click", (e: maplibregl.MapMouseEvent) => {
        const { lng, lat } = e.lngLat;
        setLatInput(lat.toFixed(6));
        setLonInput(lng.toFixed(6));
        setValidationError(null);
        updateMapMarker(lng, lat, false);
        onCoordinatesChangeRef.current?.({
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
        });
      });
    }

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
      markerRef.current?.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [readOnly, updateMapMarker]); // eslint-disable-line react-hooks/exhaustive-deps

  // Synchronize marker when initial props change asynchronously without destroying the map
  useEffect(() => {
    if (
      mapRef.current &&
      initialLongitude !== undefined &&
      initialLatitude !== undefined
    ) {
      if (mapRef.current.isStyleLoaded()) {
        updateMapMarker(initialLongitude, initialLatitude, false);
      } else {
        mapRef.current.once("load", () => {
          updateMapMarker(initialLongitude, initialLatitude, false);
        });
      }
    }
  }, [initialLatitude, initialLongitude, updateMapMarker]);

  // Apply manual input coordinates
  const handleApplyCoordinates = () => {
    setValidationError(null);
    setSaveSuccess(false);

    if (!latInput.trim() || !lonInput.trim()) {
      setValidationError("Both Latitude and Longitude are required.");
      return;
    }

    const val = validateCoordinates(latInput, lonInput);
    if (!val.valid || !val.coordinates) {
      setValidationError(val.error || "Invalid coordinates specified");
      return;
    }

    updateMapMarker(val.coordinates.longitude, val.coordinates.latitude, true);
    onCoordinatesChange?.(val.coordinates);
  };

  const handleSelectLandmark = (landmark: typeof VIJAYAWADA_LANDMARKS[0]) => {
    const [lng, lat] = landmark.coordinates;
    setLatInput(lat.toFixed(6));
    setLonInput(lng.toFixed(6));
    setLocationName((prev) => (prev ? prev : landmark.name));
    setValidationError(null);
    updateMapMarker(lng, lat, true);
    onCoordinatesChange?.({ latitude: lat, longitude: lng });
    onLocationChange?.(landmark.name);
  };

  const handleSaveCoordinates = async () => {
    if (!onSave) return;
    setValidationError(null);
    setSaveSuccess(false);

    const val = validateCoordinates(latInput, lonInput);
    if (!val.valid || !val.coordinates) {
      setValidationError(val.error || "Please set valid coordinates before saving");
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        latitude: val.coordinates.latitude,
        longitude: val.coordinates.longitude,
        location: locationName.trim() || undefined,
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: unknown) {
      console.error(err);
      setValidationError(err instanceof Error ? err.message : "Failed to save coordinates");
    } finally {
      setIsSaving(false);
    }
  };

  const hasCoords = Boolean(latInput && lonInput && !isNaN(Number(latInput)) && !isNaN(Number(lonInput)));

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Map Container */}
      <div className="relative w-full h-[280px] sm:h-[320px] rounded-xl overflow-hidden border border-border bg-slate-100 shadow-2xs">
        <div ref={mapContainerRef} className="w-full h-full" />

        {!readOnly && (
          <div className="absolute top-2 left-2 z-10 bg-surface/90 backdrop-blur-xs px-2.5 py-1 rounded-md border border-border text-[11px] text-slate-700 shadow-xs flex items-center gap-1.5">
            <Crosshair className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>Click map or drag pin to position</span>
          </div>
        )}

        {hasCoords && (
          <div className="absolute bottom-2 left-2 z-10 bg-surface/95 backdrop-blur-xs px-2.5 py-1 rounded-md border border-border text-[11px] text-slate-800 shadow-xs font-mono font-medium">
            📍 {formatCoordinates(Number(latInput), Number(lonInput))}
          </div>
        )}
      </div>

      {/* Inputs & Validation */}
      {!readOnly && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Latitude (° N/S)
              </label>
              <input
                type="number"
                step="0.000001"
                min="-90"
                max="90"
                placeholder="e.g. 16.506200"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                onBlur={handleApplyCoordinates}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Longitude (° E/W)
              </label>
              <input
                type="number"
                step="0.000001"
                min="-180"
                max="180"
                placeholder="e.g. 80.648000"
                value={lonInput}
                onChange={(e) => setLonInput(e.target.value)}
                onBlur={handleApplyCoordinates}
                className="w-full bg-slate-50 border border-border rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary font-mono"
              />
            </div>
          </div>

          {/* Quick Landmark Presets */}
          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
              Snap to Municipal Landmark:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {VIJAYAWADA_LANDMARKS.slice(0, 5).map((landmark) => (
                <button
                  key={landmark.name}
                  type="button"
                  onClick={() => handleSelectLandmark(landmark)}
                  className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 hover:bg-blue-50 hover:text-primary text-slate-700 border border-slate-200 transition-colors"
                >
                  {landmark.name}
                </button>
              ))}
            </div>
          </div>

          {/* Validation Error Message */}
          {validationError && (
            <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Save Success */}
          {saveSuccess && (
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Coordinates updated and saved successfully!</span>
            </div>
          )}

          {/* Optional Action Bar */}
          {onSave && (
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={isSaving || !hasCoords}
                onClick={handleSaveCoordinates}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Saving Location...
                  </>
                ) : (
                  <>
                    <MapPin className="w-3.5 h-3.5 mr-1.5" />
                    Save Coordinates
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
