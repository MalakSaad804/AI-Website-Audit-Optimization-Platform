import axios from "axios";
import backendApi from "./backendApi";

// ==========================================
// Types
// ==========================================

export interface PDFDownloadResult {
  blob: Blob;
  filename: string;
  aiIncluded: boolean;
  fileSize: number;
}

interface ReportErrorResponse {
  success?: boolean;
  message?: string;
  code?: string;
}

// ==========================================
// Validate Audit ID
// ==========================================

const validateAuditId = (auditId: string): void => {
  if (!/^[a-f0-9]{24}$/i.test(auditId)) {
    throw new Error("Invalid audit ID.");
  }
};

// ==========================================
// Extract Safe Filename
// ==========================================

const extractFilename = (
  contentDisposition?: string
): string => {
  const fallback =
    `AuditAI-Report-${new Date()
      .toISOString()
      .split("T")[0]}.pdf`;

  if (!contentDisposition) {
    return fallback;
  }

  const match = contentDisposition.match(
    /filename="?([^";]+)"?/i
  );

  if (!match?.[1]) {
    return fallback;
  }

  const filename = match[1]
    .trim()
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/^[.-]+/, "")
    .slice(0, 150);

  return filename.toLowerCase().endsWith(".pdf")
    ? filename
    : fallback;
};

// ==========================================
// Download Audit PDF
// ==========================================

export const downloadAuditPDF = async (
  auditId: string,
  signal?: AbortSignal
): Promise<PDFDownloadResult> => {
  validateAuditId(auditId);

  const response = await backendApi.get<Blob>(
    `/reports/${auditId}/download`,
    {
      responseType: "blob",

      timeout: 90000,

      signal,

      headers: {
        Accept: "application/pdf",
      },
    }
  );

  const contentType = String(
    response.headers["content-type"] || ""
  ).toLowerCase();

  if (!contentType.includes("application/pdf")) {
    throw new Error(
      "The server did not return a valid PDF report."
    );
  }

  const blob = response.data;

  if (!(blob instanceof Blob) || blob.size === 0) {
    throw new Error("The downloaded report is empty.");
  }

  // Verify PDF signature
  const signature = await blob.slice(0, 5).text();

  if (signature !== "%PDF-") {
    throw new Error(
      "The downloaded file is not a valid PDF."
    );
  }

  return {
    blob,

    filename: extractFilename(
      response.headers["content-disposition"]
    ),

    aiIncluded:
      String(
        response.headers["x-report-ai-included"]
      ).toLowerCase() === "true",

    fileSize: blob.size,
  };
};

// ==========================================
// Save PDF to User Device
// ==========================================

export const savePDFFile = (
  result: PDFDownloadResult
): void => {
  const objectUrl = URL.createObjectURL(result.blob);

  const link = document.createElement("a");

  try {
    link.href = objectUrl;

    link.download = result.filename;

    link.style.display = "none";

    document.body.appendChild(link);

    link.click();
  } finally {
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1000);
  }
};

// ==========================================
// Download and Save PDF
// ==========================================

export const downloadAndSaveAuditPDF = async (
  auditId: string,
  signal?: AbortSignal
): Promise<PDFDownloadResult> => {
  const result = await downloadAuditPDF(
    auditId,
    signal
  );

  if (signal?.aborted) {
    throw new DOMException(
      "Download cancelled.",
      "AbortError"
    );
  }

  savePDFFile(result);

  return result;
};

// ==========================================
// Request Cancellation
// ==========================================

export const isReportRequestCancelled = (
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
// Error Handling
// ==========================================

export const getReportErrorMessage = async (
  error: unknown
): Promise<string> => {
  if (isReportRequestCancelled(error)) {
    return "Download cancelled.";
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    const data = error.response?.data;

    let errorData: ReportErrorResponse | null = null;

    // Axios returns error responses as Blob
    // when responseType is set to blob.
    if (data instanceof Blob) {
      try {
        const text = await data.text();

        errorData = JSON.parse(text);
      } catch {
        errorData = null;
      }
    } else if (
      data &&
      typeof data === "object"
    ) {
      errorData = data;
    }

    if (status === 401) {
      return "Your session has expired. Please login again.";
    }

    if (status === 404) {
      return "Audit report not found.";
    }

    if (status === 409) {
      return (
        errorData?.message ||
        "The report is not ready. Please try again."
      );
    }

    if (status === 429) {
      return (
        errorData?.message ||
        "Too many download requests. Please try again later."
      );
    }

    if (error.code === "ECONNABORTED") {
      return "Report generation timed out. Please try again.";
    }

    if (!error.response) {
      return "Unable to connect to the server.";
    }

    return (
      errorData?.message ||
      "Unable to download the PDF report."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected report download error occurred.";
};

// ==========================================
// Format File Size
// ==========================================

export const formatReportFileSize = (
  bytes: number
): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

// ==========================================
// Default Export
// ==========================================

export default {
  downloadAuditPDF,
  savePDFFile,
  downloadAndSaveAuditPDF,
  isReportRequestCancelled,
  getReportErrorMessage,
  formatReportFileSize,
};