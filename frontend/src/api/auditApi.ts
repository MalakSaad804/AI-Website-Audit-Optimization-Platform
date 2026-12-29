import axios from "axios";
import backendApi from "./backendApi";

import type {
  CreateAuditRequest,
  CreateAuditResponse,
  AuditProgressResponse,
  AuditHistoryResponse,
  AuditDetailsResponse,
  AuditStatsResponse,
  DeleteAuditResponse,
  AuditFilters,
  AuditErrorResponse,
} from "../types/audit";

// ==========================================
// Create website audit
// ==========================================

export const createAudit = async (
  url: string
): Promise<CreateAuditResponse> => {
  const payload: CreateAuditRequest = {
    url: url.trim(),
  };

  const response =
    await backendApi.post<CreateAuditResponse>(
      "/audits",
      payload
    );

  return response.data;
};

// ==========================================
// Get audit progress
// ==========================================

export const getAuditProgress = async (
  auditId: string,
  signal?: AbortSignal
): Promise<AuditProgressResponse> => {
  const response =
    await backendApi.get<AuditProgressResponse>(
      `/audits/${encodeURIComponent(auditId)}/progress`,
      { signal }
    );

  return response.data;
};

// ==========================================
// Get audit history
// ==========================================

export const getAudits = async (
  filters: AuditFilters = {},
  signal?: AbortSignal
): Promise<AuditHistoryResponse> => {
  const response =
    await backendApi.get<AuditHistoryResponse>(
      "/audits",
      {
        params: {
          page: filters.page ?? 1,
          limit: filters.limit ?? 10,
          search: filters.search || undefined,
          status: filters.status || "all",
        },
        signal,
      }
    );

  return response.data;
};

// ==========================================
// Get complete audit report
// ==========================================

export const getAuditById = async (
  auditId: string,
  signal?: AbortSignal
): Promise<AuditDetailsResponse> => {
  const response =
    await backendApi.get<AuditDetailsResponse>(
      `/audits/${encodeURIComponent(auditId)}`,
      { signal }
    );

  return response.data;
};

// ==========================================
// Get dashboard statistics
// ==========================================

export const getAuditStats = async (
  signal?: AbortSignal
): Promise<AuditStatsResponse> => {
  const response =
    await backendApi.get<AuditStatsResponse>(
      "/audits/stats",
      { signal }
    );

  return response.data;
};

// ==========================================
// Delete audit
// ==========================================

export const deleteAudit = async (
  auditId: string
): Promise<DeleteAuditResponse> => {
  const response =
    await backendApi.delete<DeleteAuditResponse>(
      `/audits/${encodeURIComponent(auditId)}`
    );

  return response.data;
};

// ==========================================
// Reusable API error handler
// ==========================================

export const getAuditErrorMessage = (
  error: unknown
): string => {
  if (axios.isAxiosError<AuditErrorResponse>(error)) {
    const status = error.response?.status;

    if (status === 401) {
      return "Your session is invalid or expired. Please login again.";
    }

    if (status === 403) {
      return "You do not have permission to perform this action.";
    }

    if (status === 429) {
      return (
        error.response?.data?.message ||
        "Too many requests. Please try again later."
      );
    }

    if (error.code === "ECONNABORTED") {
      return "Request timed out. Please try again.";
    }

    if (error.code === "ERR_CANCELED") {
      return "Request cancelled.";
    }

    if (!error.response) {
      return "Unable to connect to the backend server.";
    }

    return (
      error.response.data?.message ||
      "Something went wrong. Please try again."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred.";
};

// ==========================================
// Export reusable API service
// ==========================================

const auditApi = {
  createAudit,
  getAuditProgress,
  getAudits,
  getAuditById,
  getAuditStats,
  deleteAudit,
  getAuditErrorMessage,
};

export default auditApi;
