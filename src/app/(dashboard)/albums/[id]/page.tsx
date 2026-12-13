"use client";

import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Eye,
  Globe,
  Heart,
  Images,
  Loader2,
  Lock,
  Pencil,
  RotateCcw,
  Share2,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { AlbumExportControls } from "@/components/albums/AlbumExportControls";
import { CreateAlbumDialog } from "@/components/albums/CreateAlbumDialog";
import { ShareLinkDialog } from "@/components/albums/ShareLinkDialog";
import { EmptyState } from "@/components/common/EmptyState";
import {
  AlbumDetailHeaderSkeleton,
  PhotoGridSkeleton,
} from "@/components/common/PageSkeleton";
import { BatchUploadDropzone } from "@/components/photos/BatchUploadDropzone";
import { LightboxModal } from "@/components/photos/LightboxModal";
import { PhotoMasonryGrid } from "@/components/photos/PhotoMasonryGrid";
import { UploadQueuePanel } from "@/components/photos/UploadQueuePanel";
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
import { Separator } from "@/components/ui/separator";
import {
  useAlbum,
  useDeleteAlbum,
  useReopenSelection,
} from "@/hooks/useAlbums";
import { useBatchUpload } from "@/hooks/useBatchUpload";
import {
  useAlbumPhotos,
  useDeletePhoto,
  useDeletePhotosBatch,
  useUpdatePhotoStatus,
} from "@/hooks/usePhotos";
import { getErrorMessage } from "@/lib/api-client";
import { cn, formatDate } from "@/lib/utils";
import type {
  ClientPhotoResponseDTO,
  SelectionState,
} from "@/types/photo.types";

const PAGE_SIZE = 50;

const FILTER_TABS: Array<{ label: string; value: SelectionState | "ALL" }> = [
  { label: "All", value: "ALL" },
  { label: "Selected", value: "SELECT" },
  { label: "Approved", value: "APPROVED" },
  { label: "Pending", value: "PENDING" },
  { label: "Rejected", value: "REJECTED" },
];

