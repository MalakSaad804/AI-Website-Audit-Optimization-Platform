import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import aiApi from "../api/aiApi";

import type {
  AIStatusResponse,
  AIGenerationResponse,
  AIAssistantData,
  AIRequestStatus,
} from "../types/ai";

// ==========================================
// Convert API Response
// ==========================================

function prepareAssistantData(
  response: AIGenerationResponse
): AIAssistantData {
  return {
    analysis: response.analysis,
    insights: response.insights,
    strategy: response.strategy,
    cached: response.cached,
    generatedAt: response.generatedAt,
    expiresAt: response.expiresAt,
  };
}

// ==========================================
// Custom AI Assistant Hook
// ==========================================

export function useAI() {

  // ========================================
  // State Management
  // ========================================

  const [selectedAuditId, setSelectedAuditId] =
    useState<string>("");

  const [data, setData] =
    useState<AIAssistantData | null>(null);

  const [providerStatus, setProviderStatus] =
    useState<AIStatusResponse | null>(null);

  const [status, setStatus] =
    useState<AIRequestStatus>("idle");

  const [error, setError] =
    useState<string>("");

  const [errorCode, setErrorCode] =
    useState<string | undefined>();

  const [providerError, setProviderError] =
    useState<string>("");

  const [providerLoading, setProviderLoading] =
    useState<boolean>(false);

  const [cacheAvailable, setCacheAvailable] =
    useState<boolean>(false);

  // ========================================
  // Request References
  // ========================================

  const requestRef =
    useRef<AbortController | null>(null);

  const providerRequestRef =
    useRef<AbortController | null>(null);

  const requestIdRef = useRef(0);

  const selectedAuditRef = useRef("");

  const generatingRef = useRef(false);

  // ========================================
  // Cancel Active Analysis Request
  // ========================================

  const cancelActiveRequest = useCallback(() => {

    requestIdRef.current += 1;

    requestRef.current?.abort();

    requestRef.current = null;

    generatingRef.current = false;

  }, []);

  // ========================================
  // Load AI Provider Status
  // ========================================

  const loadProviderStatus = useCallback(async () => {

    providerRequestRef.current?.abort();

    const controller = new AbortController();

    providerRequestRef.current = controller;

    setProviderLoading(true);
    setProviderError("");

    try {

      const response = await aiApi.getAIStatus(
        controller.signal
      );

      if (controller.signal.aborted) return;

      setProviderStatus(response);

    } catch (err) {

      if (
        controller.signal.aborted ||
        aiApi.isAIRequestCancelled(err)
      ) {
        return;
      }

      setProviderStatus(null);

      setProviderError(
        aiApi.getAIErrorMessage(err)
      );

    } finally {

      if (
        providerRequestRef.current === controller &&
        !controller.signal.aborted
      ) {
        setProviderLoading(false);
        providerRequestRef.current = null;
      }

    }

  }, []);

  // ========================================
  // Load Cached AI Analysis
  // ========================================

  const loadCachedAnalysis = useCallback(
    async (auditId: string): Promise<boolean> => {

      if (
        !auditId ||
        selectedAuditRef.current !== auditId ||
        generatingRef.current
      ) {
        return false;
      }

      cancelActiveRequest();

      const controller = new AbortController();

      requestRef.current = controller;

      const requestId = requestIdRef.current;

      setStatus("loading");
      setError("");
      setErrorCode(undefined);
      setData(null);
      setCacheAvailable(false);

      try {

        const response =
          await aiApi.getCompleteAIAnalysis(
            auditId,
            controller.signal
          );

        if (
          controller.signal.aborted ||
          requestId !== requestIdRef.current
        ) {
          return false;
        }

        setData(
          prepareAssistantData(response)
        );

        setCacheAvailable(true);
        setStatus("success");

        return true;

      } catch (err) {

        if (
          controller.signal.aborted ||
          requestId !== requestIdRef.current ||
          aiApi.isAIRequestCancelled(err)
        ) {
          return false;
        }

        // Missing cache is a normal state.

        if (aiApi.isAIAnalysisNotFound(err)) {

          setData(null);
          setCacheAvailable(false);
          setStatus("idle");

          return false;

        }

        setError(
          aiApi.getAIErrorMessage(err)
        );

        setErrorCode(
          aiApi.getAIErrorCode(err)
        );

        setStatus("error");

        return false;

      } finally {

        if (requestRef.current === controller) {
          requestRef.current = null;
        }

      }

    },
    [cancelActiveRequest]
  );

  // ========================================
  // Select Website Audit
  // ========================================

  const selectAudit = useCallback(
    async (auditId: string): Promise<boolean> => {

      cancelActiveRequest();

      selectedAuditRef.current = auditId;

      setSelectedAuditId(auditId);

      setData(null);
      setError("");
      setErrorCode(undefined);
      setCacheAvailable(false);
      setStatus("idle");

      if (!auditId) {
        return false;
      }

      return loadCachedAnalysis(auditId);

    },
    [cancelActiveRequest, loadCachedAnalysis]
  );

  // ========================================
  // Generate AI Analysis
  // ========================================

  const generateAnalysis = useCallback(
    async (): Promise<boolean> => {

      const auditId = selectedAuditRef.current;

      if (!auditId) {

        setError("Please select a website audit.");
        setStatus("error");

        return false;

      }

      // Prevent duplicate generation requests.

      if (generatingRef.current) {
        return false;
      }

      cancelActiveRequest();

      generatingRef.current = true;

      const controller = new AbortController();

      requestRef.current = controller;

      const requestId = requestIdRef.current;

      setStatus("generating");
      setError("");
      setErrorCode(undefined);

      try {

        const response =
          await aiApi.generateAIAnalysis(
            auditId,
            controller.signal
          );

        if (
          controller.signal.aborted ||
          requestId !== requestIdRef.current
        ) {
          return false;
        }

        setData(
          prepareAssistantData(response)
        );

        setCacheAvailable(true);
        setStatus("success");

        return true;

      } catch (err) {

        if (
          controller.signal.aborted ||
          requestId !== requestIdRef.current ||
          aiApi.isAIRequestCancelled(err)
        ) {
          return false;
        }

        setError(
          aiApi.getAIErrorMessage(err)
        );

        setErrorCode(
          aiApi.getAIErrorCode(err)
        );

        setStatus("error");

        return false;

      } finally {

        if (requestId === requestIdRef.current) {

          generatingRef.current = false;

          if (requestRef.current === controller) {
            requestRef.current = null;
          }

        }

      }

    },
    [cancelActiveRequest]
  );

  // ========================================
  // Refresh Saved Analysis
  // ========================================

  const refreshAnalysis = useCallback(
    async (): Promise<boolean> => {

      const auditId = selectedAuditRef.current;

      if (!auditId || generatingRef.current) {
        return false;
      }

      return loadCachedAnalysis(auditId);

    },
    [loadCachedAnalysis]
  );

  // ========================================
  // Cancel Frontend Request
  // ========================================

  const cancelRequest = useCallback(() => {

    cancelActiveRequest();

    setError("");
    setErrorCode(undefined);

    setStatus(data ? "success" : "idle");

  }, [cancelActiveRequest, data]);

  // ========================================
  // Reset AI Assistant
  // ========================================

  const reset = useCallback(() => {

    cancelActiveRequest();

    selectedAuditRef.current = "";

    setSelectedAuditId("");
    setData(null);
    setError("");
    setErrorCode(undefined);
    setCacheAvailable(false);
    setStatus("idle");

  }, [cancelActiveRequest]);

  // ========================================
  // Load Provider on Mount
  // ========================================

  useEffect(() => {

    void loadProviderStatus();

    return () => {

      cancelActiveRequest();

      providerRequestRef.current?.abort();

      providerRequestRef.current = null;

    };

  }, [loadProviderStatus, cancelActiveRequest]);

  // ========================================
  // Derived State
  // ========================================

  const isLoading = status === "loading";

  const isGenerating = status === "generating";

  const isBusy = isLoading || isGenerating;

  const hasAnalysis = data !== null;

  const isAIConfigured =
    providerStatus?.provider.configured === true;

  const isFallbackEnabled =
    providerStatus?.provider.fallbackEnabled === true;

  const isAIAvailable =
    isAIConfigured || isFallbackEnabled;

  const isCacheExpired = data
    ? new Date(data.expiresAt).getTime() <= Date.now()
    : false;

  const canGenerate =
    Boolean(selectedAuditId) &&
    !isBusy &&
    isAIAvailable;

  // ========================================
  // Public Hook API
  // ========================================

  return {

    // State

    selectedAuditId,
    data,
    providerStatus,
    status,
    error,
    errorCode,
    providerError,
    providerLoading,
    cacheAvailable,

    // Analysis Results

    analysis: data?.analysis ?? null,

    insights: data?.insights ?? null,

    strategy: data?.strategy ?? null,

    generatedAt: data?.generatedAt ?? null,

    expiresAt: data?.expiresAt ?? null,

    // Derived State

    isLoading,
    isGenerating,
    isBusy,
    hasAnalysis,
    isAIConfigured,
    isFallbackEnabled,
    isAIAvailable,
    isCacheExpired,
    canGenerate,

    // Actions

    selectAudit,
    generateAnalysis,
    refreshAnalysis,
    loadProviderStatus,
    cancelRequest,
    reset,

  };

}

export default useAI;