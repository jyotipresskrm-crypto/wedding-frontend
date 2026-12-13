import { apiRequest } from "@/lib/api-client";
import type { MessageResponse, SpringPage } from "@/types/api.types";
import type {
  ClientPhotoResponseDTO,
  ConfirmBatchRequestDTO,
  DeleteBatchRequestDTO,
  DeleteBatchResponseDTO,
  PresignBatchRequestDTO,
  PresignBatchResponseDTO,
  SelectedPhotoExportDTO,
  SelectionState,
} from "@/types/photo.types";

export const photoService = {
  async presignBatch(
    payload: PresignBatchRequestDTO
  ): Promise<PresignBatchResponseDTO> {
    return apiRequest<PresignBatchResponseDTO>("/api/v1/photos/presign-batch", {
      method: "POST",
      body: payload,
    });
  },

  async uploadToPresignedUrl(
    uploadUrl: string,
    blob: Blob,
    contentType: string,
    onProgress?: (percent: number) => void
  ): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", uploadUrl, true);
      xhr.setRequestHeader("Content-Type", contentType);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const percent = Math.min(
            100,
            Math.round((event.loaded / event.total) * 100)
          );
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100);
          resolve();
        } else {
          reject(new Error(`S3 upload failed with HTTP ${xhr.status}`));
        }
      };

      xhr.onerror = () => {
        reject(new Error("Network error while uploading photo to storage"));
      };

      xhr.onabort = () => {
        reject(new Error("Upload was aborted"));
      };

      xhr.send(blob);
    });
  },

  async confirmBatch(
    payload: ConfirmBatchRequestDTO
  ): Promise<MessageResponse> {
    return apiRequest<MessageResponse>("/api/v1/photos/confirm-batch", {
      method: "POST",
      body: payload,
    });
  },

  async getAlbumPhotos(
    albumId: string,
    params: {
      page?: number;
      size?: number;
      selectionState?: SelectionState;
    } = {}
  ): Promise<SpringPage<ClientPhotoResponseDTO>> {
    return apiRequest<SpringPage<ClientPhotoResponseDTO>>(
      `/api/v1/photos/album/${albumId}`,
      {
        method: "GET",
        query: {
          page: params.page ?? 0,
          size: params.size ?? 50,
          selectionState: params.selectionState,
        },
      }
    );
  },

  async updatePhotoStatus(
    photoId: string,
    status: SelectionState,
    comment?: string | null
  ): Promise<ClientPhotoResponseDTO> {
    return apiRequest<ClientPhotoResponseDTO>(
      `/api/v1/photos/${photoId}/status`,
      {
        method: "PATCH",
        body: {
          status,
          comment: comment !== undefined ? comment : null,
        },
      }
    );
  },

  async getSelectedPhotosExport(
    albumId: string
  ): Promise<SelectedPhotoExportDTO[]> {
    return apiRequest<SelectedPhotoExportDTO[]>(
      `/api/v1/photos/album/${albumId}/selected-export`,
      {
        method: "GET",
      }
    );
  },

  async deletePhoto(photoId: string): Promise<MessageResponse> {
    return apiRequest<MessageResponse>(`/api/v1/photos/${photoId}`, {
      method: "DELETE",
    });
  },

  async deletePhotosBatch(
    payload: DeleteBatchRequestDTO
  ): Promise<DeleteBatchResponseDTO> {
    return apiRequest<DeleteBatchResponseDTO>("/api/v1/photos/delete-batch", {
      method: "POST",
      body: payload,
    });
  },
};
