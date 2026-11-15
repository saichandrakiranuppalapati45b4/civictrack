"use client";

import React, { useState, useRef } from "react";
import {
  Upload,
  X,
  FileCode,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Info,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { validateGeoJsonBoundary } from "@/lib/gis/validation";
import { UserSession } from "@/types";

interface GeoJsonImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: () => void;
  currentUser?: UserSession | null;
}

export function GeoJsonImportModal({
  isOpen,
  onClose,
  onImportSuccess,
  currentUser,
}: GeoJsonImportModalProps) {
  const [activeTab, setActiveTab] = useState<"file" | "paste">("file");
  const [rawText, setRawText] = useState("");
  const [sourceAttribution, setSourceAttribution] = useState(
    "Municipal Administration & Urban Development Department, AP"
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [isValidating, setIsValidating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    error?: string;
    featureCount?: number;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    parsedPayload?: any;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setIsValidating(true);
    setValidationResult(null);

    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = validateGeoJsonBoundary(json);

      if (res.valid && res.features) {
        setValidationResult({
          valid: true,
          featureCount: res.features.length,
          parsedPayload: json,
        });
      } else {
        setValidationResult({
          valid: false,
          error: res.error || "Invalid GeoJSON boundary polygon format",
        });
      }
    } catch {
      setValidationResult({
        valid: false,
        error: "Failed to parse file: Content is not valid JSON.",
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleValidatePasted = () => {
    if (!rawText.trim()) {
      setValidationResult({
        valid: false,
        error: "Please paste GeoJSON content to validate",
      });
      return;
    }

    setIsValidating(true);
    setValidationResult(null);

    try {
      const json = JSON.parse(rawText.trim());
      const res = validateGeoJsonBoundary(json);

      if (res.valid && res.features) {
        setValidationResult({
          valid: true,
          featureCount: res.features.length,
          parsedPayload: json,
        });
      } else {
        setValidationResult({
          valid: false,
          error: res.error || "Invalid GeoJSON boundary polygon format",
        });
      }
    } catch {
      setValidationResult({
        valid: false,
        error: "Invalid JSON syntax. Ensure correct GeoJSON structure.",
      });
    } finally {
      setIsValidating(false);
    }
  };

  const handleImport = async () => {
    if (!validationResult?.valid || !validationResult.parsedPayload) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/gis/boundaries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...validationResult.parsedPayload,
          source: sourceAttribution.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to import boundary dataset");
      }

      onImportSuccess();
      onClose();
    } catch (err: unknown) {
      console.error(err);
      setValidationResult((prev) => ({
        valid: false,
        error: err instanceof Error ? err.message : "Error importing boundary dataset",
        featureCount: prev?.featureCount,
        parsedPayload: prev?.parsedPayload,
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearAllBoundaries = async () => {
    if (!confirm("Are you sure you want to remove all existing municipal boundary records?")) {
      return;
    }

    setIsClearing(true);
    try {
      const res = await fetch("/api/gis/boundaries", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to clear boundary records");
      }
      onImportSuccess();
      onClose();
    } catch (err: unknown) {
      console.error(err);
      alert(err instanceof Error ? err.message : "Error clearing boundary records");
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <Card className="w-full max-w-xl bg-surface shadow-2xl relative my-8 border border-border">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border bg-slate-50/70">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-primary flex items-center justify-center">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Import Verified Ward Boundaries (GeoJSON)
              </h3>
              <p className="text-xs text-slate-500">
                Upload official municipal survey polygon or multipolygon files
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Official Data Notice */}
          <div className="p-3 rounded-lg bg-blue-50/80 border border-blue-200 text-blue-900 text-xs flex items-start gap-2">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              <strong>Authenticity Requirement:</strong> Only upload verified municipal survey data from Andhra Pradesh Urban Development Authorities. Fictional or fabricated ward boundaries are strictly prohibited.
            </span>
          </div>

          {/* Mode Tabs */}
          <div className="flex border-b border-border text-xs">
            <button
              type="button"
              onClick={() => {
                setActiveTab("file");
                setValidationResult(null);
              }}
              className={`pb-2 px-3 font-semibold border-b-2 transition-colors ${
                activeTab === "file"
                  ? "border-primary text-primary"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Upload .geojson File
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("paste");
                setValidationResult(null);
              }}
              className={`pb-2 px-3 font-semibold border-b-2 transition-colors ${
                activeTab === "paste"
                  ? "border-primary text-primary"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Paste GeoJSON Text
            </button>
          </div>

          {/* Source Attribution */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Data Source / Authority
            </label>
            <input
              type="text"
              value={sourceAttribution}
              onChange={(e) => setSourceAttribution(e.target.value)}
              placeholder="e.g. VMC Town Planning Wing Survey 2026"
              className="w-full bg-slate-50 border border-border rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {/* Tab 1: File Upload */}
          {activeTab === "file" && (
            <div>
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-primary rounded-xl p-6 text-center cursor-pointer bg-slate-50/60 hover:bg-blue-50/40 transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".geojson,.json,application/geo+json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="flex flex-col items-center gap-1.5">
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-primary flex items-center justify-center">
                    <FileCode className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-semibold text-slate-800 mt-1">
                    {selectedFile ? selectedFile.name : "Click to select GeoJSON file"}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Supports FeatureCollection containing Polygon or MultiPolygon geometries
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Paste GeoJSON */}
          {activeTab === "paste" && (
            <div className="space-y-2">
              <textarea
                rows={6}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder='Paste raw GeoJSON here: {"type": "FeatureCollection", "features": [...]}'
                className="w-full bg-slate-50 border border-border rounded-lg p-3 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleValidatePasted}
                disabled={isValidating || !rawText.trim()}
              >
                {isValidating ? "Validating..." : "Validate Syntax"}
              </Button>
            </div>
          )}

          {/* Validation Feedback */}
          {validationResult && (
            <div>
              {validationResult.valid ? (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Valid GeoJSON dataset: <strong>{validationResult.featureCount}</strong> verified boundary features ready to import.
                  </span>
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{validationResult.error}</span>
                </div>
              )}
            </div>
          )}

          {/* Action Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-border">
            {currentUser?.role === "ADMIN" ? (
              <button
                type="button"
                onClick={handleClearAllBoundaries}
                disabled={isClearing}
                className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1"
                title="Clear all imported ward boundary records"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Dataset
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={!validationResult?.valid || isSubmitting}
                onClick={handleImport}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5 mr-1.5" />
                    Save &amp; Render Boundaries
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
