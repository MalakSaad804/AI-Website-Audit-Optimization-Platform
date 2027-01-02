const {
  generateIntelligentAnalysis,
} = require("./aiOrchestratorService");

const {
  generateFallbackAnalysis,
} = require("./aiFallbackService");

const {
  prepareAuditEvidence,
  validateAudit,
} = require("./aiEvidenceService");

// ==========================================
// CONFIGURATION
// ==========================================

const SERVICE_VERSION = "1.0";

const PRIORITY_ORDER = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

// ==========================================
// PREPARE VERIFIED RECOMMENDATIONS
// ==========================================

const prepareVerifiedRecommendations = (
  baseline
) => {
  return baseline.recommendations.map(
    (item, index) => ({
      evidenceId: `E${index + 1}`,

      title: item.title,

      description: item.description,

      category: item.category,

      priority: item.priority,

      evidence: item.evidence,

      evidenceStatus: item.evidenceStatus,

      source: "audit_check",

      aiEnhanced: false,

      aiAdvice: null,
    })
  );
};

// ==========================================
// MERGE AI ADVICE WITH VERIFIED EVIDENCE
// ==========================================

const mergeAIRecommendations = (
  verifiedRecommendations,
  analysis,
  auditEvidence
) => {
  if (analysis.source !== "generative_ai") {
    return verifiedRecommendations;
  }

  const allowedEvidenceIds = new Set(
    auditEvidence.evidence.map(
      (item) => item.evidenceId
    )
  );

  const aiMap = new Map();

  for (const item of analysis.recommendations) {
    if (
      allowedEvidenceIds.has(item.evidenceId)
    ) {
      aiMap.set(item.evidenceId, item);
    }
  }

  return verifiedRecommendations.map(
    (item) => {
      const ai = aiMap.get(item.evidenceId);

      if (
        !ai ||
        ai.category !== item.category ||
        ai.priority !== item.priority ||
        ai.evidenceStatus !==
          item.evidenceStatus
      ) {
        return item;
      }

      return {
        ...item,

        aiEnhanced: true,

        aiAdvice: {
          title: ai.title,

          explanation: ai.explanation,

          actionSteps: ai.actionSteps,

          expectedBenefit:
            ai.expectedBenefit,

          verification: ai.verification,

          source: "generative_ai",

          scope: "category_level_advice",
        },
      };
    }
  );
};

// ==========================================
// OPTIMIZATION PLAN
// ==========================================

const createOptimizationPlan = (
  recommendations
) => {
  const phases = [
    {
      phase: 1,

      title: "Immediate Priorities",

      suggestedTimeline: "1-2 days",

      priorities: ["critical", "high"],
    },

    {
      phase: 2,

      title: "Core Improvements",

      suggestedTimeline: "3-7 days",

      priorities: ["medium"],
    },

    {
      phase: 3,

      title: "Additional Refinements",

      suggestedTimeline: "1-2 weeks",

      priorities: ["low"],
    },
  ];

  return phases.map((phase) => {
    const tasks = recommendations.filter(
      (item) =>
        phase.priorities.includes(
          item.priority
        )
    );

    return {
      phase: phase.phase,

      title: phase.title,

      suggestedTimeline:
        phase.suggestedTimeline,

      totalTasks: tasks.length,

      tasks: tasks.map((item) => ({
        evidenceId: item.evidenceId,

        title: item.title,

        description: item.description,

        category: item.category,

        priority: item.priority,

        aiEnhanced: item.aiEnhanced,
      })),
    };
  });
};

// ==========================================
// RECOMMENDATION STATISTICS
// ==========================================

const calculateRecommendationStats = (
  recommendations
) => {
  const statistics = {
    total: recommendations.length,

    critical: 0,

    high: 0,

    medium: 0,

    low: 0,

    aiEnhanced: 0,

    ruleBased: 0,
  };

  for (const item of recommendations) {
    if (
      Object.hasOwn(
        PRIORITY_ORDER,
        item.priority
      )
    ) {
      statistics[item.priority]++;
    }

    if (item.aiEnhanced) {
      statistics.aiEnhanced++;
    } else {
      statistics.ruleBased++;
    }
  }

  return statistics;
};

