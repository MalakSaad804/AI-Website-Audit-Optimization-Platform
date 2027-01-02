import axios from "axios";

import backendApi from "./backendApi";

import type {
  WebsiteFilters,
  WebsitesResponse,
} from "../types/website";

// ==========================================
// Get My Websites
// ==========================================

export const getWebsites = async (
  filters: WebsiteFilters = {},
  signal?: AbortSignal
): Promise<WebsitesResponse> => {
  const response =
    await backendApi.get<WebsitesResponse>(
      "/websites",
      {
        params: {
          page: filters.page ?? 1,

          limit: filters.limit ?? 12,

          search: filters.search ?? "",

          health: filters.health ?? "all",
        },

        signal,
      }
    );

  return response.data;
};

// ==========================================
// Request Cancellation
// ==========================================

export const isWebsiteRequestCancelled = (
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

// ==========================================
// Website Error Handler
// ==========================================

export const getWebsiteErrorMessage = (
  error: unknown
): string => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    if (status === 401) {
      return "Your session has expired. Please login again.";
    }

    if (status === 403) {
      return "You do not have permission to access these websites.";
    }

    if (status === 429) {
      return "Too many requests. Please try again later.";
    }

    if (error.code === "ECONNABORTED") {
      return "The request timed out. Please try again.";
    }

    if (!error.response) {
      return "Unable to connect to the server.";
    }

    const message = error.response.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return "Unable to load your websites. Please try again.";
};

// ==========================================
// Export API Service
// ==========================================

const websiteApi = {
  getWebsites,
};

export default websiteApi;