const ALBUM_COVERS_STORAGE_KEY = "lumiere_album_covers";
export const ALBUM_COVER_UPDATED_EVENT = "lumiere-album-cover-updated";

function readCoverMap(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(ALBUM_COVERS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function getAlbumCover(albumId: string): string | null {
  if (!albumId) return null;
  const map = readCoverMap();
  return map[albumId] ?? null;
}

export function setAlbumCover(albumId: string, thumbnailUrl: string): void {
  if (typeof window === "undefined" || !albumId || !thumbnailUrl) return;
  try {
    const next = { ...readCoverMap(), [albumId]: thumbnailUrl };
    window.localStorage.setItem(ALBUM_COVERS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent(ALBUM_COVER_UPDATED_EVENT, { detail: { albumId } })
    );
  } catch {
    // Ignore storage quota errors
  }
}
