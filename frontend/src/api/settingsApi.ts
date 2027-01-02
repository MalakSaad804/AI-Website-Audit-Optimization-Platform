import axios from "axios";
import backendApi from "./backendApi";

// Account information
export interface SettingsUser {
  _id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  isActive: boolean;
  lastLogin?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

// API response
export interface SettingsResponse {
  success: boolean;
  message?: string;
  user: SettingsUser;
}

// Password request
export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface PasswordResponse {
  success: boolean;
  message: string;
}

// Get account settings
export const getSettings = async (
  signal?: AbortSignal
): Promise<SettingsResponse> => {
  const response =
    await backendApi.get<SettingsResponse>(
      "/settings",
      { signal }
    );

  return response.data;
};

// Update profile
export const updateProfile = async (
  name: string
): Promise<SettingsResponse> => {
  const response =
    await backendApi.patch<SettingsResponse>(
      "/settings/profile",
      { name }
    );

  return response.data;
};

// Change password
export const changePassword = async (
  data: ChangePasswordData
): Promise<PasswordResponse> => {
  const response =
    await backendApi.patch<PasswordResponse>(
      "/settings/password",
      data
    );

  return response.data;
};

// Error handler
export const getSettingsErrorMessage = (
  error: unknown
): string => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    if (status === 401) {
      return "Session expired. Please login again.";
    }

    if (status === 403) {
      return "Your account is unavailable.";
    }

    if (status === 429) {
      return "Too many requests. Please try again later.";
    }

    if (error.code === "ECONNABORTED") {
      return "Request timed out. Please try again.";
    }

    if (!error.response) {
      return "Unable to connect to the server.";
    }

    const message = error.response.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return "Something went wrong. Please try again.";
};

// Request cancellation
export const isSettingsRequestCancelled = (
  error: unknown
): boolean => {
  return (
    axios.isCancel(error) ||
    (
      error instanceof Error &&
      error.name === "AbortError"
    )
  );
};

const settingsApi = {
  getSettings,
  updateProfile,
  changePassword,
};

export default settingsApi;