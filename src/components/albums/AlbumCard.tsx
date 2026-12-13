"use client";

import { motion } from "framer-motion";
import {
  Calendar,
  CheckCircle2,
  Eye,
  Globe,
  Heart,
  Image as ImageIcon,
  Lock,
  MoreHorizontal,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAlbumPhotos } from "@/hooks/usePhotos";
import { formatDate } from "@/lib/utils";
import type { AlbumResponseDTO } from "@/types/album.types";

interface AlbumCardProps {
  album: AlbumResponseDTO;
  onShare: (album: AlbumResponseDTO) => void;
  onRename: (album: AlbumResponseDTO) => void;
  onDelete: (album: AlbumResponseDTO) => void;
}

export function AlbumCard({
  album,
  onShare,
  onRename,
  onDelete,
}: AlbumCardProps) {
  // Fetch first photo (size=1) to display cover preview & fallback total photo count
  const { data: previewPage } = useAlbumPhotos(album.id, 0, 1);
  const coverPhoto = previewPage?.content[0];
  const totalPhotos = album.totalPhotos ?? previewPage?.totalElements;
  const selectedCount = album.selectedCount ?? 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-200 hover:border-foreground/20 hover:shadow-md"
    >
      <Link
        href={`/albums/${album.id}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-muted"
      >
        {coverPhoto?.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverPhoto.thumbnailUrl}
            alt={album.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-secondary to-muted text-muted-foreground">
            <ImageIcon className="h-7 w-7 opacity-45" />
            <span className="text-xs tracking-wide opacity-65">No photos yet</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {album.shareEnabled ? (
            <Badge
              variant="success"
              className="bg-background/85 backdrop-blur-sm"
            >
              <Globe className="h-3 w-3" />
              Shared
            </Badge>
          ) : (
            <Badge
              variant="secondary"
              className="bg-background/85 text-muted-foreground backdrop-blur-sm"
            >
              <Lock className="h-3 w-3" />
              Private
            </Badge>
          )}
          {album.selectionSubmitted ? (
            <Badge
              variant="warning"
              className="bg-background/90 backdrop-blur-sm"
            >
              <CheckCircle2 className="h-3 w-3" />
              Submitted
            </Badge>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/albums/${album.id}`} className="min-w-0 flex-1">
            <h3 className="truncate font-serif text-lg font-medium tracking-tight text-foreground transition-colors group-hover:text-foreground/80">
              {album.title}
            </h3>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Actions for ${album.title}`}
                className="-mr-1.5 -mt-1 h-8 w-8 shrink-0 text-muted-foreground"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onShare(album)}>
                <Share2 className="h-4 w-4" />
                Share settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onRename(album)}>
                <Pencil className="h-4 w-4" />
                Rename album
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onDelete(album)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
                Delete album
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 text-rose-500" />
              {totalPhotos !== undefined
                ? `${selectedCount} / ${totalPhotos}`
                : `${selectedCount} / —`}
              {album.maxSelectionLimit != null
                ? ` (Max ${album.maxSelectionLimit})`
                : ""}
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {album.viewCount ?? 0}
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(album.createdAt)}
          </span>
        </div>
      </div>
    </motion.article>
  );
}
