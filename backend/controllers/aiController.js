const {
  getAIProviderStatus,
  AIProviderError,
} = require("../services/aiProviderService");

const {
  AICacheError,
  getCacheStatus,
  getOwnedAudit,
  getCachedAnalysis,
  getOrGenerateAnalysis,
} = require("../services/aiCacheService");

const {
  generateAuditInsights,
} = require("../services/aiInsightsService");

// ==========================================
// AUTHENTICATION HELPER
// ==========================================

const getAuthenticatedUserId = (req) => {
  const userId = req.user?._id;

  if (!userId) {
    throw new AICacheError(
      "Authentication required.",
      "AUTHENTICATION_REQUIRED",
      401
    );
  }

  return userId;
};

// ==========================================
// RESPONSE HEADERS
// ==========================================

const setResponseHeaders = (res) => {
  res.setHeader(
    "Cache-Control",
    "no-store"
  );
};

// ==========================================
// CENTRAL ERROR HANDLER
// ==========================================

const handleAIControllerError = (
  error,
  res
) => {
  setResponseHeaders(res);

  if (
    error instanceof AICacheError ||
    error instanceof AIProviderError
  ) {
    const statusCode =
      Number.isInteger(error.statusCode) &&
      error.statusCode >= 400 &&
      error.statusCode <= 599
        ? error.statusCode
        : 500;

    if (statusCode === 429) {
      res.setHeader(
        "Retry-After",
        "30"
      );
    }

    return res.status(statusCode).json({
      success: false,

      message: error.message,

      code: error.code,
    });
  }

  // Do not expose credentials, stack traces
  // or raw external provider errors.

  console.error(
    "[AI Controller] Unexpected internal error"
  );

  return res.status(500).json({
    success: false,

    message:
      "Unable to process AI analysis. Please try again.",

    code: "AI_INTERNAL_ERROR",
  });
};

// ==========================================
// CACHE NOT FOUND RESPONSE
// ==========================================

const sendMissingAnalysis = (res) => {
  return res.status(404).json({
    success: false,

    message:
      "No valid AI analysis found. Generate an analysis first.",

    code: "AI_ANALYSIS_NOT_FOUND",
  });
};

// ==========================================
// GET AI PROVIDER STATUS
// GET /api/ai/status
// ==========================================

const getAIStatus = async (req, res) => {
  try {
    getAuthenticatedUserId(req);

    setResponseHeaders(res);

    const provider =
      getAIProviderStatus();

    const cache =
      getCacheStatus();

    return res.status(200).json({
      success: true,

      provider: {
        enabled: provider.enabled,

        configured: provider.configured,

        provider: provider.provider,

        model: provider.model,

        fallbackEnabled:
          provider.fallbackEnabled,
      },

      cache: {
        version: cache.version,

        storage: cache.storage,

        ttlHours: cache.ttlHours,

        fallbackTtlMinutes:
          cache.fallbackTtlMinutes,
      },

      features: {
        recommendations: true,

        intelligentInsights: true,

        optimizationStrategy: true,

        caching: true,
      },
    });

  } catch (error) {
    return handleAIControllerError(
      error,
      res
    );
  }
};

// ==========================================
// GENERATE AI ANALYSIS
// POST /api/ai/:auditId/generate
// ==========================================

const generateAIAnalysis = async (
  req,
  res
) => {
  try {
    const userId =
      getAuthenticatedUserId(req);

    const { auditId } = req.params;

    setResponseHeaders(res);

    const result =
      await getOrGenerateAnalysis(
        userId,
        auditId
      );

    return res.status(200).json({
      ...result,

      message: result.cached
        ? "Saved AI analysis retrieved successfully."
        : "AI analysis generated successfully.",
    });

  } catch (error) {
    return handleAIControllerError(
      error,
      res
    );
  }
};

// ==========================================
// GET SAVED AI ANALYSIS
// GET /api/ai/:auditId/analysis
// ==========================================

const getAIAnalysis = async (
  req,
  res
) => {
  try {
    const userId =
      getAuthenticatedUserId(req);

    const { auditId } = req.params;

    setResponseHeaders(res);

    const result =
      await getCachedAnalysis(
        userId,
        auditId
      );

    if (!result) {
      return sendMissingAnalysis(res);
    }

    return res.status(200).json({
      success: true,

      cached: true,

      auditId: result.auditId,

      source: result.source,

      provider: result.provider,

      model: result.model,

      fallbackUsed:
        result.fallbackUsed,

      fallbackReason:
        result.fallbackReason,

      analysis: result.analysis,

      usage: result.usage,

      generatedAt: result.generatedAt,

      expiresAt: result.expiresAt,

      cache: result.cache,
    });

  } catch (error) {
    return handleAIControllerError(
      error,
      res
    );
  }
};

// ==========================================
// GET INTELLIGENT INSIGHTS
// GET /api/ai/:auditId/insights
// ==========================================

const getAIInsights = async (
  req,
  res
) => {
  try {
    const userId =
      getAuthenticatedUserId(req);

    const { auditId } = req.params;

    setResponseHeaders(res);

    const cached =
      await getCachedAnalysis(
        userId,
        auditId
      );

    if (cached) {
      return res.status(200).json({
        success: true,

        cached: true,

        auditId: cached.auditId,

        source:
          "rule_based_insights",

        insights: cached.insights,

        generatedAt:
          cached.insights.generatedAt,
      });
    }

    // Insights can be generated locally
    // without calling Gemini.

    const audit = await getOwnedAudit(
      userId,
      auditId
    );

    const insights =
      generateAuditInsights(audit);

    return res.status(200).json({
      success: true,

      cached: false,

      auditId: String(auditId),

      source: "rule_based_insights",

      insights,

      generatedAt:
        insights.generatedAt,
    });

  } catch (error) {
    return handleAIControllerError(
      error,
      res
    );
  }
};

// ==========================================
// GET OPTIMIZATION STRATEGY
// GET /api/ai/:auditId/strategy
// ==========================================

const getAIStrategy = async (
  req,
  res
) => {
  try {
    const userId =
      getAuthenticatedUserId(req);

    const { auditId } = req.params;

    setResponseHeaders(res);

    const result =
      await getCachedAnalysis(
        userId,
        auditId
      );

    if (!result) {
      return sendMissingAnalysis(res);
    }

    return res.status(200).json({
      success: true,

      cached: true,

      auditId: result.auditId,

      source: result.strategy.source,

      recommendationSource:
        result.source,

      provider: result.provider,

      model: result.model,

      fallbackUsed:
        result.fallbackUsed,

      fallbackReason:
        result.fallbackReason,

      strategy: result.strategy,

      generatedAt: result.generatedAt,

      expiresAt: result.expiresAt,
    });

  } catch (error) {
    return handleAIControllerError(
      error,
      res
    );
  }
};

// ==========================================
// EXPORT CONTROLLER FUNCTIONS
// ==========================================

module.exports = {
  getAIStatus,
  generateAIAnalysis,
  getAIAnalysis,
  getAIInsights,
  getAIStrategy,
};