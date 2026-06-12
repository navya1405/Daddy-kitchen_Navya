"use client";

import { useState } from "react";
import { Download, Loader2, UploadCloud } from "lucide-react";

import type { Market, MediaAssetDto, MediaTarget } from "@repo/shared";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAdminMediaDownload } from "@/hooks/admin/media/use-media-download";
import { useMediaUpload } from "@/hooks/admin/media/use-media-upload";

const PRIVATE_TARGETS: Array<{ value: MediaTarget; label: string }> = [
  { value: "export", label: "CSV export" },
  { value: "invoice", label: "Invoice PDF" },
  { value: "audit_export", label: "Audit export CSV" },
];

type PrivateMediaSampleProps = {
  market: Market;
};

export function PrivateMediaSample({ market }: PrivateMediaSampleProps) {
  const [target, setTarget] = useState<MediaTarget>("export");
  const [file, setFile] = useState<File | null>(null);
  const [asset, setAsset] = useState<MediaAssetDto | null>(null);
  const [downloadKey, setDownloadKey] = useState("");
  const upload = useMediaUpload(target, market);
  const download = useAdminMediaDownload(market);

  async function handleUpload() {
    if (!file) return;

    const uploaded = await upload.upload(file);
    setAsset(uploaded);
    setDownloadKey(uploaded.objectKey);
  }

  async function handleDownload() {
    const trimmedKey = downloadKey.trim();
    if (!trimmedKey) return;

    const result = await download.mutateAsync(trimmedKey);
    window.open(result.downloadUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
          Admin Console
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Private Media Sample
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Temporary reference screen for private media upload and signed
          download flows. Use this as a working example when exports, invoices,
          or audit downloads get their final UI.
        </p>
      </header>

      {(upload.error || download.error) && (
        <Alert variant="destructive">
          <AlertTitle>Media request failed</AlertTitle>
          <AlertDescription>
            {upload.error ??
              (download.error instanceof Error
                ? download.error.message
                : "Private media download failed.")}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 rounded-lg border border-border bg-card p-4 md:grid-cols-[220px_1fr_auto] md:items-end">
        <Label className="space-y-2">
          <span>Private target</span>
          <Select
            value={target}
            onValueChange={(value) => setTarget(value as MediaTarget)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIVATE_TARGETS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Label>

        <Label className="space-y-2">
          <span>File</span>
          <Input
            type="file"
            disabled={upload.isUploading}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </Label>

        <Button onClick={handleUpload} disabled={!file || upload.isUploading}>
          {upload.isUploading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <UploadCloud className="size-4" />
          )}
          Upload
        </Button>
      </div>

      {asset && (
        <div className="rounded-lg border border-border bg-surface-warm p-4 text-sm">
          <p className="font-medium text-foreground">Uploaded private asset</p>
          <p className="mt-2 break-all text-muted-foreground">
            {asset.objectKey}
          </p>
        </div>
      )}

      <div className="grid gap-4 rounded-lg border border-border bg-card p-4 md:grid-cols-[1fr_auto] md:items-end">
        <Label className="space-y-2">
          <span>Private object key</span>
          <Input
            value={downloadKey}
            placeholder="uk/private/export/2026-05-12/file.csv"
            onChange={(event) => setDownloadKey(event.target.value)}
          />
        </Label>
        <Button
          variant="outline"
          onClick={handleDownload}
          disabled={!downloadKey.trim() || download.isPending}
        >
          {download.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Download className="size-4" />
          )}
          Get Signed URL
        </Button>
      </div>
    </section>
  );
}
