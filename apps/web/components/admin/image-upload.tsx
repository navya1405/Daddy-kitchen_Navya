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
  /**
   * When set (e.g. 16 / 9), the selected image's natural dimensions are
   * checked against this ratio and rejected if they fall outside the allowed
   * tolerance. The preview is also locked to this ratio so the admin sees
   * exactly how the image will be cropped on the storefront.
   */
  aspectRatio?: number;
  /** Human-readable label for the ratio, e.g. "16:9". Shown in error messages. */
  aspectRatioLabel?: string;
  onFileChange: (file: File | null) => void;
  onRemoveImage: () => void;
};

// Allowed deviation from the target aspect ratio (±5%). Small enough that
// object-cover crops the difference invisibly, lenient enough to avoid
// frustrating rejections of near-16:9 images.
const ASPECT_RATIO_TOLERANCE = 0.05;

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
  aspectRatio,
  aspectRatioLabel,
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

  async function handleFileList(files: FileList | null) {
    const file = files?.[0] ?? null;

    if (!file) {
      return;
    }

    const nextError = validateFile(target, file);

    if (nextError) {
      setValidationError(nextError);
      return;
    }

    if (aspectRatio) {
      const ratioError = await validateAspectRatio(
        file,
        aspectRatio,
        aspectRatioLabel,
      );

      if (ratioError) {
        setValidationError(ratioError);
        return;
      }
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
            void handleFileList(event.dataTransfer.files);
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
            void handleFileList(event.target.files);
            event.currentTarget.value = "";
          }}
        />

        <div
          className={cn(
            "flex min-w-0 flex-col gap-4",
            !aspectRatio && "sm:flex-row sm:items-center",
          )}
        >
          <div
            className={cn(
              "flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-surface-warm",
              aspectRatio
                ? "w-full sm:max-w-md"
                : "h-28 w-full sm:w-32 md:w-36",
            )}
            style={aspectRatio ? { aspectRatio: String(aspectRatio) } : undefined}
          >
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

async function validateAspectRatio(
  file: File,
  aspectRatio: number,
  aspectRatioLabel?: string,
) {
  const ratioName = aspectRatioLabel ?? `${aspectRatio}`;
  const objectUrl = URL.createObjectURL(file);

  try {
    const { width, height } = await new Promise<{
      width: number;
      height: number;
    }>((resolve, reject) => {
      const image = new Image();
      image.onload = () =>
        resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => reject(new Error("Could not read image"));
      image.src = objectUrl;
    });

    if (!width || !height) {
      return "Could not read this image's dimensions. Please try a different file.";
    }

    const actualRatio = width / height;

    if (Math.abs(actualRatio - aspectRatio) > ASPECT_RATIO_TOLERANCE) {
      return `This image is ${width}×${height} (${formatRatio(actualRatio)}). Banners must use a ${ratioName} aspect ratio (e.g. 1280×720). Please upload an image with the correct proportions.`;
    }

    return null;
  } catch {
    return "Could not read this image. Please try a different file.";
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function formatRatio(ratio: number) {
  return `roughly ${Math.round(ratio * 100) / 100}:1`;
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
