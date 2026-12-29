import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import axios from "axios";

import auditApi from "../api/auditApi";

import type {
  Audit,
  AuditProgress,
  AuditStatus,
} from "../types/audit";

const POLLING_INTERVAL = 2000;
const MAX_POLLING_ERRORS = 3;

export function useAudit() {
  // ========================================
  // State
  // ========================================

  const [auditId, setAuditId] =
    useState<string | null>(null);

  const [status, setStatus] =
    useState<AuditStatus | null>(null);

  const [progress, setProgress] = useState(0);

  const [currentStep, setCurrentStep] =
    useState("");

  const [auditProgress, setAuditProgress] =
    useState<AuditProgress | null>(null);

  const [audit, setAudit] =
    useState<Audit | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [isScanning, setIsScanning] =
    useState(false);

  const [error, setError] = useState("");

  // ========================================
  // References
  // ========================================

  const timerRef =
    useRef<ReturnType<typeof setTimeout> | null>(
      null
    );

  const controllerRef =
    useRef<AbortController | null>(null);

  const mountedRef = useRef(true);

  const busyRef = useRef(false);

  const pollingErrorsRef = useRef(0);

  const operationRef = useRef(0);

  // ========================================
  // Stop polling
  // ========================================

  const stopPolling = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  // ========================================
  // Cleanup
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      operationRef.current += 1;
      busyRef.current = false;

      stopPolling();
    };
  }, [stopPolling]);

  // ========================================
  // Start progress polling
  // ========================================

  const pollAudit = useCallback(
    (id: string, operation: number) => {
      const isCurrent = () =>
        mountedRef.current &&
        operationRef.current === operation;

      const poll = async () => {
        if (!isCurrent()) return;

        const controller = new AbortController();

        controllerRef.current = controller;

        try {
          const response =
            await auditApi.getAuditProgress(
              id,
              controller.signal
            );

          if (!isCurrent()) return;

          const data = response.audit;

          setAuditProgress(data);
          setStatus(data.status);
          setProgress(data.progress);
          setCurrentStep(data.currentStep);

          // Audit finished
          if (data.isFinished) {
            if (
              data.status === "completed" ||
              data.status === "partial"
            ) {
              const report =
                await auditApi.getAuditById(
                  id,
                  controller.signal
                );

              if (!isCurrent()) return;

              setAudit(report.audit);
              setError("");
            } else {
              setError(
                data.errorMessage ||
                  "Website audit did not complete successfully."
              );
            }

            pollingErrorsRef.current = 0;

            setIsScanning(false);
            setLoading(false);

            busyRef.current = false;

            stopPolling();

            return;
          }

          // Continue polling
          pollingErrorsRef.current = 0;
          setError("");

          timerRef.current = setTimeout(
            poll,
            POLLING_INTERVAL
          );
        } catch (err) {
          if (
            !isCurrent() ||
            axios.isCancel(err)
          ) {
            return;
          }

          pollingErrorsRef.current += 1;

          const httpStatus = axios.isAxiosError(err)
            ? err.response?.status
            : undefined;

          const permanentError =
            httpStatus === 400 ||
            httpStatus === 401 ||
            httpStatus === 403 ||
            httpStatus === 404;

          if (
            permanentError ||
            pollingErrorsRef.current >=
              MAX_POLLING_ERRORS
          ) {
            setError(
              auditApi.getAuditErrorMessage(err)
            );

            setIsScanning(false);
            setLoading(false);

            busyRef.current = false;

            stopPolling();

            return;
          }

          // Retry with increasing delay
          timerRef.current = setTimeout(
            poll,
            POLLING_INTERVAL *
              pollingErrorsRef.current
          );
        }
      };

      void poll();
    },
    [stopPolling]
  );

  // ========================================
  // Start new audit
  // ========================================

  const startAudit = useCallback(
    async (url: string): Promise<string | null> => {
      if (busyRef.current) {
        return null;
      }

      const websiteUrl = url.trim();

      if (!websiteUrl) {
        setError("Please enter a website URL.");
        return null;
      }

      stopPolling();

      const operation = ++operationRef.current;

      busyRef.current = true;
      pollingErrorsRef.current = 0;

      setAuditId(null);
      setAudit(null);
      setAuditProgress(null);

      setError("");
      setProgress(0);
      setStatus("pending");

      setCurrentStep("Starting website audit...");

      setLoading(true);
      setIsScanning(true);

      try {
        const response =
          await auditApi.createAudit(websiteUrl);

        if (
          !mountedRef.current ||
          operationRef.current !== operation
        ) {
          return null;
        }

        const id = response.auditId;

        setAuditId(id);
        setStatus(response.audit.status);
        setProgress(response.audit.progress);

        setCurrentStep(
          response.audit.currentStep
        );

        setLoading(false);

        pollAudit(id, operation);

        return id;
      } catch (err) {
        if (
          !mountedRef.current ||
          operationRef.current !== operation
        ) {
          return null;
        }

        // Resume an existing active audit
        if (
          axios.isAxiosError<{
            auditId?: string;
          }>(err) &&
          err.response?.status === 409 &&
          err.response.data?.auditId
        ) {
          const existingId =
            err.response.data.auditId;

          setAuditId(existingId);
          setLoading(false);

          pollAudit(existingId, operation);

          return existingId;
        }

        setError(
          auditApi.getAuditErrorMessage(err)
        );

        setStatus(null);
        setLoading(false);
        setIsScanning(false);

        setCurrentStep(
          "Unable to start website audit."
        );

        busyRef.current = false;

        return null;
      }
    },
    [pollAudit, stopPolling]
  );

  // ========================================
  // Resume audit progress
  // ========================================

  const resumeAudit = useCallback(
    (id: string) => {
      if (!id.trim() || busyRef.current) {
        return;
      }

      stopPolling();

      const operation = ++operationRef.current;

      busyRef.current = true;
      pollingErrorsRef.current = 0;

      setAuditId(id);
      setAudit(null);
      setAuditProgress(null);

      setError("");
      setProgress(0);
      setStatus(null);

      setLoading(false);
      setIsScanning(true);

      setCurrentStep(
        "Checking audit progress..."
      );

      pollAudit(id, operation);
    },
    [pollAudit, stopPolling]
  );

  // ========================================
  // Reset local audit state
  // ========================================

  const resetAudit = useCallback(() => {
    operationRef.current += 1;

    stopPolling();

    busyRef.current = false;
    pollingErrorsRef.current = 0;

    setAuditId(null);
    setAudit(null);
    setAuditProgress(null);

    setStatus(null);
    setProgress(0);
    setCurrentStep("");

    setLoading(false);
    setIsScanning(false);
    setError("");
  }, [stopPolling]);

  // ========================================
  // Derived state
  // ========================================

  const isCompleted =
    status === "completed" ||
    status === "partial";

  const isFailed = status === "failed";

  const isFinished =
    status === "completed" ||
    status === "partial" ||
    status === "failed" ||
    status === "cancelled";

  // ========================================
  // Return hook values
  // ========================================

  return {
    auditId,
    audit,
    auditProgress,

    status,
    progress,
    currentStep,

    loading,
    isScanning,
    isCompleted,
    isFailed,
    isFinished,

    error,

    startAudit,
    resumeAudit,
    resetAudit,
  };
}

export default useAudit;