// ==========================================
// MERGE AUDIT LIMITATIONS
// ==========================================

const mergeLimitations = (
  baseline,
  analysis
) => {
  const limitations = [
    ...baseline.limitations,

    "Optimization timelines are estimates, not guaranteed completion dates.",
  ];

  if (analysis.source === "generative_ai") {
    limitations.push(
      "AI-generated advice is supplementary and requires human verification.",

      "AI advice is category-level because detailed website findings are withheld from the external provider."
    );
  }

  return Array.from(
    new Set(limitations)
  );
};

// ==========================================
// MAIN RECOMMENDATION SERVICE
// ==========================================

const generateAuditRecommendations = async (
  audit
) => {
  const startTime = Date.now();

  // Validate audit before processing.

  validateAudit(audit);

  // Generate authoritative local baseline.

  const baseline =
    generateFallbackAnalysis(audit, {
      reason: "BASELINE_ANALYSIS",
    });

  // Prepare evidence for AI matching.

  const auditEvidence =
    prepareAuditEvidence(audit);

  // Generate AI or fallback analysis.

  const analysis =
    await generateIntelligentAnalysis(
      audit
    );

  // Preserve all verified recommendations.

  const verifiedRecommendations =
    prepareVerifiedRecommendations(
      baseline
    );

  // Attach AI advice to matching evidence.

  const recommendations =
    mergeAIRecommendations(
      verifiedRecommendations,
      analysis,
      auditEvidence
    );

  // Sort by verified priority.

  recommendations.sort(
    (a, b) =>
      PRIORITY_ORDER[a.priority] -
      PRIORITY_ORDER[b.priority]
  );

  // Generate recommendation statistics.

  const recommendationStats =
    calculateRecommendationStats(
      recommendations
    );

  // Generate optimization plan.

  const optimizationPlan =
    createOptimizationPlan(
      recommendations
    );

  // Return normalized response.

  return {
    success: true,

    serviceVersion: SERVICE_VERSION,

    source: analysis.source,

    provider: analysis.provider,

    model: analysis.model || null,

    fallbackUsed: analysis.fallbackUsed,

    fallbackReason:
      analysis.fallbackReason || null,

    aiAttempted: analysis.aiAttempted,

    // Authoritative audit data

    overallScore: baseline.overallScore,

    auditStatus: baseline.auditStatus,

    coverage: baseline.coverage,

    executiveSummary:
      baseline.executiveSummary,

    // Optional AI-generated commentary

    aiSummary: null,

    categoryInsights:
      baseline.categoryInsights,

    priorities: baseline.priorities,

    recommendations,

    totalRecommendations:
      recommendations.length,

    recommendationStats,

    optimizationPlan,

    limitations: mergeLimitations(
      baseline,
      analysis
    ),

    metadata: {
      evidenceCount:
        auditEvidence.evidenceMetadata
          .included,

      evidenceAvailable:
        auditEvidence.evidenceMetadata
          .available,

      evidenceTruncated:
        auditEvidence.evidenceMetadata
          .truncated,

      aiEnhancedRecommendations:
        recommendationStats.aiEnhanced,

      validationPassed:
        analysis.metadata
          ?.validationPassed ?? null,

      aiUsageKnown:
        analysis.metadata
          ?.aiUsageKnown ?? false,

      providerDuration:
        analysis.metadata
          ?.providerDuration ?? null,

      totalDuration:
        Date.now() - startTime,
    },

    usage: analysis.usage,

    generatedAt:
      new Date().toISOString(),
  };
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  generateAuditRecommendations,
  prepareVerifiedRecommendations,
  mergeAIRecommendations,
  calculateRecommendationStats,
  createOptimizationPlan,
};
