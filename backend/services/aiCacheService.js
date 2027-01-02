const crypto = require("node:crypto");
const mongoose = require("mongoose");

const Audit = require("../models/Audit");
const AIAnalysis = require("../models/AIAnalysis");

const {
  validateAudit,
} = require("./aiEvidenceService");

const {
  generateAuditRecommendations,
} = require("./aiRecommendationService");

const {
  generateAuditInsights,
} = require("./aiInsightsService");

const {
  buildOptimizationStrategy,
} = require("./aiStrategyService");

// ==========================================
// CONFIGURATION
// ==========================================

const CACHE_VERSION = "1.1";

const activeGenerations = new Map();

const CATEGORIES = [
  "seo",
  "performance",
  "accessibility",
  "mobile",
  "security",
  "content",
];

// ==========================================
// CACHE ERROR CLASS
// ==========================================

class AICacheError extends Error {
  constructor(message, code, statusCode = 500) {
    super(message);

    this.name = "AICacheError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

// ==========================================
// CACHE SETTINGS
// ==========================================

const getPositiveInteger = (
  value,
  defaultValue,
  maximum
) => {
  const number = Number(value);

  return Number.isInteger(number) &&
    number > 0
    ? Math.min(number, maximum)
    : defaultValue;
};

const getCacheConfig = () => ({
  version: CACHE_VERSION,

  ttlHours: getPositiveInteger(
    process.env.AI_CACHE_TTL_HOURS,
    24,
    168
  ),

  fallbackTtlMinutes: getPositiveInteger(
    process.env.AI_FALLBACK_CACHE_TTL_MINUTES,
    15,
    1440
  ),

  maxConcurrentGenerations:
    getPositiveInteger(
      process.env.AI_MAX_CONCURRENT_GENERATIONS,
      2,
      10
    ),
});

// ==========================================
// STABLE JSON SERIALIZATION
// ==========================================

const stableSerialize = (value) => {
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map(stableSerialize);
  }

  if (
    value !== null &&
    typeof value === "object"
  ) {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [
          key,
          stableSerialize(value[key]),
        ])
    );
  }

  return value;
};

// ==========================================
// AUDIT FINGERPRINT
// ==========================================

const generateAuditFingerprint = (audit) => {
  validateAudit(audit);

  const fingerprintData = {
    version: CACHE_VERSION,

    status: audit.status,

    overallScore: audit.overallScore,

    checkStatistics:
      audit.checkStatistics || {},

    issueSummary:
      audit.issueSummary || {},

    categories: CATEGORIES.map(
      (category) => {
        const data = audit[category] || {};

        return {
          category,

          score: data.score ?? null,

          status: data.status || "pending",

          checks: Array.isArray(data.checks)
            ? data.checks.map((check) => ({
                name: check.name,

                status: check.status,

                severity: check.severity,

                message: check.message,

                recommendation:
                  check.recommendation,
              }))
            : [],
        };
      }
    ),
  };

  return crypto
    .createHash("sha256")
    .update(
      JSON.stringify(
        stableSerialize(fingerprintData)
      )
    )
    .digest("hex");
};

// ==========================================
// CACHE EXPIRATION
// ==========================================

const calculateExpiration = (
  source,
  now = Date.now()
) => {
  const config = getCacheConfig();

  const ttl =
    source === "rule_based"
      ? config.fallbackTtlMinutes *
        60 *
        1000
      : config.ttlHours *
        60 *
        60 *
        1000;

  return new Date(now + ttl);
};

// ==========================================
// AUDIT OWNERSHIP VALIDATION
// ==========================================

const getOwnedAudit = async (
  userId,
  auditId
) => {
  if (
    !mongoose.isObjectIdOrHexString(userId) ||
    !mongoose.isObjectIdOrHexString(auditId)
  ) {
    throw new AICacheError(
      "Invalid user or audit ID.",
      "INVALID_ID",
      400
    );
  }

  const audit = await Audit.findOne({
    _id: auditId,
    user: userId,
  }).lean();

  if (!audit) {
    throw new AICacheError(
      "Audit not found.",
      "AUDIT_NOT_FOUND",
      404
    );
  }

  try {
    validateAudit(audit);
  } catch {
    throw new AICacheError(
      "Only evaluated audits can generate AI analysis.",
      "AUDIT_NOT_READY",
      409
    );
  }

  return audit;
};

// ==========================================
// FIND VALID CACHE
// ==========================================

const findValidCache = async (
  userId,
  auditId,
  fingerprint
) => {
  return AIAnalysis.findOne({
    user: userId,

    audit: auditId,

    version: CACHE_VERSION,

    auditFingerprint: fingerprint,

    expiresAt: {
      $gt: new Date(),
    },
  }).lean();
};

// ==========================================
// FORMAT CACHE RESPONSE
// ==========================================

const formatCacheResponse = (
  record,
  cached
) => ({
  success: true,

  cached,

  auditId: String(record.audit),

  source: record.source,

  provider: record.provider,

  model: record.model || null,

  fallbackUsed: record.fallbackUsed,

  fallbackReason:
    record.fallbackReason || null,

  analysis: record.analysis,

  insights: record.insights,

  strategy: record.strategy,

  usage: record.usage,

  generatedAt: record.generatedAt,

  expiresAt: record.expiresAt,

  cache: {
    version: record.version,

    hit: cached,

    generationDuration:
      record.generationDuration,
  },
});

// ==========================================
// GET EXISTING CACHED ANALYSIS
// ==========================================

