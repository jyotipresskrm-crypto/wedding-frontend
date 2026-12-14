export interface AlbumStoryMetadata {
  weddingDate: string;
  romanticNote: string;
  studioName: string;
  studioWhatsapp: string;
  studioInstagram: string;
}

const STORIES_STORAGE_KEY = "lumiere_album_stories";
const STUDIO_PROFILE_KEY = "lumiere_studio_profile";

export const DEFAULT_ALBUM_STORY: AlbumStoryMetadata = {
  weddingDate: "",
  romanticNote: "",
  studioName: "Lumière Studio",
  studioWhatsapp: "",
  studioInstagram: "",
};

function readStoriesMap(): Record<string, Partial<AlbumStoryMetadata>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORIES_STORAGE_KEY);
    return raw
      ? (JSON.parse(raw) as Record<string, Partial<AlbumStoryMetadata>>)
      : {};
  } catch {
    return {};
  }
}

export function getDefaultStudioProfile(): Pick<
  AlbumStoryMetadata,
  "studioName" | "studioWhatsapp" | "studioInstagram"
> {
  if (typeof window === "undefined") {
    return {
      studioName: DEFAULT_ALBUM_STORY.studioName,
      studioWhatsapp: "",
      studioInstagram: "",
    };
  }
  try {
    const raw = window.localStorage.getItem(STUDIO_PROFILE_KEY);
    if (!raw) {
      return {
        studioName: DEFAULT_ALBUM_STORY.studioName,
        studioWhatsapp: "",
        studioInstagram: "",
      };
    }
    const parsed = JSON.parse(raw) as Partial<AlbumStoryMetadata>;
    return {
      studioName: parsed.studioName?.trim() || DEFAULT_ALBUM_STORY.studioName,
      studioWhatsapp: parsed.studioWhatsapp ?? "",
      studioInstagram: parsed.studioInstagram ?? "",
    };
  } catch {
    return {
      studioName: DEFAULT_ALBUM_STORY.studioName,
      studioWhatsapp: "",
      studioInstagram: "",
    };
  }
}

export function getAlbumStory(albumId: string): AlbumStoryMetadata {
  const defaults = getDefaultStudioProfile();
  if (!albumId) {
    return {
      weddingDate: "",
      romanticNote: "",
      ...defaults,
    };
  }
  const map = readStoriesMap();
  const entry = map[albumId] ?? {};
  return {
    weddingDate: entry.weddingDate ?? "",
    romanticNote: entry.romanticNote ?? "",
    studioName: entry.studioName ?? defaults.studioName,
    studioWhatsapp: entry.studioWhatsapp ?? defaults.studioWhatsapp,
    studioInstagram: entry.studioInstagram ?? defaults.studioInstagram,
  };
}

export function setAlbumStory(
  albumId: string,
  story: AlbumStoryMetadata
): void {
  if (typeof window === "undefined" || !albumId) return;
  try {
    const next = { ...readStoriesMap(), [albumId]: story };
    window.localStorage.setItem(STORIES_STORAGE_KEY, JSON.stringify(next));
    // Remember studio branding for convenience on future albums
    window.localStorage.setItem(
      STUDIO_PROFILE_KEY,
      JSON.stringify({
        studioName: story.studioName,
        studioWhatsapp: story.studioWhatsapp,
        studioInstagram: story.studioInstagram,
      })
    );
  } catch {
    // Ignore storage errors
  }
}
