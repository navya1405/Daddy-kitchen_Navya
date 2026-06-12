"use client";

import { useEffect, useId, useState } from "react";
import { ImagePlus, Loader2, Trash2, UploadCloud } from "lucide-react";

import {
  mediaTargetMaxSize,
  mediaTargetMimeTypes,
  type MediaTarget,
} from "@repo/shared";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type ImageUploadProps = {
  target: MediaTarget;
  label?: string;
  description?: string;
  previewAlt?: string;
  selectedFile: File | null;
  initialUrl?: string | null;
  disabled?: boolean;
  isUploading?: boolean;
  progress?: number;
  uploadError?: string | null;
  onFileChange: (file: File | null) => void;
  onRemoveImage: () => void;
};

export function ImageUpload({
  target,
  label = "Image",
  description,
  previewAlt = "Selected image preview",
  selectedFile,
  initialUrl,
  disabled = false,
  isUploading = false,
  progress = 0,
  uploadError,
  onFileChange,
  onRemoveImage,
}: ImageUploadProps) {
  const inputId = useId();
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    initialUrl ?? null,
  );
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(initialUrl ?? null);
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [initialUrl, selectedFile]);

  function handleFileList(files: FileList | null) {
    const file = files?.[0] ?? null;

    if (!file) {
      return;
    }

    const nextError = validateFile(target, file);

    if (nextError) {
      setValidationError(nextError);
      return;
    }

    setValidationError(null);
    onFileChange(file);
  }

  const helperText = [
    formatMimeTypes(mediaTargetMimeTypes[target]),
    `Up to ${formatBytes(mediaTargetMaxSize[target])}`,
  ].join(". ");
  const helperDescription =
    description ?? `Upload a square or landscape image. ${helperText}.`;

  return (
    <div className="min-w-0 space-y-3">
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-sm text-muted-foreground">{helperDescription}</p>
      </div>

      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) {
            setIsDragging(true);
          }
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          if (!disabled) {
            handleFileList(event.dataTransfer.files);
          }
        }}
        className={cn(
          "block min-w-0 cursor-pointer rounded-lg border border-dashed border-border bg-card p-4 transition-colors",
          isDragging && !disabled && "border-primary bg-primary/5",
          disabled && "cursor-not-allowed opacity-70",
        )}
      >
        <input
          id={inputId}
          type="file"
          accept={mediaTargetMimeTypes[target].join(",")}
          className="sr-only"
          disabled={disabled}
          onChange={(event) => {
            handleFileList(event.target.files);
            event.currentTarget.value = "";
          }}
        />

        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-surface-warm sm:w-32 md:w-36">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={previewAlt}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 px-4 text-center text-sm text-muted-foreground">
                <ImagePlus className="size-5" />
                <span>No image selected</span>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <div className="space-y-1">
              <p className="break-all text-sm font-medium text-foreground sm:line-clamp-2">
                {selectedFile?.name ??
                  (previewUrl ? "Current image" : "Choose an image")}
              </p>
              <p className="text-sm text-muted-foreground">
                Drag and drop here, or click to browse from your device.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={disabled}
                className="pointer-events-none"
              >
                <UploadCloud className="size-4" />
                {previewUrl ? "Replace image" : "Choose image"}
              </Button>
              {(previewUrl || selectedFile) && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={disabled}
                  onClick={(event) => {
                    event.preventDefault();
                    setValidationError(null);
                    onRemoveImage();
                  }}
                >
                  <Trash2 className="size-4" /> Remove
                </Button>
              )}
            </div>
          </div>
        </div>
      </label>

      {isUploading && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Uploading image…
          </div>
          <Progress value={progress} />
        </div>
      )}

      {(validationError || uploadError) && (
        <Alert variant="destructive">
          <AlertDescription>{validationError ?? uploadError}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

function validateFile(target: MediaTarget, file: File) {
  if (!mediaTargetMimeTypes[target].includes(file.type)) {
    return `Unsupported file type. Allowed: ${formatMimeTypes(mediaTargetMimeTypes[target])}.`;
  }

  if (file.size > mediaTargetMaxSize[target]) {
    return `File is too large. Maximum size is ${formatBytes(mediaTargetMaxSize[target])}.`;
  }

  return null;
}

function formatMimeTypes(mimeTypes: string[]) {
  return mimeTypes
    .map((mimeType) => mimeType.replace("image/", "").replace("+xml", ""))
    .map((value) => value.toUpperCase())
    .join(", ");
}

function formatBytes(value: number) {
  return `${Math.round((value / (1024 * 1024)) * 10) / 10} MB`;
}
