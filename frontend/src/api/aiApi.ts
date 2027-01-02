import axios from "axios";
import backendApi from "./backendApi";

import type {
  AIStatusResponse,
  AIGenerationResponse,
  AIAnalysisResponse,
  AIInsightsResponse,
  AIStrategyResponse,
  AIErrorResponse,
} from "../types/ai";

// ==========================================
// Configuration
// ==========================================

const AI_BASE_PATH = "/ai";

const AI_GENERATION_TIMEOUT = 90000;

// ==========================================
// Validate Audit ID
// ==========================================

function validateAuditId(auditId: string): void {
  if (!/^[a-fA-F0-9]{24}$/.test(auditId)) {
    throw new Error("Invalid audit ID.");
  }
}

// ==========================================
// Get AI Provider Status
// ==========================================

export async function getAIStatus(
  signal?: AbortSignal
): Promise<AIStatusResponse> {
  const response =
    await backendApi.get<AIStatusResponse>(
      `${AI_BASE_PATH}/status`,
      { signal }
    );

  return response.data;
}

// ==========================================
// Generate AI Analysis
// ==========================================

export async function generateAIAnalysis(
  auditId: string,
  signal?: AbortSignal
): Promise<AIGenerationResponse> {
  validateAuditId(auditId);

  const response =
    await backendApi.post<AIGenerationResponse>(
      `${AI_BASE_PATH}/${auditId}/generate`,
      {},
      {
        signal,
        timeout: AI_GENERATION_TIMEOUT,
      }
    );

  return response.data;
}

// ==========================================
// Get Cached AI Analysis
// ==========================================

export async function getAIAnalysis(
  auditId: string,
  signal?: AbortSignal
): Promise<AIAnalysisResponse> {
  validateAuditId(auditId);

  const response =
    await backendApi.get<AIAnalysisResponse>(
      `${AI_BASE_PATH}/${auditId}/analysis`,
      { signal }
    );

  return response.data;
}

// ==========================================
// Get Intelligent Insights
// ==========================================

export async function getAIInsights(
  auditId: string,
  signal?: AbortSignal
): Promise<AIInsightsResponse> {
  validateAuditId(auditId);

  const response =
    await backendApi.get<AIInsightsResponse>(
      `${AI_BASE_PATH}/${auditId}/insights`,
      { signal }
    );

  return response.data;
}

// ==========================================
// Get Optimization Strategy
// ==========================================

export async function getAIStrategy(
  auditId: string,
  signal?: AbortSignal
): Promise<AIStrategyResponse> {
  validateAuditId(auditId);

  const response =
    await backendApi.get<AIStrategyResponse>(
      `${AI_BASE_PATH}/${auditId}/strategy`,
      { signal }
    );

  return response.data;
}

// ==========================================
// Get Complete Cached Analysis
// ==========================================

export async function getCompleteAIAnalysis(
  auditId: string,
  signal?: AbortSignal
): Promise<AIGenerationResponse> {
  validateAuditId(auditId);

  const analysis = await getAIAnalysis(
    auditId,
    signal
  );

  const [insights, strategy] = await Promise.all([
    getAIInsights(auditId, signal),
    getAIStrategy(auditId, signal),
  ]);

  // Prevent combining results from
  // different analysis generations.

  if (
    !insights.cached ||
    !strategy.cached ||
    analysis.generatedAt !== insights.generatedAt ||
    analysis.generatedAt !== strategy.generatedAt
  ) {
    throw new Error(
      "AI analysis changed during loading. Please try again."
    );
  }

  return {
    ...analysis,
    message: "Saved AI analysis loaded successfully.",
    insights: insights.insights,
    strategy: strategy.strategy,
  };
}

// ==========================================
// Get API Error Code
// ==========================================

export function getAIErrorCode(
  error: unknown
): string | undefined {
  if (axios.isAxiosError<AIErrorResponse>(error)) {
    return error.response?.data?.code;
  }

  return undefined;
}

// ==========================================
// Check Missing Cached Analysis
// ==========================================

export function isAIAnalysisNotFound(
  error: unknown
): boolean {
  return (
    axios.isAxiosError<AIErrorResponse>(error) &&
    error.response?.status === 404 &&
    error.response?.data?.code ===
      "AI_ANALYSIS_NOT_FOUND"
  );
}

// ==========================================
// Check Cancelled Request
// ==========================================

export function isAIRequestCancelled(
  error: unknown
): boolean {
  return (
    axios.isCancel(error) ||
    (
      axios.isAxiosError(error) &&
      error.code === "ERR_CANCELED"
    )
  );
}

// ==========================================
// User-Friendly Error Messages
// ==========================================

export function getAIErrorMessage(
  error: unknown
): string {
  if (isAIRequestCancelled(error)) {
    return "Request cancelled.";
  }

  if (axios.isAxiosError<AIErrorResponse>(error)) {
    const code = error.response?.data?.code;

    switch (code) {
      case "AUTHENTICATION_REQUIRED":
        return "Please log in to continue.";

      case "INVALID_ID":
        return "The selected audit ID is invalid.";

      case "AUDIT_NOT_FOUND":
        return "The selected audit was not found.";

      case "AUDIT_NOT_READY":
        return "Please complete the website audit first.";

      case "AI_ANALYSIS_NOT_FOUND":
        return "No saved AI analysis is available.";

      case "AI_GENERATION_IN_PROGRESS":
        return "AI analysis is already being generated. Please check again shortly.";

      case "AI_GENERATION_BUSY":
        return "The AI service is busy. Please try again shortly.";

      case "AI_GENERATION_RATE_LIMIT":
        return "Generation limit reached. Please try again later.";

      case "AI_READ_RATE_LIMIT":
        return "Too many requests. Please wait a moment.";

      case "AI_RATE_LIMIT":
        return "The AI provider usage limit has been reached.";

      case "AI_NOT_AVAILABLE":
        return "The AI service is currently unavailable.";

      case "AI_TIMEOUT":
        return "AI processing took too long. Please try again.";

      case "AUDIT_CHANGED":
        return "The audit changed during analysis. Please try again.";

      case "AI_INTERNAL_ERROR":
        return "Unable to process AI analysis. Please try again.";
    }

    if (
      error.code === "ECONNABORTED" ||
      error.code === "ETIMEDOUT"
    ) {
      return "The request timed out. Check for saved analysis before generating again.";
    }

    if (!error.response) {
      return "Unable to connect to the backend server.";
    }

    switch (error.response.status) {
      case 401:
        return "Your session has expired. Please log in again.";

      case 403:
        return "You do not have permission to access this resource.";

      case 404:
        return "The requested resource was not found.";

      case 409:
        return "The request conflicts with the current audit state.";

      case 429:
        return "Too many requests. Please try again later.";

      case 500:
      case 502:
      case 503:
      case 504:
        return "The AI service is temporarily unavailable.";
    }

    return "Unable to complete the AI request.";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected error occurred.";
}

// ==========================================
// AI API Service
// ==========================================

const aiApi = {
  getAIStatus,
  generateAIAnalysis,
  getAIAnalysis,
  getAIInsights,
  getAIStrategy,
  getCompleteAIAnalysis,
  getAIErrorCode,
  isAIAnalysisNotFound,
  isAIRequestCancelled,
  getAIErrorMessage,
};

export default aiApi;