const getCachedAnalysis = async (
  userId,
  auditId
) => {
  const audit = await getOwnedAudit(
    userId,
    auditId
  );

  const fingerprint =
    generateAuditFingerprint(audit);

  const cached = await findValidCache(
    userId,
    auditId,
    fingerprint
  );

  return cached
    ? formatCacheResponse(cached, true)
    : null;
};

// ==========================================
// GENERATE AND STORE ANALYSIS
// ==========================================

const generateAndStoreAnalysis = async (
  userId,
  auditId,
  audit,
  fingerprint
) => {
  const startTime = Date.now();

  // One recommendation generation request.

  const analysis =
    await generateAuditRecommendations(audit);

  // Local insights. No external API request.

  const insights =
    generateAuditInsights(audit);

  // Reuse existing recommendation analysis.

  const strategy =
    buildOptimizationStrategy(
      audit,
      analysis
    );

  // Verify that the audit still exists
  // and has not changed during generation.

  const currentAudit = await getOwnedAudit(
    userId,
    auditId
  );

  if (
    generateAuditFingerprint(currentAudit) !==
    fingerprint
  ) {
    throw new AICacheError(
      "Audit data changed during generation. Please try again.",
      "AUDIT_CHANGED",
      409
    );
  }

  const generatedAt = new Date();

  const expiresAt = calculateExpiration(
    analysis.source,
    generatedAt.getTime()
  );

  const payload = {
    version: CACHE_VERSION,

    auditFingerprint: fingerprint,

    source: analysis.source,

    provider: analysis.provider,

    model: analysis.model || null,

    fallbackUsed: analysis.fallbackUsed,

    fallbackReason:
      analysis.fallbackReason || null,

    overallScore: analysis.overallScore,

    coverage: analysis.coverage,

    auditStatus: analysis.auditStatus,

    analysis,

    insights,

    strategy,

    totalRecommendations:
      analysis.totalRecommendations,

    aiEnhancedRecommendations:
      analysis.recommendationStats.aiEnhanced,

    totalStrategyTasks:
      strategy.statistics.totalTasks,

    usage: analysis.usage,

    generationDuration:
      Date.now() - startTime,

    generatedAt,

    expiresAt,
  };

  // Validate the complete document
  // before writing to MongoDB.

  const document = new AIAnalysis({
    user: userId,

    audit: auditId,

    ...payload,
  });

  await document.validate();

  // Update or create one cache record.

  const saved = await AIAnalysis.findOneAndUpdate(
    {
      user: userId,

      audit: auditId,
    },

    {
      $set: payload,

      $setOnInsert: {
        user: userId,

        audit: auditId,
      },
    },

    {
      upsert: true,

      returnDocument: "after",

      runValidators: true,

      setDefaultsOnInsert: true,
    }
  ).lean();

  return formatCacheResponse(saved, false);
};

// ==========================================
// GET OR GENERATE ANALYSIS
// ==========================================

const getOrGenerateAnalysis = async (
  userId,
  auditId
) => {
  const audit = await getOwnedAudit(
    userId,
    auditId
  );

  const fingerprint =
    generateAuditFingerprint(audit);

  // Return valid cached analysis first.

  const cached = await findValidCache(
    userId,
    auditId,
    fingerprint
  );

  if (cached) {
    return formatCacheResponse(
      cached,
      true
    );
  }

  const generationKey =
    `${String(userId)}:${String(auditId)}`;

  // Prevent duplicate simultaneous requests.

  if (activeGenerations.has(generationKey)) {
    throw new AICacheError(
      "AI analysis is already being generated.",
      "AI_GENERATION_IN_PROGRESS",
      409
    );
  }

  const config = getCacheConfig();

  // Protect API quota and server resources.

  if (
    activeGenerations.size >=
    config.maxConcurrentGenerations
  ) {
    throw new AICacheError(
      "AI generation capacity reached. Please try again shortly.",
      "AI_GENERATION_BUSY",
      429
    );
  }

  activeGenerations.set(
    generationKey,
    true
  );

  try {
    // Recheck cache after acquiring the lock.

    const existing = await findValidCache(
      userId,
      auditId,
      fingerprint
    );

    if (existing) {
      return formatCacheResponse(
        existing,
        true
      );
    }

    return await generateAndStoreAnalysis(
      userId,
      auditId,
      audit,
      fingerprint
    );
  } finally {
    activeGenerations.delete(
      generationKey
    );
  }
};

// ==========================================
// DELETE AUDIT CACHE
// ==========================================

const invalidateAuditCache = async (
  userId,
  auditId
) => {
  await getOwnedAudit(
    userId,
    auditId
  );

  const generationKey =
    `${String(userId)}:${String(auditId)}`;

  if (activeGenerations.has(generationKey)) {
    throw new AICacheError(
      "Cannot invalidate an active generation.",
      "AI_GENERATION_IN_PROGRESS",
      409
    );
  }

  const result = await AIAnalysis.deleteOne({
    user: userId,

    audit: auditId,
  });

  return {
    success: true,

    deleted: result.deletedCount > 0,
  };
};

// ==========================================
// CACHE STATUS
// ==========================================

const getCacheStatus = () => ({
  ...getCacheConfig(),

  activeGenerations:
    activeGenerations.size,

  storage: "mongodb",

  fingerprintAlgorithm: "sha256",
});

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  AICacheError,
  getCacheConfig,
  getCacheStatus,
  generateAuditFingerprint,
  calculateExpiration,
  getOwnedAudit,
  getCachedAnalysis,
  getOrGenerateAnalysis,
  invalidateAuditCache,
};