export default function AlbumDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const albumId = typeof params.id === "string" ? params.id : "";

  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState<SelectionState | "ALL">(
    "ALL"
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteAlbumOpen, setDeleteAlbumOpen] = useState(false);

  const activeFilter = statusFilter === "ALL" ? undefined : statusFilter;

  const {
    data: album,
    isLoading: albumLoading,
    isError: albumError,
    error: albumErrorObj,
  } = useAlbum(albumId);

  const {
    data: photosPage,
    isLoading: photosLoading,
    isFetching: photosFetching,
  } = useAlbumPhotos(albumId, page, PAGE_SIZE, activeFilter);

  const updateStatusMutation = useUpdatePhotoStatus(albumId);
  const deletePhotoMutation = useDeletePhoto(albumId);
  const deleteBatchMutation = useDeletePhotosBatch(albumId);
  const deleteAlbumMutation = useDeleteAlbum();
  const reopenSelectionMutation = useReopenSelection(albumId);

  const {
    queue,
    isUploading,
    stats,
    enqueueFiles,
    retryItem,
    retryAllFailed,
    clearCompleted,
    clearQueue,
  } = useBatchUpload(albumId);

  const photos = photosPage?.content ?? [];
  const totalElements = photosPage?.totalElements ?? 0;
  const totalPages = photosPage?.totalPages ?? 0;
  const totalPhotosCount = album?.totalPhotos ?? totalElements;
  const selectedCount = album?.selectedCount ?? 0;

  const handleToggleSelect = (photoId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) {
        next.delete(photoId);
      } else {
        next.add(photoId);
      }
      return next;
    });
  };

  const handleSelectAllOnPage = () => {
    if (selectedIds.size === photos.length && photos.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(photos.map((p) => p.id)));
    }
  };

  const handleBatchDelete = async () => {
    if (selectedIds.size === 0) return;
    await deleteBatchMutation.mutateAsync(Array.from(selectedIds));
    setSelectedIds(new Set());
  };

  const handleDeleteSinglePhoto = async (photo: ClientPhotoResponseDTO) => {
    await deletePhotoMutation.mutateAsync(photo.id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(photo.id);
      return next;
    });
    if (lightboxIndex !== null) {
      if (photos.length <= 1) {
        setLightboxIndex(null);
      } else if (lightboxIndex >= photos.length - 1) {
        setLightboxIndex(photos.length - 2);
      }
    }
  };

  const handleDeleteAlbum = async () => {
    if (!album) return;
    await deleteAlbumMutation.mutateAsync(album.id);
    setDeleteAlbumOpen(false);
    router.replace("/albums");
  };

  if (albumLoading) {
    return (
      <div className="space-y-8">
        <AlbumDetailHeaderSkeleton />
        <PhotoGridSkeleton count={8} />
      </div>
    );
  }

  if (albumError || !album) {
    return (
      <EmptyState
        icon={Images}
        title="Album not found"
        description={getErrorMessage(
          albumErrorObj,
          "This album does not exist or you do not have access to it."
        )}
        action={
          <Button asChild>
            <Link href="/albums">
              <ArrowLeft className="h-4 w-4" />
              Back to albums
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-4">
        <Link
          href="/albums"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All albums
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
                {album.title}
              </h1>
              {album.shareEnabled ? (
                <Badge variant="success">
                  <Globe className="h-3 w-3" />
                  Shared
                </Badge>
              ) : (
                <Badge variant="secondary">
                  <Lock className="h-3 w-3" />
                  Private
                </Badge>
              )}
              {album.selectionSubmitted ? (
                <Badge variant="warning">
                  <CheckCircle2 className="h-3 w-3" />
                  Submitted by Client
                </Badge>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Images className="h-3.5 w-3.5" />
                {totalPhotosCount}{" "}
                {totalPhotosCount === 1 ? "photo" : "photos"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Heart className="h-3.5 w-3.5 text-rose-500" />
                Selected: {selectedCount} / {totalPhotosCount}
                {album.maxSelectionLimit != null
                  ? ` (Max ${album.maxSelectionLimit})`
                  : ""}
              </span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3.5 w-3.5" />
                {album.viewCount ?? 0} guest views
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Created {formatDate(album.createdAt)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {album.selectionSubmitted ? (
              <Button
                variant="outline"
                size="sm"
                disabled={reopenSelectionMutation.isPending}
                onClick={() => void reopenSelectionMutation.mutateAsync()}
              >
                {reopenSelectionMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" />
                )}
                Reopen Selection
              </Button>
            ) : null}
            <Button variant="outline" size="sm" onClick={() => setRenameOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Rename
            </Button>
            <Button size="sm" onClick={() => setShareOpen(true)}>
              <Share2 className="h-3.5 w-3.5" />
              Share
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete album"
              onClick={() => setDeleteAlbumOpen(true)}
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Export Actions */}
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              Client Selection Export
            </span>{" "}
            — Copy filenames for Lightroom, auto-copy local originals, or
            download CSV.
          </div>
          <AlbumExportControls albumId={album.id} albumTitle={album.title} />
        </div>
      </div>

      {/* Batch Uploader */}
      <div className="space-y-4">
        <BatchUploadDropzone
          onFilesSelected={(files) => void enqueueFiles(files)}
        />
        <UploadQueuePanel
          queue={queue}
          isUploading={isUploading}
          stats={stats}
          onRetryItem={(localId) => void retryItem(localId)}
          onRetryAllFailed={() => void retryAllFailed()}
          onClearCompleted={clearCompleted}
          onClearQueue={clearQueue}
        />
      </div>

      <Separator />

      {/* Filter & Bulk Action Toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(0);
                  setSelectedIds(new Set());
                }}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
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

        {photos.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleSelectAllOnPage}
            >
              <CheckSquare className="h-3.5 w-3.5" />
              {selectedIds.size === photos.length
                ? "Deselect all"
                : "Select page"}
            </Button>

            {selectedIds.size > 0 ? (
              <Button
                size="sm"
                variant="destructive"
                disabled={deleteBatchMutation.isPending}
                onClick={() => void handleBatchDelete()}
              >
                {deleteBatchMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Delete ({selectedIds.size})
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Gallery Grid */}
      {photosLoading ? (
        <PhotoGridSkeleton count={12} />
      ) : photos.length === 0 ? (
        <EmptyState
          icon={Images}
          title={
            statusFilter === "ALL"
              ? "This album is empty"
              : `No ${statusFilter.toLowerCase()} photos`
          }
          description={
            statusFilter === "ALL"
              ? "Drag and drop wedding photos into the upload area above to build this gallery."
              : "Switch back to All to view every uploaded photo in this album."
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
                Show all photos
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className={cn(photosFetching && "opacity-75 transition-opacity")}>
          <PhotoMasonryGrid
            photos={photos}
            mode="photographer"
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onOpenLightbox={(idx) => setLightboxIndex(idx)}
            onQuickStatusChange={(photo, next) =>
              void updateStatusMutation.mutateAsync({
                photoId: photo.id,
                status: next,
                comment: photo.clientComment ?? null,
              })
            }
            onDeletePhoto={(photo) => void handleDeleteSinglePhoto(photo)}
          />
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-between border-t border-border pt-6">
          <p className="text-xs text-muted-foreground">
            Page {page + 1} of {totalPages} ({totalElements} total photos)
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page === 0 || photosFetching}
              onClick={() => {
                setPage((p) => Math.max(0, p - 1));
                setSelectedIds(new Set());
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
                setSelectedIds(new Set());
              }}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}

      {/* Modals */}
      <LightboxModal
        photos={photos}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onIndexChange={setLightboxIndex}
        mode="photographer"
        allowSelection
        allowDownload
        isUpdatingStatus={updateStatusMutation.isPending}
        onUpdateStatus={async (photoId, status, comment) => {
          await updateStatusMutation.mutateAsync({ photoId, status, comment });
        }}
        onDeletePhoto={handleDeleteSinglePhoto}
      />

      <ShareLinkDialog
        album={album}
        open={shareOpen}
        onOpenChange={setShareOpen}
      />

      <CreateAlbumDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        editingAlbum={album}
      />

      <Dialog open={deleteAlbumOpen} onOpenChange={setDeleteAlbumOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-medium">
              Delete album?
            </DialogTitle>
            <DialogDescription>
              This will permanently remove{" "}
              <span className="font-medium text-foreground">{album.title}</span>{" "}
              from your studio and revoke guest access.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              onClick={() => setDeleteAlbumOpen(false)}
              disabled={deleteAlbumMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDeleteAlbum()}
              disabled={deleteAlbumMutation.isPending}
            >
              {deleteAlbumMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete album"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
