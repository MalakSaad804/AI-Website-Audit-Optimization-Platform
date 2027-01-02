const {
  AIProviderError,
} = require("./aiProviderService");

// ==========================================
// VALIDATION CONFIGURATION
// ==========================================

const MAX_RECOMMENDATIONS = 10;

const PRIORITY_ORDER = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const VALID_CATEGORIES = [
  "seo",
  "performance",
  "accessibility",
  "mobile",
  "security",
  "content",
];

// ==========================================
// VALIDATION ERROR
// ==========================================

const validationError = (message, code) => {
  throw new AIProviderError(
    message,
    code,
    502
  );
};

// ==========================================
// TEXT VALIDATION
// ==========================================

const validateText = (
  value,
  field,
  maxLength = 1000
) => {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    validationError(
      `Invalid AI field: ${field}.`,
      "AI_INVALID_TEXT"
    );
  }

  const text = value.trim();

  if (text.length > maxLength) {
    validationError(
      `AI field exceeds length limit: ${field}.`,
      "AI_TEXT_TOO_LONG"
    );
  }

  // Reject HTML-like tags and code fences.
  // Frontend must still render text safely.

  if (
    /<\/?[a-z][^>]*>/i.test(text) ||
    /```/.test(text)
  ) {
    validationError(
      `Unsupported markup in ${field}.`,
      "AI_UNSAFE_CONTENT"
    );
  }

  return text;
};

// ==========================================
// ACTION STEPS VALIDATION
// ==========================================

const validateActionSteps = (steps) => {
  if (
    !Array.isArray(steps) ||
    steps.length < 1 ||
    steps.length > 6
  ) {
    validationError(
      "Invalid recommendation action steps.",
      "AI_INVALID_ACTION_STEPS"
    );
  }

  return steps.map((step) =>
    validateText(
      step,
      "actionSteps",
      500
    )
  );
};

// ==========================================
// EVIDENCE MAP
// ==========================================

const createEvidenceMap = (evidence) => {
  if (
    !evidence ||
    !Array.isArray(evidence.evidence)
  ) {
    validationError(
      "Audit evidence is unavailable.",
      "AI_INVALID_EVIDENCE"
    );
  }

  const map = new Map();

  for (const item of evidence.evidence) {
    if (
      !item ||
      typeof item.evidenceId !== "string" ||
      !/^E[1-9]\d*$/.test(item.evidenceId) ||
      !VALID_CATEGORIES.includes(
        item.category
      ) ||
      !Object.hasOwn(
        PRIORITY_ORDER,
        item.priority
      ) ||
      !["failed", "warning"].includes(
        item.checkStatus
      ) ||
      map.has(item.evidenceId)
    ) {
      validationError(
        "Invalid audit evidence item.",
        "AI_INVALID_EVIDENCE"
      );
    }

    map.set(item.evidenceId, item);
  }

  return map;
};

// ==========================================
// INDIVIDUAL RECOMMENDATION VALIDATION
// ==========================================

const validateRecommendation = (
  recommendation,
  evidenceMap,
  usedEvidenceIds
) => {
  if (
    !recommendation ||
    typeof recommendation !== "object" ||
    Array.isArray(recommendation)
  ) {
    validationError(
      "Invalid AI recommendation.",
      "AI_INVALID_RECOMMENDATION"
    );
  }

  const evidenceId =
    recommendation.evidenceId;

  if (
    typeof evidenceId !== "string" ||
    !evidenceMap.has(evidenceId)
  ) {
    validationError(
      "AI referenced unknown audit evidence.",
      "AI_UNKNOWN_EVIDENCE"
    );
  }

  if (usedEvidenceIds.has(evidenceId)) {
    validationError(
      "Duplicate evidence ID detected.",
      "AI_DUPLICATE_EVIDENCE"
    );
  }

  const evidence =
    evidenceMap.get(evidenceId);

  // Category must match original evidence.

  if (
    recommendation.category !==
    evidence.category
  ) {
    validationError(
      "AI recommendation category mismatch.",
      "AI_CATEGORY_MISMATCH"
    );
  }

  // Priority must match original evidence.

  if (
    recommendation.priority !==
    evidence.priority
  ) {
    validationError(
      "AI recommendation priority mismatch.",
      "AI_PRIORITY_MISMATCH"
    );
  }

  const validated = {
    evidenceId,

    title: validateText(
      recommendation.title,
      "title",
      200
    ),

    category: evidence.category,

    priority: evidence.priority,

    evidenceStatus: evidence.checkStatus,

    explanation: validateText(
      recommendation.explanation,
      "explanation",
      1500
    ),

    actionSteps: validateActionSteps(
      recommendation.actionSteps
    ),

    expectedBenefit: validateText(
      recommendation.expectedBenefit,
      "expectedBenefit",
      500
    ),

    verification: validateText(
      recommendation.verification,
      "verification",
      1000
    ),

    source: "generative_ai",
  };

  usedEvidenceIds.add(evidenceId);

  return validated;
};

// ==========================================
// LIMITATIONS VALIDATION
// ==========================================

const validateLimitations = (
  limitations,
  evidence
) => {
  if (
    !Array.isArray(limitations) ||
    limitations.length > 20
  ) {
    validationError(
      "Invalid AI audit limitations.",
      "AI_INVALID_LIMITATIONS"
    );
  }

  const validated = limitations.map(
    (item) =>
      validateText(
        item,
        "limitation",
        500
      )
  );

  // Always include authoritative limitations.

  const required = [
    "Audit coverage refers to evaluated checks, not website pages.",

    "Scores describe evaluated checks only.",

    "A high score does not prove complete compliance.",

    "AI recommendations do not independently verify new technical findings.",
  ];

  if (evidence.auditStatus === "partial") {
    required.push(
      "The audit is partial and is not a comprehensive website assessment."
    );
  }

  return Array.from(
    new Set([
      ...required,
      ...validated,
    ])
  );
};

// ==========================================
// MAIN RESPONSE VALIDATION
// ==========================================

const validateAIRecommendations = (
  data,
  evidence
) => {
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    validationError(
      "Invalid AI response.",
      "AI_INVALID_STRUCTURE"
    );
  }

  const evidenceMap =
    createEvidenceMap(evidence);

  const recommendationLimit = Math.min(
    evidenceMap.size,
    MAX_RECOMMENDATIONS
  );

  if (
    !Array.isArray(data.recommendations) ||
    data.recommendations.length >
      recommendationLimit
  ) {
    validationError(
      "AI recommendation limit exceeded.",
      "AI_RECOMMENDATION_LIMIT"
    );
  }

  if (
    evidenceMap.size > 0 &&
    data.recommendations.length === 0
  ) {
    validationError(
      "AI did not return recommendations.",
      "AI_MISSING_RECOMMENDATIONS"
    );
  }

  const usedEvidenceIds = new Set();

  const recommendations =
    data.recommendations.map(
      (recommendation) =>
        validateRecommendation(
          recommendation,
          evidenceMap,
          usedEvidenceIds
        )
    );

  // Sort recommendations by priority.

  recommendations.sort(
    (a, b) =>
      PRIORITY_ORDER[a.priority] -
      PRIORITY_ORDER[b.priority]
  );

  return {
    executiveSummary: validateText(
      data.executiveSummary,
      "executiveSummary",
      2500
    ),

    recommendations,

    limitations: validateLimitations(
      data.limitations,
      evidence
    ),

    validation: {
      passed: true,

      evidenceCount: evidenceMap.size,

      recommendationCount:
        recommendations.length,

      recommendationLimit,

      uniqueEvidenceIds:
        usedEvidenceIds.size,

      validatedAt:
        new Date().toISOString(),
    },
  };
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  validateAIRecommendations,
  validateRecommendation,
  validateText,
};