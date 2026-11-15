"use client";

import React, { useState, useRef, useCallback } from "react";
import {
  UploadCloud,
  Film,
  X,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { formatBytes } from "@/lib/utils";

export interface QueuedUploadFile {
  id: string;
  file: File;
  previewUrl: string;
  isVideo: boolean;
  progress: number; // 0 to 100
  status: "idle" | "uploading" | "success" | "error";
  error?: string;
  s3Key?: string;
}

interface FileUploadDropzoneProps {
  onFilesChange?: (files: QueuedUploadFile[]) => void;
  queuedFiles: QueuedUploadFile[];
  setQueuedFiles: React.Dispatch<React.SetStateAction<QueuedUploadFile[]>>;
  maxFiles?: number;
  disabled?: boolean;
}

const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB
const ALLOWED_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/quicktime",
];

export function FileUploadDropzone({
  queuedFiles,
  setQueuedFiles,
  maxFiles = 6,
  disabled = false,
}: FileUploadDropzoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const validateAndAddFiles = useCallback(
    (newFiles: FileList | File[]) => {
      setValidationError(null);

      const filesArray = Array.from(newFiles);
      if (queuedFiles.length + filesArray.length > maxFiles) {
        setValidationError(`Maximum ${maxFiles} attachments permitted per observation.`);
        return;
      }

      const validNewEntries: QueuedUploadFile[] = [];

      for (const file of filesArray) {
        const isVideo = file.type === "video/mp4" || file.type === "video/quicktime";
        const isImage =
          file.type === "image/jpeg" ||
          file.type === "image/png" ||
          file.type === "image/webp";

        if (!isImage && !isVideo) {
          setValidationError(
            `File "${file.name}" has an unsupported format. Allowed: JPEG, PNG, WebP, MP4, MOV.`
          );
          continue;
        }

        if (isImage && file.size > MAX_IMAGE_BYTES) {
          setValidationError(
            `Image "${file.name}" exceeds the 15 MB limit (${formatBytes(file.size)}).`
          );
          continue;
        }

        if (isVideo && file.size > MAX_VIDEO_BYTES) {
          setValidationError(
            `Video "${file.name}" exceeds the 100 MB limit (${formatBytes(file.size)}).`
          );
          continue;
        }

        const previewUrl = URL.createObjectURL(file);
        validNewEntries.push({
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          file,
          previewUrl,
          isVideo,
          progress: 0,
          status: "idle",
        });
      }

      if (validNewEntries.length > 0) {
        setQueuedFiles((prev) => [...prev, ...validNewEntries]);
      }
    },
    [queuedFiles.length, maxFiles, setQueuedFiles]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndAddFiles(e.dataTransfer.files);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndAddFiles(e.target.files);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const removeFile = (id: string) => {
    setQueuedFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((f) => f.id !== id);
    });
  };

  return (
    <div className="space-y-3">
      {/* Drop area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !disabled && fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
          isDragOver
            ? "border-primary bg-blue-50/60 ring-2 ring-primary/20"
            : "border-slate-200 hover:border-blue-400 bg-slate-50/40 hover:bg-slate-50"
        } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ALLOWED_MIME.join(",")}
          onChange={handleFileInputChange}
          disabled={disabled}
          className="hidden"
        />

        <div className="flex flex-col items-center justify-center gap-1.5">
          <div className="w-10 h-10 rounded-full bg-blue-50 text-primary flex items-center justify-center">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-800">
              <span className="text-primary hover:underline">Click to upload</span> or drag and drop field evidence
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Photos (JPEG, PNG, WebP up to 15 MB) &bull; Videos (MP4, MOV up to 100 MB)
            </p>
          </div>
        </div>
      </div>

      {/* Validation Message */}
      {validationError && (
        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{validationError}</span>
        </div>
      )}

      {/* File Queue List */}
      {queuedFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Ready for Upload ({queuedFiles.length}/{maxFiles})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {queuedFiles.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-200 bg-surface text-xs relative group"
              >
                {/* Thumbnail / Icon */}
                <div className="w-12 h-12 rounded-md bg-slate-100 flex items-center justify-center shrink-0 overflow-hidden relative border border-slate-200">
                  {item.isVideo ? (
                    <div className="flex flex-col items-center justify-center text-primary">
                      <Film className="w-5 h-5" />
                      <span className="text-[9px] font-bold mt-0.5">VIDEO</span>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                {/* File details */}
                <div className="flex-1 min-w-0 pr-6">
                  <p className="font-semibold text-slate-800 truncate" title={item.file.name}>
                    {item.file.name}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {formatBytes(item.file.size)} &bull; {item.isVideo ? "Video" : "Photo"}
                  </p>

                  {/* Progress bar if uploading */}
                  {item.status === "uploading" && (
                    <div className="mt-1">
                      <ProgressBar value={item.progress} />
                      <span className="text-[9px] text-primary font-semibold">
                        {item.progress}% uploading...
                      </span>
                    </div>
                  )}

                  {/* Success state */}
                  {item.status === "success" && (
                    <span className="text-[10px] text-emerald-600 font-medium flex items-center gap-1 mt-0.5">
                      <CheckCircle2 className="w-3 h-3" /> Uploaded to S3
                    </span>
                  )}

                  {/* Error state */}
                  {item.status === "error" && (
                    <span className="text-[10px] text-rose-600 font-medium block mt-0.5 truncate" title={item.error}>
                      {item.error || "Upload failed"}
                    </span>
                  )}
                </div>

                {/* Remove button */}
                <button
                  type="button"
                  onClick={() => removeFile(item.id)}
                  className="absolute top-2 right-2 text-slate-400 hover:text-rose-600 p-0.5 rounded transition-colors"
                  title="Remove file"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
