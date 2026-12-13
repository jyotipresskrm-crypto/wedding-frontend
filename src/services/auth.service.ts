import {
  apiRequest,
  clearAuthSession,
  setAuthSession,
} from "@/lib/api-client";
import type { MessageResponse } from "@/types/api.types";
import type {
  LoginRequestDTO,
  LoginResponseDTO,
  SignupRequestDTO,
  SignupResponseDTO,
} from "@/types/auth.types";

export const authService = {
  async login(payload: LoginRequestDTO): Promise<LoginResponseDTO> {
    const response = await apiRequest<LoginResponseDTO>("/api/v1/auth/login", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
    setAuthSession(response.token, {
      email: response.email,
      name: response.name,
      role: response.role,
    });
    return response;
  },

  async signup(payload: SignupRequestDTO): Promise<SignupResponseDTO> {
    return apiRequest<SignupResponseDTO>("/api/v1/auth/signup", {
      method: "POST",
      body: payload,
      skipAuth: true,
    });
  },

  async logout(): Promise<MessageResponse> {
    try {
      return await apiRequest<MessageResponse>("/api/v1/auth/logout", {
        method: "POST",
      });
    } finally {
      clearAuthSession();
    }
  },
};
