"use client";

import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Heart,
  Images,
  Loader2,
  Lock,
  Send,
  X,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/EmptyState";
import { PhotoGridSkeleton } from "@/components/common/PageSkeleton";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { LightboxModal } from "@/components/photos/LightboxModal";
import { PhotoMasonryGrid } from "@/components/photos/PhotoMasonryGrid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  usePublicSharedAlbum,
  useSubmitPublicSelection,
} from "@/hooks/useAlbums";
import {
  usePublicAlbumPhotos,
  useUpdatePublicPhotoSelection,
} from "@/hooks/usePhotos";
import { cn, formatDate, triggerFileDownload } from "@/lib/utils";
import { ApiError } from "@/types/api.types";
import type { ClientPhotoResponseDTO, SelectionState } from "@/types/photo.types";

const PAGE_SIZE = 50;

const GUEST_FILTERS: Array<{ label: string; value: SelectionState | "ALL" }> = [
  { label: "All Photos", value: "ALL" },
  { label: "Selected", value: "SELECT" },
  { label: "Approved", value: "APPROVED" },
];

export default function PublicShareGalleryPage() {
  const params = useParams<{ token: string }>();
  const token = typeof params.token === "string" ? params.token : "";

  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState<SelectionState | "ALL">(
    "ALL"
  );
  const [selectedForDownload, setSelectedForDownload] = useState<Set<string>>(
    new Set()
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [downloadingBatch, setDownloadingBatch] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [selectionAlert, setSelectionAlert] = useState<string | null>(null);

  const {
    data: sharedAlbum,
    isLoading: albumLoading,
    isError: albumError,
    error: albumErrorObj,
  } = usePublicSharedAlbum(token);

  const activeFilter = statusFilter === "ALL" ? undefined : statusFilter;

  const {
    data: photosPage,
    isLoading: photosLoading,
    isFetching: photosFetching,
  } = usePublicAlbumPhotos(
    token,
    page,
    PAGE_SIZE,
    activeFilter,
    Boolean(sharedAlbum)
  );

  const selectionMutation = useUpdatePublicPhotoSelection(token);
  const submitSelectionMutation = useSubmitPublicSelection(token);

  const photos = photosPage?.content ?? [];
  const totalElements = photosPage?.totalElements ?? 0;
  const totalPages = photosPage?.totalPages ?? 0;
  const allowDownload = Boolean(sharedAlbum?.allowDownload);
  const allowSelection = Boolean(sharedAlbum?.allowSelection);
  const isSelectionSubmitted = Boolean(sharedAlbum?.selectionSubmitted);
  const isSelectionLocked = isSelectionSubmitted || !allowSelection;

  const selectedCount = sharedAlbum?.selectedCount ?? 0;
  const totalPhotosCount = sharedAlbum?.totalPhotos ?? totalElements;
  const maxSelectionLimit = sharedAlbum?.maxSelectionLimit ?? null;
  const limitReached =
    maxSelectionLimit !== null && selectedCount >= maxSelectionLimit;

  const handleToggleDownloadSelect = (photoId: string) => {
    setSelectedForDownload((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) {
        next.delete(photoId);
      } else {
        next.add(photoId);
      }
      return next;
    });
  };

  const handleSelectionUpdate = async (
    photoId: string,
    status: SelectionState,
    comment?: string | null
  ) => {
    if (isSelectionLocked) return;
    setSelectionAlert(null);
    try {
      await selectionMutation.mutateAsync({
        photoId,
        status,
        comment,
      });
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.errorCode === "SELECTION_LIMIT_REACHED" ||
          error.errorCode === "SELECTION_LOCKED")
      ) {
        setSelectionAlert(error.message);
      }
      throw error;
    }
  };

  const handleQuickToggle = (
    photo: ClientPhotoResponseDTO,
    next: SelectionState
  ) => {
    void handleSelectionUpdate(photo.id, next, photo.clientComment ?? null).catch(
      () => {
        // Error feedback & rollback handled by mutation and selectionAlert
      }
    );
  };

  const handleConfirmSubmitSelection = async () => {
    await submitSelectionMutation.mutateAsync();
    setSubmitModalOpen(false);
    setSelectionAlert(null);
  };

  const handleBulkDownloadSelected = async () => {
    const targets =
      selectedForDownload.size > 0
        ? photos.filter((p) => selectedForDownload.has(p.id) && p.thumbnailUrl)
        : photos.filter((p) => Boolean(p.thumbnailUrl));

    if (targets.length === 0) return;

    setDownloadingBatch(true);
    toast.info(
      `Downloading ${targets.length} ${targets.length === 1 ? "photo" : "photos"}...`
    );
    try {
      for (const photo of targets) {
        if (photo.thumbnailUrl) {
          await triggerFileDownload(photo.thumbnailUrl, photo.originalFileName);
          await new Promise((resolve) => window.setTimeout(resolve, 250));
        }
      }
    } finally {
      setDownloadingBatch(false);
    }
  };

  if (albumLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-7xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
          <div className="space-y-3 text-center">
            <div className="mx-auto h-8 w-64 animate-shimmer rounded-lg bg-muted" />
            <div className="mx-auto h-4 w-44 animate-shimmer rounded-lg bg-muted" />
          </div>
          <PhotoGridSkeleton count={12} />
        </div>
      </div>
    );
  }

  if (albumError || !sharedAlbum) {
    const errorCode =
      albumErrorObj instanceof ApiError ? albumErrorObj.errorCode : null;

    const title =
      errorCode === "SHARE_LINK_EXPIRED"
        ? "This gallery link has expired"
        : errorCode === "SHARING_DISABLED"
          ? "Gallery sharing is paused"
          : "Gallery not found";

    const description =
      errorCode === "SHARE_LINK_EXPIRED"
        ? "Please contact your photographer to request a refreshed share link."
        : errorCode === "SHARING_DISABLED"
          ? "The photographer has temporarily disabled public access to this wedding album."
          : "This share link is invalid or the album is no longer available.";

    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="border-b border-border/70">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Camera className="h-4 w-4" />
              </span>
              <span className="font-serif text-lg font-semibold">Lumière</span>
            </div>
            <ThemeToggle />
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-4 py-16">
          <EmptyState
            icon={Lock}
            title={title}
            description={description}
            className="w-full"
          />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Camera className="h-4 w-4" />
            </span>
            <span className="truncate font-serif text-lg font-semibold tracking-tight text-foreground">
              {sharedAlbum.title}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {allowDownload && photos.length > 0 ? (
              <Button
                size="sm"
                variant="outline"
                disabled={downloadingBatch}
                onClick={() => void handleBulkDownloadSelected()}
              >
                {downloadingBatch ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                {selectedForDownload.size > 0
                  ? `Download (${selectedForDownload.size})`
                  : "Download page"}
              </Button>
            ) : null}
            <ThemeToggle />
          </div>
        </div>

        {/* Sticky Live Selection Status Bar */}
        <div className="border-t border-border/60 bg-secondary/45">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                Selected: {selectedCount} /{" "}
                {maxSelectionLimit !== null
                  ? maxSelectionLimit
                  : totalPhotosCount}
              </span>
              {maxSelectionLimit !== null ? (
                <Badge variant={limitReached ? "warning" : "secondary"}>
                  {limitReached
                    ? "Selection limit reached"
                    : `Limit: ${maxSelectionLimit}`}
                </Badge>
              ) : (
                <span className="text-xs text-muted-foreground">
                  (Unlimited)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isSelectionSubmitted ? (
                <Badge variant="success" className="px-3 py-1 text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Selection Submitted
                </Badge>
              ) : allowSelection ? (
                <Button
                  size="sm"
                  onClick={() => setSubmitModalOpen(true)}
                  disabled={submitSelectionMutation.isPending}
                >
                  <Send className="h-3.5 w-3.5" />
                  Final Submit Selection
                </Button>
              ) : (
                <Badge variant="secondary" className="px-3 py-1 text-xs">
                  <Lock className="h-3.5 w-3.5" />
                  Selection Locked
                </Badge>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {isSelectionLocked ? (
          <div
            role="status"
            className={cn(
              "flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm",
              isSelectionSubmitted
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200"
                : "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200"
            )}
          >
            {isSelectionSubmitted ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            )}
            <div>
              <p className="font-medium">
                {isSelectionSubmitted
                  ? "Selection Submitted"
                  : "Selection Submitted / Locked"}
              </p>
              <p className="mt-0.5 text-xs opacity-85">
                {isSelectionSubmitted
                  ? "Your final selection has been locked and sent to the photographer. Heart buttons and comment editing are disabled unless reopened."
                  : "Client photo selection and comment editing are currently disabled for this gallery."}
              </p>
            </div>
          </div>
        ) : null}

        {selectionAlert ? (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{selectionAlert}</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectionAlert(null)}
              aria-label="Dismiss alert"
              className="rounded p-0.5 hover:bg-destructive/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Editorial Hero Header */}
        <section className="space-y-3 text-center">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
            Wedding Collection
          </p>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            {sharedAlbum.title}
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Images className="h-3.5 w-3.5" />
              {totalPhotosCount} {totalPhotosCount === 1 ? "photo" : "photos"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {sharedAlbum.viewCount ?? 0} views
            </span>
            {sharedAlbum.expiresAt ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                Available until {formatDate(sharedAlbum.expiresAt)}
              </span>
            ) : null}
          </div>
          {!isSelectionLocked ? (
            <div className="pt-1">
              <Badge variant="secondary" className="font-normal">
                <Heart className="h-3 w-3 text-rose-500" />
                Tap the heart on any photo or open it to leave retouching notes
              </Badge>
            </div>
          ) : null}
        </section>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {GUEST_FILTERS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(0);
                  setSelectedForDownload(new Set());
                }}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Gallery */}
        {photosLoading ? (
          <PhotoGridSkeleton count={12} />
        ) : photos.length === 0 ? (
          <EmptyState
            icon={Images}
            title="No photos to display"
            description={
              statusFilter === "ALL"
                ? "The photographer hasn't published photos to this gallery yet."
                : "No photos match this selection filter yet."
            }
            action={
              statusFilter !== "ALL" ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setStatusFilter("ALL");
                    setPage(0);
                  }}
                >
                  View all photos
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className={cn(photosFetching && "opacity-75 transition-opacity")}>
            <PhotoMasonryGrid
              photos={photos}
              mode="guest"
              selectedIds={allowDownload ? selectedForDownload : undefined}
              onToggleSelect={
                allowDownload ? handleToggleDownloadSelect : undefined
              }
              onOpenLightbox={(idx) => setLightboxIndex(idx)}
              allowSelection={allowSelection || isSelectionSubmitted}
              selectionDisabled={isSelectionLocked}
              allowDownload={allowDownload}
              onQuickStatusChange={handleQuickToggle}
            />
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-border pt-6">
            <p className="text-xs text-muted-foreground">
              Page {page + 1} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page === 0 || photosFetching}
                onClick={() => {
                  setPage((p) => Math.max(0, p - 1));
                  setSelectedForDownload(new Set());
                }}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page + 1 >= totalPages || photosFetching}
                onClick={() => {
                  setPage((p) => p + 1);
                  setSelectedForDownload(new Set());
                }}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : null}
      </main>

      <LightboxModal
        photos={photos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
        mode="guest"
        allowSelection={allowSelection}
        selectionLocked={isSelectionLocked}
        allowDownload={allowDownload}
        isUpdatingStatus={selectionMutation.isPending}
        onUpdateStatus={handleSelectionUpdate}
      />

      <Dialog open={submitModalOpen} onOpenChange={setSubmitModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-medium">
              Final Submit Selection
            </DialogTitle>
            <DialogDescription>
              Once submitted, you cannot change your selection unless the
              photographer reopens it.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm">
            <p className="font-medium text-foreground">
              Selected photos: {selectedCount}
              {maxSelectionLimit !== null ? ` / ${maxSelectionLimit}` : ""}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Please make sure you have reviewed all your favorites and retouching
              comments before submitting.
            </p>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSubmitModalOpen(false)}
              disabled={submitSelectionMutation.isPending}
            >
              Keep editing
            </Button>
            <Button
              type="button"
              onClick={() => void handleConfirmSubmitSelection()}
              disabled={submitSelectionMutation.isPending}
            >
              {submitSelectionMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Confirm & Submit
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
