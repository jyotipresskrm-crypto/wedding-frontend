"use client";

import {
  CheckCircle2,
  Copy,
  FileSpreadsheet,
  FolderInput,
  FolderOutput,
  FolderSync,
  Loader2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { getErrorMessage } from "@/lib/api-client";
import { photoService } from "@/services/photo.service";
import type { SelectedPhotoExportDTO } from "@/types/photo.types";

interface FsFileHandle {
  kind: "file";
  name: string;
  getFile: () => Promise<File>;
}

interface FsWritableFileStream extends WritableStream {
  close: () => Promise<void>;
}

interface FsWritableFileHandle extends FsFileHandle {
  createWritable: () => Promise<FsWritableFileStream>;
}

interface FsDirectoryHandle {
  kind: "directory";
  name: string;
  values: () => AsyncIterableIterator<FsFileHandle | FsDirectoryHandle>;
  getFileHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<FsWritableFileHandle>;
}

type WindowWithDirectoryPicker = Window & {
  showDirectoryPicker?: (options?: {
    mode?: "read" | "readwrite";
  }) => Promise<FsDirectoryHandle>;
};

interface AlbumExportControlsProps {
  albumId: string;
  albumTitle: string;
}

function stripExtension(filename: string): string {
  const lastDot = filename.lastIndexOf(".");
  return lastDot > 0 ? filename.slice(0, lastDot) : filename;
}

function resolveBaseName(item: SelectedPhotoExportDTO): string {
  const raw = item.baseName?.trim() || stripExtension(item.originalFileName);
  return raw.replace(/[\r\n]+/g, " ").trim();
}

function escapeCsvCell(value: string | null | undefined): string {
  const str = value ?? "";
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function sanitizeFileSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "album";
}

async function collectMatchingFiles(
  dirHandle: FsDirectoryHandle,
  targetBaseNames: Set<string>,
  results: Array<{ fileHandle: FsFileHandle; fileName: string }>
): Promise<void> {
  for await (const entry of dirHandle.values()) {
    if (entry.kind === "directory") {
      await collectMatchingFiles(entry, targetBaseNames, results);
    } else if (entry.kind === "file") {
      const normalizedBase = stripExtension(entry.name).trim().toLowerCase();
      if (targetBaseNames.has(normalizedBase)) {
        results.push({ fileHandle: entry, fileName: entry.name });
      }
    }
  }
}

export function AlbumExportControls({
  albumId,
  albumTitle,
}: AlbumExportControlsProps) {
  const [loadingAction, setLoadingAction] = useState<
    "lightroom" | "autocopy" | "csv" | null
  >(null);

  // Auto-Copy on PC modal state
  const [autoCopyOpen, setAutoCopyOpen] = useState(false);
  const [exportItems, setExportItems] = useState<SelectedPhotoExportDTO[]>([]);
  const [sourceDir, setSourceDir] = useState<FsDirectoryHandle | null>(null);
  const [destDir, setDestDir] = useState<FsDirectoryHandle | null>(null);
  const [copyPhase, setCopyPhase] = useState<
    "idle" | "scanning" | "copying" | "done"
  >("idle");
  const [copyCurrent, setCopyCurrent] = useState(0);
  const [copyTotal, setCopyTotal] = useState(0);
  const [copySummary, setCopySummary] = useState<string | null>(null);

  const fetchExportData = async (): Promise<SelectedPhotoExportDTO[] | null> => {
    const items = await photoService.getSelectedPhotosExport(albumId);
    if (items.length === 0) {
      toast.info("No selected photos to export yet.");
      return null;
    }
    return items;
  };

  const handleCopyForLightroom = async () => {
    setLoadingAction("lightroom");
    try {
      const items = await fetchExportData();
      if (!items) return;

      const joined = items
        .map(resolveBaseName)
        .filter((name) => name.length > 0)
        .join(", ");

      if (!joined) {
        toast.info("No filenames available to copy.");
        return;
      }

      await navigator.clipboard.writeText(joined);
      toast.success(
        "Copied! Paste in Lightroom Classic Library Filter (Text -> Filename -> Contains)"
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Failed to copy selected filenames for Lightroom")
      );
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDownloadCsv = async () => {
    setLoadingAction("csv");
    try {
      const items = await fetchExportData();
      if (!items) return;

      const header = ["Original Filename", "Folder Path", "Client Comment"]
        .map(escapeCsvCell)
        .join(",");

      const rows = items.map((item) => {
        const folderPath = item.folderPath ?? item.relativePath ?? "";
        return [
          escapeCsvCell(item.originalFileName),
          escapeCsvCell(folderPath),
          escapeCsvCell(item.clientComment),
        ].join(",");
      });

      const csvContent = `\uFEFF${[header, ...rows].join("\r\n")}`;
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${sanitizeFileSlug(albumTitle)}-selected-photos.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      toast.success(`Downloaded CSV for ${items.length} selected photos`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to export CSV"));
    } finally {
      setLoadingAction(null);
    }
  };

  const handleOpenAutoCopy = async () => {
    if (
      typeof window === "undefined" ||
      !("showDirectoryPicker" in window)
    ) {
      toast.error(
        "Auto-Copy on PC requires Chrome or Edge desktop. Please switch to Chrome or Edge."
      );
      return;
    }

    setLoadingAction("autocopy");
    try {
      const items = await fetchExportData();
      if (!items) return;

      setExportItems(items);
      setSourceDir(null);
      setDestDir(null);
      setCopyPhase("idle");
      setCopyCurrent(0);
      setCopyTotal(0);
      setCopySummary(null);
      setAutoCopyOpen(true);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to load selected photos"));
    } finally {
      setLoadingAction(null);
    }
  };

  const handlePickSource = async () => {
    const picker = (window as WindowWithDirectoryPicker).showDirectoryPicker;
    if (!picker) return;
    try {
      const handle = await picker({ mode: "read" });
      setSourceDir(handle);
      setCopyPhase("idle");
      setCopySummary(null);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error(getErrorMessage(error, "Could not open source folder"));
    }
  };

  const handlePickDestination = async () => {
    const picker = (window as WindowWithDirectoryPicker).showDirectoryPicker;
    if (!picker) return;
    try {
      const handle = await picker({ mode: "readwrite" });
      setDestDir(handle);
      setCopyPhase("idle");
      setCopySummary(null);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error(getErrorMessage(error, "Could not open destination folder"));
    }
  };

  const handleStartAutoCopy = async () => {
    if (!sourceDir || !destDir || exportItems.length === 0) return;

    const targetBaseNames = new Set(
      exportItems
        .map((item) => resolveBaseName(item).toLowerCase())
        .filter((name) => name.length > 0)
    );

    setCopyPhase("scanning");
    setCopyCurrent(0);
    setCopyTotal(0);
    setCopySummary(null);

    try {
      const matched: Array<{ fileHandle: FsFileHandle; fileName: string }> = [];
      await collectMatchingFiles(sourceDir, targetBaseNames, matched);

      if (matched.length === 0) {
        setCopyPhase("done");
        setCopySummary("Copied 0 files (no matching files found in source folder).");
        toast.warning("No matching files found in the selected source folder.");
        return;
      }

      setCopyPhase("copying");
      setCopyTotal(matched.length);

      let copiedCount = 0;
      for (let i = 0; i < matched.length; i += 1) {
        const entry = matched[i];
        if (!entry) continue;

        setCopyCurrent(i + 1);
        const file = await entry.fileHandle.getFile();
        const destFileHandle = await destDir.getFileHandle(entry.fileName, {
          create: true,
        });
        const writable = await destFileHandle.createWritable();
        await file.stream().pipeTo(writable);
        copiedCount += 1;
      }

      const summary = `Copied ${copiedCount} files`;
      setCopyPhase("done");
      setCopySummary(summary);
      toast.success(summary);
    } catch (error) {
      setCopyPhase("idle");
      toast.error(getErrorMessage(error, "Auto-copy failed while copying files"));
    }
  };

  const progressPercent =
    copyTotal > 0 ? Math.round((copyCurrent / copyTotal) * 100) : 0;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loadingAction !== null}
          onClick={() => void handleCopyForLightroom()}
        >
          {loadingAction === "lightroom" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          Copy for Lightroom
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loadingAction !== null}
          onClick={() => void handleOpenAutoCopy()}
        >
          {loadingAction === "autocopy" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <FolderSync className="h-3.5 w-3.5" />
          )}
          Auto-Copy on PC
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loadingAction !== null}
          onClick={() => void handleDownloadCsv()}
        >
          {loadingAction === "csv" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <FileSpreadsheet className="h-3.5 w-3.5" />
          )}
          Download CSV
        </Button>
      </div>

      <Dialog
        open={autoCopyOpen}
        onOpenChange={(open) => {
          if (copyPhase === "scanning" || copyPhase === "copying") return;
          setAutoCopyOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-medium">
              Auto-Copy on PC
            </DialogTitle>
            <DialogDescription>
              Pick your source folder (including RAW/JPEG sub-folders) and a
              destination folder. Files matching the {exportItems.length} selected
              photos will be copied directly on your computer.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-secondary/35 p-3.5">
                <p className="text-xs font-medium text-foreground">
                  1. Source folder
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {sourceDir ? sourceDir.name : "Not selected"}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-3 w-full"
                  disabled={copyPhase === "scanning" || copyPhase === "copying"}
                  onClick={() => void handlePickSource()}
                >
                  <FolderInput className="h-3.5 w-3.5" />
                  {sourceDir ? "Change source" : "Choose source"}
                </Button>
              </div>

              <div className="rounded-xl border border-border bg-secondary/35 p-3.5">
                <p className="text-xs font-medium text-foreground">
                  2. Destination folder
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {destDir ? destDir.name : "Not selected"}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-3 w-full"
                  disabled={copyPhase === "scanning" || copyPhase === "copying"}
                  onClick={() => void handlePickDestination()}
                >
                  <FolderOutput className="h-3.5 w-3.5" />
                  {destDir ? "Change destination" : "Choose destination"}
                </Button>
              </div>
            </div>

            {copyPhase === "scanning" ? (
              <div className="flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Scanning source folder and sub-folders...
              </div>
            ) : null}

            {copyPhase === "copying" ? (
              <div className="space-y-2 rounded-xl border border-border px-4 py-3">
                <div className="flex items-center justify-between text-xs font-medium text-foreground">
                  <span>
                    Copying {copyCurrent} of {copyTotal}...
                  </span>
                  <span>{progressPercent}%</span>
                </div>
                <Progress value={progressPercent} className="h-2" />
              </div>
            ) : null}

            {copyPhase === "done" && copySummary ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{copySummary}</span>
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={copyPhase === "scanning" || copyPhase === "copying"}
              onClick={() => setAutoCopyOpen(false)}
            >
              Close
            </Button>
            <Button
              type="button"
              disabled={
                !sourceDir ||
                !destDir ||
                copyPhase === "scanning" ||
                copyPhase === "copying"
              }
              onClick={() => void handleStartAutoCopy()}
            >
              {copyPhase === "scanning" || copyPhase === "copying" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Copying...
                </>
              ) : (
                <>
                  <FolderSync className="h-4 w-4" />
                  Start Auto-Copy
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
