import { apiRequest } from "@/lib/api-client";
import type {
  AdminStatsDTO,
  AdminUserDTO,
  CreateAdminUserRequestDTO,
  UpdateUserPlanRequestDTO,
  UpdateUserStatusRequestDTO,
} from "@/types/admin.types";

export const adminService = {
  async getStats(): Promise<AdminStatsDTO> {
    return apiRequest<AdminStatsDTO>("/api/v1/admin/stats", {
      method: "GET",
    });
  },

  async getUsers(search?: string): Promise<AdminUserDTO[]> {
    const trimmed = search?.trim();
    return apiRequest<AdminUserDTO[]>("/api/v1/admin/users", {
      method: "GET",
      query: trimmed ? { search: trimmed } : undefined,
    });
  },

  async createUser(payload: CreateAdminUserRequestDTO): Promise<AdminUserDTO> {
    return apiRequest<AdminUserDTO>("/api/v1/admin/users", {
      method: "POST",
      body: payload,
    });
  },

  async updateUserStatus(
    userId: string,
    payload: UpdateUserStatusRequestDTO
  ): Promise<AdminUserDTO> {
    return apiRequest<AdminUserDTO>(`/api/v1/admin/users/${userId}/status`, {
      method: "PATCH",
      body: payload,
    });
  },

  async updateUserPlan(
    userId: string,
    payload: UpdateUserPlanRequestDTO
  ): Promise<AdminUserDTO> {
    return apiRequest<AdminUserDTO>(`/api/v1/admin/users/${userId}/plan`, {
      method: "PATCH",
      body: payload,
    });
  },
};
