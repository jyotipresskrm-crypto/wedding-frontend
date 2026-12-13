import { apiRequest } from "@/lib/api-client";
import type { MessageResponse, SpringPage } from "@/types/api.types";
import type {
  AlbumRequestDTO,
  AlbumResponseDTO,
  ShareResponseDTO,
  ShareSettingsRequestDTO,
} from "@/types/album.types";
import type { ClientPhotoResponseDTO, SelectionState } from "@/types/photo.types";

export const albumService = {
  async getAllAlbums(): Promise<AlbumResponseDTO[]> {
    return apiRequest<AlbumResponseDTO[]>("/api/v1/album/getAllAlbum", {
      method: "GET",
    });
  },

  async getAlbumById(albumId: string): Promise<AlbumResponseDTO> {
    return apiRequest<AlbumResponseDTO>(`/api/v1/album/get/${albumId}`, {
      method: "GET",
    });
  },

  async createAlbum(payload: AlbumRequestDTO): Promise<AlbumResponseDTO> {
    return apiRequest<AlbumResponseDTO>("/api/v1/album/create", {
      method: "POST",
      body: payload,
    });
  },

  async updateAlbum(
    albumId: string,
    payload: AlbumRequestDTO
  ): Promise<AlbumResponseDTO> {
    return apiRequest<AlbumResponseDTO>(`/api/v1/album/update/${albumId}`, {
      method: "PATCH",
      body: payload,
    });
  },

  async deleteAlbum(albumId: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>(`/api/v1/album/deleted/${albumId}`, {
      method: "DELETE",
    });
  },

  async generateShareLink(
    albumId: string,
    payload?: ShareSettingsRequestDTO
  ): Promise<ShareResponseDTO> {
    return apiRequest<ShareResponseDTO>(`/api/v1/album/share/${albumId}`, {
      method: "POST",
      body: payload ?? {},
    });
  },

  async disableShare(albumId: string): Promise<string> {
    return apiRequest<string>(`/api/v1/album/share/${albumId}/disable`, {
      method: "PATCH",
      responseType: "text",
    });
  },

  async regenerateShareToken(albumId: string): Promise<ShareResponseDTO> {
    return apiRequest<ShareResponseDTO>(
      `/api/v1/album/share/${albumId}/regenerate`,
      {
        method: "PATCH",
      }
    );
  },

  async getPublicSharedAlbum(token: string): Promise<ShareResponseDTO> {
    return apiRequest<ShareResponseDTO>(`/api/v1/album/share/public/${token}`, {
      method: "GET",
      skipAuth: true,
    });
  },

  async getPublicSharedAlbumPhotos(
    token: string,
    params: {
      page?: number;
      size?: number;
      selectionState?: SelectionState;
    } = {}
  ): Promise<SpringPage<ClientPhotoResponseDTO>> {
    return apiRequest<SpringPage<ClientPhotoResponseDTO>>(
      `/api/v1/album/share/public/${token}/photos`,
      {
        method: "GET",
        skipAuth: true,
        query: {
          page: params.page ?? 0,
          size: params.size ?? 50,
          selectionState: params.selectionState,
        },
      }
    );
  },

  async updatePublicPhotoSelection(
    token: string,
    photoId: string,
    status: SelectionState,
    comment?: string | null
  ): Promise<ClientPhotoResponseDTO> {
    return apiRequest<ClientPhotoResponseDTO>(
      `/api/v1/album/share/public/${token}/photos/${photoId}/select`,
      {
        method: "PATCH",
        skipAuth: true,
        body: {
          status,
          comment: comment !== undefined ? comment : null,
        },
      }
    );
  },

  async submitPublicSelection(
    token: string
  ): Promise<ShareResponseDTO | MessageResponse | void> {
    return apiRequest<ShareResponseDTO | MessageResponse | void>(
      `/api/v1/album/share/public/${token}/submit`,
      {
        method: "POST",
        skipAuth: true,
      }
    );
  },

  async reopenSelection(albumId: string): Promise<ShareResponseDTO | MessageResponse | void> {
    return apiRequest<ShareResponseDTO | MessageResponse | void>(
      `/api/v1/album/share/${albumId}/reopen`,
      {
        method: "PATCH",
      }
    );
  },
};
