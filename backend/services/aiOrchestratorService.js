const {
  getAIProviderStatus,
  isAIAvailable,
  AIProviderError,
} = require("./aiProviderService");

const {
  generateStructuredAIResponse,
} = require("./aiJsonService");

const {
  validateAIRecommendations,
} = require("./aiRecommendationValidator");

const {
  generateFallbackAnalysis,
} = require("./aiFallbackService");

const {
  validateAudit,
} = require("./aiEvidenceService");

// ==========================================
// FALLBACK ERROR CONFIGURATION
// ==========================================

const FALLBACK_ERROR_CODES = new Set([
  "AI_NOT_AVAILABLE",
  "AI_TIMEOUT",
  "AI_RATE_LIMIT",
  "AI_AUTH_ERROR",
  "AI_MODEL_NOT_FOUND",
  "AI_INVALID_REQUEST",
  "AI_PROVIDER_ERROR",
  "AI_PROMPT_BLOCKED",
  "AI_INCOMPLETE_RESPONSE",
  "AI_EMPTY_RESPONSE",
  "AI_EMPTY_JSON",
  "AI_JSON_TOO_LARGE",
  "AI_INVALID_JSON",
  "AI_INVALID_JSON_OBJECT",
  "AI_INVALID_STRUCTURE",
  "AI_INVALID_SUMMARY",
  "AI_INVALID_RECOMMENDATIONS",
  "AI_INVALID_LIMITATIONS",
  "AI_INVALID_TEXT",
  "AI_TEXT_TOO_LONG",
  "AI_UNSAFE_CONTENT",
  "AI_INVALID_ACTION_STEPS",
  "AI_INVALID_RECOMMENDATION",
  "AI_UNKNOWN_EVIDENCE",
  "AI_DUPLICATE_EVIDENCE",
  "AI_CATEGORY_MISMATCH",
  "AI_PRIORITY_MISMATCH",
  "AI_RECOMMENDATION_LIMIT",
  "AI_MISSING_RECOMMENDATIONS",
]);

// ==========================================
// FALLBACK ELIGIBILITY
// ==========================================

const canUseFallback = (error) => {
  return (
    error instanceof AIProviderError &&
    FALLBACK_ERROR_CODES.has(error.code)
  );
};

// ==========================================
// FALLBACK RESPONSE
// ==========================================

const createFallbackResponse = (
  audit,
  reason,
  startTime,
  aiAttempted = false
) => {
  const fallback =
    generateFallbackAnalysis(audit, {
      reason,
    });

  return {
    ...fallback,

    fallbackUsed: true,

    aiAttempted,

    metadata: {
      fallbackReason: reason,

      providerDuration: fallback.duration,

      totalDuration: Date.now() - startTime,

      validationPassed: null,

      aiUsageKnown: !aiAttempted,
    },
  };
};

// ==========================================
// GENERATIVE AI RESPONSE
// ==========================================

const createAIResponse = (
  response,
  validated,
  startTime
) => {
  return {
    success: true,

    source: "generative_ai",

    provider: response.provider,

    model: response.model,

    fallbackUsed: false,

    fallbackReason: null,

    aiAttempted: true,

    executiveSummary:
      validated.executiveSummary,

    recommendations:
      validated.recommendations,

    totalRecommendations:
      validated.recommendations.length,

    limitations:
      validated.limitations,

    validation:
      validated.validation,

    promptVersion:
      response.promptVersion,

    metadata: {
      ...response.metadata,

      validationPassed: true,

      aiUsageKnown: true,

      totalDuration:
        Date.now() - startTime,
    },

    usage: response.usage,

    generatedAt: response.generatedAt,
  };
};

// ==========================================
// MAIN AI ORCHESTRATOR
// ==========================================

const generateIntelligentAnalysis = async (
  audit
) => {
  const startTime = Date.now();

  // Reject invalid audit data before
  // attempting any external API request.

  validateAudit(audit);

  const config = getAIProviderStatus();

  // ========================================
  // CASE 1: AI DISABLED OR UNAVAILABLE
  // ========================================

  if (!isAIAvailable()) {
    if (!config.fallbackEnabled) {
      throw new AIProviderError(
        "AI is unavailable and fallback is disabled.",
        "AI_NOT_AVAILABLE",
        503
      );
    }

    return createFallbackResponse(
      audit,
      "AI_NOT_AVAILABLE",
      startTime,
      false
    );
  }

  // ========================================
  // CASE 2: GENERATIVE AI
  // ========================================

  try {
    const response =
      await generateStructuredAIResponse(
        audit
      );

    const validated =
      validateAIRecommendations(
        response.data,
        response.evidence
      );

    return createAIResponse(
      response,
      validated,
      startTime
    );

  } catch (error) {

    // ======================================
    // CASE 3: AUTOMATIC FALLBACK
    // ======================================

    if (
      !config.fallbackEnabled ||
      !canUseFallback(error)
    ) {
      throw error;
    }

    const result = createFallbackResponse(
      audit,
      error.code,
      startTime,
      true
    );

    // An unsuccessful AI request may still
    // consume tokens. Do not report zero
    // total request usage as a certainty.

    result.usage = {
      inputTokens: null,
      outputTokens: null,
      totalTokens: null,
    };

    return result;
  }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  generateIntelligentAnalysis,
  canUseFallback,
};