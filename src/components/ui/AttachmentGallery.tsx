"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Film,
  Download,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  User,
  Calendar,
  AlertCircle,
} from "lucide-react";
import { AttachmentItem, UserSession } from "@/types";
import { formatBytes, formatDate } from "@/lib/utils";

interface AttachmentGalleryProps {
  attachments: AttachmentItem[];
  currentUser?: UserSession | null;
  onAttachmentDeleted?: (deletedId: string) => void;
  readOnly?: boolean;
  className?: string;
}

export function AttachmentGallery({
  attachments,
  currentUser,
  onAttachmentDeleted,
  readOnly = false,
  className = "",
}: AttachmentGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selectedAttachment =
    selectedIndex !== null && attachments[selectedIndex]
      ? attachments[selectedIndex]
      : null;

  const handleNext = useCallback(() => {
    if (selectedIndex === null) return;
    setSelectedIndex((prev) =>
      prev !== null && prev < attachments.length - 1 ? prev + 1 : 0
    );
  }, [attachments.length, selectedIndex]);

  const handlePrev = useCallback(() => {
    if (selectedIndex === null) return;
    setSelectedIndex((prev) =>
      prev !== null && prev > 0 ? prev - 1 : attachments.length - 1
    );
  }, [attachments.length, selectedIndex]);

  // Keyboard navigation inside lightbox
  useEffect(() => {
    if (selectedIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedIndex(null);
      } else if (e.key === "ArrowRight") {
        handleNext();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIndex, handleNext, handlePrev]);

  const canDeleteAttachment = (att: AttachmentItem): boolean => {
    if (readOnly || !currentUser) return false;
    if (currentUser.role === "ADMIN") return true;
    const uploaderId =
      typeof att.uploadedBy === "object" && att.uploadedBy
        ? att.uploadedBy._id
        : att.uploadedBy;
    return Boolean(uploaderId && uploaderId === currentUser.userId);
  };

  const handleDelete = async (attId: string) => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/attachments/${attId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to remove attachment");
      }

      setConfirmDeleteId(null);
      if (selectedIndex !== null) {
        setSelectedIndex(null);
      }
      if (onAttachmentDeleted) {
        onAttachmentDeleted(attId);
      }
    } catch (err: unknown) {
      console.error(err);
      setDeleteError(err instanceof Error ? err.message : "Error deleting attachment");
    } finally {
      setIsDeleting(false);
    }
  };

  const getCategoryBadgeClass = (category?: string) => {
    switch (category) {
      case "DAMAGE_REPORT":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "EQUIPMENT_CONDITION":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "MAINTENANCE_RECORD":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "INSPECTION_VIDEO":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "SITE_PHOTO":
      default:
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
    }
  };

  const formatCategoryLabel = (category?: string) => {
    if (!category) return "Photo";
    return category.replace(/_/g, " ");
  };

  if (!attachments || attachments.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Thumbnail Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
        {attachments.map((att, index) => {
          const isVideo =
            att.contentType?.startsWith("video/") ||
            att.category === "INSPECTION_VIDEO" ||
            att.originalFilename?.match(/\.(mp4|mov)$/i);

          return (
            <div
              key={att._id}
              onClick={() => setSelectedIndex(index)}
              className="group relative aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-100 hover:border-primary/60 cursor-pointer shadow-2xs hover:shadow-sm transition-all"
            >
              {/* Media Preview */}
              {isVideo ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-white group-hover:scale-105 transition-transform">
                  <Film className="w-6 h-6 text-blue-400 mb-1" />
                  <span className="text-[10px] font-bold tracking-wider">VIDEO</span>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={att.url}
                  alt={att.caption || att.originalFilename}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              )}

              {/* Category pill on top-left */}
              <div className="absolute top-1 left-1 max-w-[85%] truncate">
                <span
                  className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border shadow-2xs truncate block ${getCategoryBadgeClass(
                    att.category
                  )}`}
                >
                  {formatCategoryLabel(att.category)}
                </span>
              </div>

              {/* Bottom gradient overlay with filename and size */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent p-1.5 pt-4 opacity-90 group-hover:opacity-100 transition-opacity">
                <p className="text-[10px] text-white font-medium truncate" title={att.originalFilename}>
                  {att.originalFilename}
                </p>
                <p className="text-[9px] text-slate-300">
                  {formatBytes(att.fileSize)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Lightbox Modal */}
      {selectedAttachment && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-hidden">
          <div className="relative w-full max-w-4xl max-h-[90vh] bg-surface rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-700/30">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-slate-50/70">
              <div className="flex items-center gap-2 min-w-0 pr-3">
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded border shrink-0 ${getCategoryBadgeClass(
                    selectedAttachment.category
                  )}`}
                >
                  {formatCategoryLabel(selectedAttachment.category)}
                </span>
                <p className="text-xs font-bold text-slate-800 truncate" title={selectedAttachment.originalFilename}>
                  {selectedAttachment.originalFilename}
                </p>
                <span className="text-[11px] text-slate-400 shrink-0">
                  ({formatBytes(selectedAttachment.fileSize)})
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Download / Open external */}
                <a
                  href={selectedAttachment.url}
                  target="_blank"
                  rel="noreferrer"
                  download={selectedAttachment.originalFilename}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-primary hover:bg-blue-50 transition-colors"
                  title="Download or open in new tab"
                >
                  <Download className="w-4 h-4" />
                </a>

                {/* Delete button if authorized */}
                {canDeleteAttachment(selectedAttachment) && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selectedAttachment._id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Delete attachment"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}

                {/* Close modal */}
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 transition-colors"
                  title="Close preview (Esc)"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Media Viewer Area */}
            <div className="relative flex-1 min-h-[300px] max-h-[65vh] bg-slate-950 flex items-center justify-center p-2 select-none overflow-hidden">
              {/* Prev Button */}
              {attachments.length > 1 && (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-900/80 text-white hover:bg-slate-800 hover:scale-105 transition-all z-10"
                  title="Previous (Left arrow)"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              {/* Media Content */}
              {selectedAttachment.contentType?.startsWith("video/") ||
              selectedAttachment.category === "INSPECTION_VIDEO" ||
              selectedAttachment.originalFilename?.match(/\.(mp4|mov)$/i) ? (
                <video
                  key={selectedAttachment._id}
                  src={selectedAttachment.url}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[62vh] max-w-full rounded shadow-lg"
                >
                  Your browser does not support HTML5 video playback.
                </video>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedAttachment.url}
                  alt={selectedAttachment.caption || selectedAttachment.originalFilename}
                  className="max-h-[62vh] max-w-full object-contain rounded shadow-lg"
                />
              )}

              {/* Next Button */}
              {attachments.length > 1 && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-900/80 text-white hover:bg-slate-800 hover:scale-105 transition-all z-10"
                  title="Next (Right arrow)"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Modal Footer / Metadata */}
            <div className="px-4 py-3 border-t border-border bg-surface text-xs space-y-1.5">
              {selectedAttachment.caption && (
                <p className="text-slate-800 font-medium bg-slate-50 p-2 rounded-lg border border-slate-200">
                  {selectedAttachment.caption}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500 text-[11px]">
                <div className="flex items-center gap-3">
                  {selectedAttachment.uploadedBy && (
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      Uploaded by:{" "}
                      <strong className="text-slate-700">
                        {typeof selectedAttachment.uploadedBy === "object"
                          ? selectedAttachment.uploadedBy.name
                          : "Field Staff"}
                      </strong>
                    </span>
                  )}
                  {selectedAttachment.createdAt && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {formatDate(selectedAttachment.createdAt)}
                    </span>
                  )}
                </div>

                <div className="text-slate-400">
                  Item {(selectedIndex ?? 0) + 1} of {attachments.length}
                </div>
              </div>

              {deleteError && (
                <div className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-1.5 mt-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Submodal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-surface rounded-xl shadow-2xl p-5 border border-border space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Delete Field Evidence?
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  This will permanently remove the file from private cloud storage and delete its audit metadata record.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                disabled={isDeleting}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDeleteId)}
                disabled={isDeleting}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors shadow-2xs"
              >
                {isDeleting ? "Deleting..." : "Permanently Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
