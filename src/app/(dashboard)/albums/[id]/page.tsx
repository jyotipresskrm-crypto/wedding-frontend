"use client";

import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Eye,
  Folder,
  FolderInput,
  FolderPlus,
  Globe,
  Heart,
  Images,
  Loader2,
  Lock,
  MessageSquare,
  Pencil,
  RotateCcw,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useAlbumFolders } from "@/hooks/useAlbumFolders";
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
  { label: "Non Selected", value: "PENDING" },
];

const SUGGESTED_FOLDERS = [
  "Haldi",
  "Mehndi",
  "Sangeet",
  "Wedding",
  "Reception",
  "Pre-Wedding",
];

type PendingPhotoDelete =
  | { type: "batch"; ids: string[] }
  | { type: "single"; photo: ClientPhotoResponseDTO }
  | null;

export default function AlbumDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const albumId = typeof params.id === "string" ? params.id : "";

  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState<SelectionState | "ALL">(
    "ALL"
  );
  const [activeFolder, setActiveFolder] = useState<string>("ALL");
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderError, setNewFolderError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteAlbumOpen, setDeleteAlbumOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingPhotoDelete>(null);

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
  const commentedCount = useMemo(
    () => photos.filter((p) => Boolean(p.clientComment?.trim())).length,
    [photos]
  );

  const {
    folders,
    getPhotoFolder,
    createFolder,
    deleteFolder,
    assignPhotosToFolder,
  } = useAlbumFolders(albumId, photos);

  const folderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    let uncategorized = 0;
    for (const photo of photos) {
      const folder = getPhotoFolder(photo);
      if (folder) {
        counts[folder] = (counts[folder] ?? 0) + 1;
      } else {
        uncategorized += 1;
      }
    }
    return { counts, uncategorized };
  }, [getPhotoFolder, photos]);

  const visiblePhotos = useMemo(() => {
    if (activeFolder === "ALL") return photos;
    if (activeFolder === "__UNCATEGORIZED__") {
      return photos.filter((photo) => getPhotoFolder(photo) === null);
    }
    return photos.filter((photo) => getPhotoFolder(photo) === activeFolder);
  }, [activeFolder, getPhotoFolder, photos]);

  const uploadTargetFolder =
    activeFolder !== "ALL" && activeFolder !== "__UNCATEGORIZED__"
      ? activeFolder
      : null;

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

  const handleAllSelect = () => {
    setSelectedIds(new Set(visiblePhotos.map((p) => p.id)));
  };

  const handleUnselectAll = () => {
    setSelectedIds(new Set());
  };

  const handleConfirmPhotoDelete = async () => {
    if (!pendingDelete) return;

    if (pendingDelete.type === "batch") {
      await deleteBatchMutation.mutateAsync(pendingDelete.ids);
      setSelectedIds(new Set());
      setPendingDelete(null);
      return;
    }

    const photo = pendingDelete.photo;
    await deletePhotoMutation.mutateAsync(photo.id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(photo.id);
      return next;
    });
    if (lightboxIndex !== null) {
      if (visiblePhotos.length <= 1) {
        setLightboxIndex(null);
      } else if (lightboxIndex >= visiblePhotos.length - 1) {
        setLightboxIndex(visiblePhotos.length - 2);
      }
    }
    setPendingDelete(null);
  };

  const handleCreateFolderSubmit = (rawName?: string) => {
    const targetName = rawName ?? newFolderName;
    const result = createFolder(targetName);
    if (!result.ok) {
      setNewFolderError(result.error ?? "Invalid folder name");
      return;
    }
    if (result.name) {
      setActiveFolder(result.name);
      toast.success(`Folder "${result.name}" created`);
    }
    setNewFolderName("");
    setNewFolderError(null);
    setNewFolderOpen(false);
  };

  const handleMoveSelectedToFolder = (folderName: string | null) => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    assignPhotosToFolder(ids, folderName);
    toast.success(
      folderName
        ? `Moved ${ids.length} ${ids.length === 1 ? "photo" : "photos"} to "${folderName}"`
        : `Removed ${ids.length} ${ids.length === 1 ? "photo" : "photos"} from folder`
    );
    setSelectedIds(new Set());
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
              <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-foreground">
                <Images className="h-3.5 w-3.5 text-stone-600 dark:text-stone-400" />
                All: {totalPhotosCount}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-foreground">
                <Heart className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
                Selected: {selectedCount}
                {album.maxSelectionLimit != null
                  ? ` / ${album.maxSelectionLimit}`
                  : ""}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium tabular-nums text-foreground">
                <MessageSquare className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
                Comments: {commentedCount}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Eye className="h-3.5 w-3.5" />
                {album.viewCount ?? 0} guest views
              </span>
              <span className="inline-flex items-center gap-1.5">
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
        {uploadTargetFolder ? (
          <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-white px-3.5 py-2 text-xs text-stone-600 dark:border-stone-800 dark:bg-card dark:text-stone-300">
            <span className="inline-flex items-center gap-1.5">
              <Folder className="h-3.5 w-3.5 text-amber-700 dark:text-amber-400" />
              Uploading into category folder:{" "}
              <strong className="font-semibold text-stone-900 dark:text-stone-100">
                {uploadTargetFolder}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setActiveFolder("ALL")}
              className="text-xs font-medium text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
            >
              Upload to All
            </button>
          </div>
        ) : null}
        <BatchUploadDropzone
          onFilesSelected={(files) =>
            void enqueueFiles(files, uploadTargetFolder)
          }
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

      {/* Category Folders Bar */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-tight text-stone-700 dark:text-stone-300">
            <Folder className="h-4 w-4 text-stone-500" />
            <span>Photo Folders / Categories</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setNewFolderName("");
              setNewFolderError(null);
              setNewFolderOpen(true);
            }}
          >
            <FolderPlus className="h-3.5 w-3.5" />
            New Folder
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveFolder("ALL");
              setSelectedIds(new Set());
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all cursor-pointer",
              activeFolder === "ALL"
                ? "border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
                : "border-stone-200/80 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-400 dark:hover:text-stone-100"
            )}
          >
            All Folders
            <span className="opacity-75 tabular-nums">({photos.length})</span>
          </button>

          {folders.map((folder) => {
            const active = activeFolder === folder;
            const count = folderCounts.counts[folder] ?? 0;
            return (
              <div
                key={folder}
                className={cn(
                  "inline-flex items-center rounded-full border text-xs font-medium transition-all",
                  active
                    ? "border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
                    : "border-stone-200/80 bg-white text-stone-700 hover:border-stone-300 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-300"
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveFolder(folder);
                    setSelectedIds(new Set());
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 cursor-pointer"
                >
                  <Folder className="h-3 w-3" />
                  <span>{folder}</span>
                  <span className="opacity-75 tabular-nums">({count})</span>
                </button>
                <button
                  type="button"
                  title={`Remove folder "${folder}"`}
                  aria-label={`Remove folder ${folder}`}
                  onClick={() => {
                    deleteFolder(folder);
                    if (activeFolder === folder) {
                      setActiveFolder("ALL");
                    }
                    toast.info(`Removed folder "${folder}" (photos kept in album)`);
                  }}
                  className={cn(
                    "mr-1.5 rounded-full p-0.5 transition-colors cursor-pointer",
                    active
                      ? "hover:bg-white/20"
                      : "text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"
                  )}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}

          {folders.length > 0 && folderCounts.uncategorized > 0 ? (
            <button
              type="button"
              onClick={() => {
                setActiveFolder("__UNCATEGORIZED__");
                setSelectedIds(new Set());
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all cursor-pointer",
                activeFolder === "__UNCATEGORIZED__"
                  ? "border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
                  : "border-stone-200/80 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-400 dark:hover:text-stone-100"
              )}
            >
              Uncategorized
              <span className="opacity-75 tabular-nums">
                ({folderCounts.uncategorized})
              </span>
            </button>
          ) : null}
        </div>
      </div>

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

        {visiblePhotos.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.size > 0 ? (
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="outline">
                      <FolderInput className="h-3.5 w-3.5" />
                      Move to Folder
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {folders.length > 0 ? (
                      <>
                        {folders.map((folder) => (
                          <DropdownMenuItem
                            key={folder}
                            onClick={() => handleMoveSelectedToFolder(folder)}
                          >
                            <Folder className="h-3.5 w-3.5" />
                            {folder}
                          </DropdownMenuItem>
                        ))}
                        <DropdownMenuSeparator />
                      </>
                    ) : null}
                    <DropdownMenuItem
                      onClick={() => handleMoveSelectedToFolder(null)}
                    >
                      Uncategorized
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setNewFolderName("");
                        setNewFolderError(null);
                        setNewFolderOpen(true);
                      }}
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                      Create New Folder...
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Button
                  size="sm"
                  variant="destructive"
                  disabled={deleteBatchMutation.isPending}
                  onClick={() =>
                    setPendingDelete({
                      type: "batch",
                      ids: Array.from(selectedIds),
                    })
                  }
                >
                  {deleteBatchMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Delete ({selectedIds.size})
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleUnselectAll}
                >
                  <X className="h-3.5 w-3.5" />
                  Unselect
                </Button>

                {selectedIds.size < visiblePhotos.length ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleAllSelect}
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    All Select
                  </Button>
                ) : null}
              </>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={handleAllSelect}
              >
                <CheckSquare className="h-3.5 w-3.5" />
                All Select
              </Button>
            )}
          </div>
        ) : null}
      </div>

      {/* Gallery Grid */}
      {photosLoading ? (
        <PhotoGridSkeleton count={12} />
      ) : visiblePhotos.length === 0 ? (
        <EmptyState
          icon={Images}
          title={
            activeFolder !== "ALL"
              ? "No photos in this folder"
              : statusFilter === "ALL"
                ? "This album is empty"
                : `No ${statusFilter === "PENDING" ? "non-selected" : statusFilter.toLowerCase()} photos`
          }
          description={
            activeFolder !== "ALL"
              ? "Upload photos while this folder is selected or move existing photos here."
              : statusFilter === "ALL"
                ? "Drag and drop wedding photos into the upload area above to build this gallery."
                : "Switch back to All to view every uploaded photo in this album."
          }
          action={
            activeFolder !== "ALL" ? (
              <Button
                variant="outline"
                onClick={() => setActiveFolder("ALL")}
              >
                Show all folders
              </Button>
            ) : statusFilter !== "ALL" ? (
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
            photos={visiblePhotos}
            mode="photographer"
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onOpenLightbox={(idx) => setLightboxIndex(idx)}
            getPhotoFolder={getPhotoFolder}
            onQuickStatusChange={(photo, next) =>
              void updateStatusMutation.mutateAsync({
                photoId: photo.id,
                status: next,
                comment: photo.clientComment ?? null,
              })
            }
            onDeletePhoto={(photo) =>
              setPendingDelete({ type: "single", photo })
            }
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
        photos={visiblePhotos}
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
        onDeletePhoto={async (photo) => {
          setPendingDelete({ type: "single", photo });
        }}
      />

      {/* Photo Delete Confirmation Modal (Yes / No with No highlighted) */}
      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">
              Delete{" "}
              {pendingDelete?.type === "batch"
                ? `${pendingDelete.ids.length} selected ${
                    pendingDelete.ids.length === 1 ? "photo" : "photos"
                  }`
                : "photo"}
              ?
            </DialogTitle>
            <DialogDescription>
              {pendingDelete?.type === "batch"
                ? `Are you sure you want to permanently delete ${pendingDelete.ids.length} selected ${
                    pendingDelete.ids.length === 1 ? "photo" : "photos"
                  }?`
                : pendingDelete?.type === "single"
                  ? `Are you sure you want to permanently delete "${pendingDelete.photo.originalFileName}"?`
                  : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={
                deleteBatchMutation.isPending || deletePhotoMutation.isPending
              }
              onClick={() => void handleConfirmPhotoDelete()}
              className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-500/10"
            >
              {deleteBatchMutation.isPending || deletePhotoMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Yes"
              )}
            </Button>
            <Button
              type="button"
              variant="default"
              autoFocus
              disabled={
                deleteBatchMutation.isPending || deletePhotoMutation.isPending
              }
              onClick={() => setPendingDelete(null)}
            >
              No
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Category Folder Modal */}
      <Dialog open={newFolderOpen} onOpenChange={setNewFolderOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">
              Create Photo Folder
            </DialogTitle>
            <DialogDescription>
              Organize album photos by ceremony or category (e.g., Haldi,
              Mehndi, Reception).
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleCreateFolderSubmit();
            }}
            className="space-y-4 pt-1"
          >
            <div className="space-y-2">
              <Label htmlFor="new-folder-name">Folder name</Label>
              <Input
                id="new-folder-name"
                value={newFolderName}
                onChange={(event) => {
                  setNewFolderName(event.target.value);
                  setNewFolderError(null);
                }}
                placeholder="e.g., Haldi Ceremony"
                autoFocus
              />
              {newFolderError ? (
                <p className="text-xs font-medium text-rose-600">
                  {newFolderError}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Quick categories:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_FOLDERS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setNewFolderName(preset)}
                    className="rounded-full border border-stone-200/80 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-700 transition-colors hover:border-stone-300 hover:bg-stone-100 cursor-pointer dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setNewFolderOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                <FolderPlus className="h-4 w-4" />
                Create Folder
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
              onClick={() => void handleDeleteAlbum()}
              disabled={deleteAlbumMutation.isPending}
              className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-500/30 dark:text-rose-400"
            >
              {deleteAlbumMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Yes"
              )}
            </Button>
            <Button
              variant="default"
              autoFocus
              onClick={() => setDeleteAlbumOpen(false)}
              disabled={deleteAlbumMutation.isPending}
            >
              No
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
