"use client";

import { FolderHeart, Loader2, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { AlbumCard } from "@/components/albums/AlbumCard";
import { CreateAlbumDialog } from "@/components/albums/CreateAlbumDialog";
import { ShareLinkDialog } from "@/components/albums/ShareLinkDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { AlbumsGridSkeleton } from "@/components/common/PageSkeleton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAlbums, useDeleteAlbum } from "@/hooks/useAlbums";
import { getErrorMessage } from "@/lib/api-client";
import type { AlbumResponseDTO } from "@/types/album.types";

export default function AlbumsPage() {
  const { data: albums, isLoading, isError, error, refetch } = useAlbums();
  const deleteAlbumMutation = useDeleteAlbum();

  const [searchQuery, setSearchQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<AlbumResponseDTO | null>(
    null
  );
  const [sharingAlbum, setSharingAlbum] = useState<AlbumResponseDTO | null>(
    null
  );
  const [deletingAlbum, setDeletingAlbum] = useState<AlbumResponseDTO | null>(
    null
  );

  const filteredAlbums = useMemo(() => {
    const list = albums ?? [];
    const term = searchQuery.trim().toLowerCase();
    if (!term) return list;
    return list.filter((album) => album.title.toLowerCase().includes(term));
  }, [albums, searchQuery]);

  const handleConfirmDelete = async () => {
    if (!deletingAlbum) return;
    await deleteAlbumMutation.mutateAsync(deletingAlbum.id);
    setDeletingAlbum(null);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
            Wedding Albums
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage client collections, upload photo batches, and control public
            share links.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingAlbum(null);
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New album
        </Button>
      </div>

      {albums && albums.length > 0 ? (
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search albums..."
            className="pl-9"
            aria-label="Search albums"
          />
        </div>
      ) : null}

      {isLoading ? (
        <AlbumsGridSkeleton count={6} />
      ) : isError ? (
        <EmptyState
          icon={FolderHeart}
          title="Unable to load albums"
          description={getErrorMessage(error, "Could not fetch your albums.")}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              Retry
            </Button>
          }
        />
      ) : filteredAlbums.length === 0 ? (
        <EmptyState
          icon={FolderHeart}
          title={
            searchQuery.trim()
              ? "No matching albums"
              : "Create your first wedding album"
          }
          description={
            searchQuery.trim()
              ? `No albums matched "${searchQuery.trim()}". Try a different title.`
              : "Organize shoots by wedding or event, upload hundreds of photos at once, and share private proofing links with couples."
          }
          action={
            searchQuery.trim() ? (
              <Button variant="outline" onClick={() => setSearchQuery("")}>
                Clear search
              </Button>
            ) : (
              <Button
                onClick={() => {
                  setEditingAlbum(null);
                  setCreateOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Create album
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAlbums.map((album) => (
            <AlbumCard
              key={album.id}
              album={album}
              onShare={(target) => setSharingAlbum(target)}
              onRename={(target) => {
                setEditingAlbum(target);
                setCreateOpen(true);
              }}
              onDelete={(target) => setDeletingAlbum(target)}
            />
          ))}
        </div>
      )}

      <CreateAlbumDialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setEditingAlbum(null);
        }}
        editingAlbum={editingAlbum}
      />

      <ShareLinkDialog
        album={sharingAlbum}
        open={Boolean(sharingAlbum)}
        onOpenChange={(open) => {
          if (!open) setSharingAlbum(null);
        }}
      />

      <Dialog
        open={Boolean(deletingAlbum)}
        onOpenChange={(open) => {
          if (!open) setDeletingAlbum(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-medium">
              Delete album?
            </DialogTitle>
            <DialogDescription>
              This will remove{" "}
              <span className="font-medium text-foreground">
                {deletingAlbum?.title}
              </span>{" "}
              and disable any active guest share links.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              onClick={() => setDeletingAlbum(null)}
              disabled={deleteAlbumMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleConfirmDelete()}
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
