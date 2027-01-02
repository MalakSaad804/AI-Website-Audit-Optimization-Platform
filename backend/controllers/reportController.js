const {
  generatePDFReport,
} = require("../services/pdfReportService");

const {
  AICacheError,
  getOwnedAudit,
  getCachedAnalysis,
  generateAuditFingerprint,
} = require("../services/aiCacheService");

// Maximum simultaneous PDF generations
const MAX_CONCURRENT_REPORTS = 2;

// Track active PDF generation requests
const activeReports = new Set();

// Generate a safe PDF filename
const createReportFilename = (audit) => {
  const domain = String(
    audit.domain || "website"
  )
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 80);

  const date = new Date()
    .toISOString()
    .split("T")[0];

  return `AuditAI-${domain || "website"}-${date}.pdf`;
};

// Send standardized error response
const sendReportError = (
  res,
  statusCode,
  message,
  code
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    code,
  });
};

// Download website audit PDF
const downloadAuditReport = async (
  req,
  res
) => {
  res.setHeader(
    "Cache-Control",
    "private, no-store"
  );

  let generationKey = null;
  let lockAcquired = false;

  try {
    // Verify authenticated user
    const userId = req.user?._id;

    if (!userId) {
      return sendReportError(
        res,
        401,
        "Authentication is required.",
        "UNAUTHORIZED"
      );
    }

    const { auditId } = req.params;

    // Verify ownership and audit status
    const audit = await getOwnedAudit(
      userId,
      auditId
    );

    const originalFingerprint =
      generateAuditFingerprint(audit);

    generationKey =
      `${String(userId)}:${String(auditId)}`;

    // Prevent duplicate PDF requests
    if (activeReports.has(generationKey)) {
      return sendReportError(
        res,
        409,
        "A report is already being generated.",
        "REPORT_GENERATION_IN_PROGRESS"
      );
    }

    // Protect server resources
    if (
      activeReports.size >=
      MAX_CONCURRENT_REPORTS
    ) {
      res.setHeader("Retry-After", "10");

      return sendReportError(
        res,
        429,
        "Report generation is busy. Please try again shortly.",
        "REPORT_GENERATION_BUSY"
      );
    }

    activeReports.add(generationKey);

    lockAcquired = true;

    // Retrieve existing valid AI analysis.
    // No new Gemini API request.
    const cachedAnalysis =
      await getCachedAnalysis(
        userId,
        auditId
      );

    // Verify audit has not changed
    const currentAudit =
      await getOwnedAudit(
        userId,
        auditId
      );

    if (
      generateAuditFingerprint(currentAudit) !==
      originalFingerprint
    ) {
      return sendReportError(
        res,
        409,
        "Audit data changed. Please try again.",
        "AUDIT_CHANGED"
      );
    }

    // Prepare optional AI data
    const analysis =
      cachedAnalysis?.analysis || null;

    const strategy =
      cachedAnalysis?.strategy || null;

    // Generate complete professional PDF
    const pdfBuffer =
      await generatePDFReport(
        currentAudit,
        {
          analysis,
          strategy,

          includeDetailedFindings: true,

          includeRecommendations: true,

          includeRoadmap: true,
        }
      );

    // Recheck ownership and audit state
    // before sending the generated report.
    const finalAudit =
      await getOwnedAudit(
        userId,
        auditId
      );

    if (
      generateAuditFingerprint(finalAudit) !==
      originalFingerprint
    ) {
      return sendReportError(
        res,
        409,
        "Audit data changed during report generation.",
        "AUDIT_CHANGED"
      );
    }

    // Stop if the client disconnected
    if (res.destroyed) {
      return;
    }

    // Create safe download filename
    const filename =
      createReportFilename(finalAudit);

    // Set PDF download headers
    res.setHeader(
      "Content-Type",
      "application/pdf"
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    );

    res.setHeader(
      "Content-Length",
      pdfBuffer.length
    );

    res.setHeader(
      "X-Content-Type-Options",
      "nosniff"
    );

    res.setHeader(
      "X-Report-AI-Included",
      String(Boolean(analysis))
    );

    // Send generated PDF
    return res.status(200).send(
      pdfBuffer
    );
  } catch (error) {
    if (
      res.headersSent ||
      res.destroyed
    ) {
      return;
    }

    // Handle known cache and audit errors
    if (error instanceof AICacheError) {
      const messages = {
        INVALID_ID:
          "Invalid audit ID.",

        AUDIT_NOT_FOUND:
          "Audit not found.",

        AUDIT_NOT_READY:
          "Only completed or partial audits can generate reports.",

        AUDIT_CHANGED:
          "Audit data changed. Please try again.",
      };

      if (messages[error.code]) {
        return sendReportError(
          res,
          error.statusCode,
          messages[error.code],
          error.code
        );
      }
    }

    // Log unexpected errors on the server
    console.error(
      "[PDF Report Error]",
      error.name,
      error.message
    );

    return sendReportError(
      res,
      500,
      "Unable to generate the PDF report. Please try again.",
      "REPORT_GENERATION_FAILED"
    );
  } finally {
    // Always release the generation lock
    if (
      lockAcquired &&
      generationKey
    ) {
      activeReports.delete(
        generationKey
      );
    }
  }
};

module.exports = {
  createReportFilename,
  downloadAuditReport,
};