const {
  generateAuditRecommendations,
} = require("./aiRecommendationService");

const {
  generateAuditInsights,
} = require("./aiInsightsService");

const {
  validateAudit,
} = require("./aiEvidenceService");

// ==========================================
// CONFIGURATION
// ==========================================

const STRATEGY_VERSION = "1.0";

const PHASES = [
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

const RESPONSIBLE_ROLES = {
  seo: "SEO Specialist / Web Developer",
  performance: "Web Developer",
  accessibility: "Frontend Developer",
  mobile: "Frontend Developer",
  security: "Backend Developer / Security Specialist",
  content: "Content Specialist",
};

// ==========================================
// CREATE IMPLEMENTATION TASK
// ==========================================

const createImplementationTask = (
  recommendation
) => {
  const advice =
    recommendation.aiEnhanced
      ? recommendation.aiAdvice
      : null;

  return {
    taskId: `TASK-${recommendation.evidenceId}`,

    evidenceId: recommendation.evidenceId,

    title: recommendation.title,

    category: recommendation.category,

    priority: recommendation.priority,

    finding: recommendation.evidence,

    evidenceStatus:
      recommendation.evidenceStatus,

    objective: recommendation.description,

    responsibleRole:
      RESPONSIBLE_ROLES[
        recommendation.category
      ] || "Web Developer",

    status: "pending",

    source: "audit_check",

    aiEnhanced: Boolean(advice),

    implementationSteps: [
      "Review the original audit finding.",

      recommendation.description,

      "Test the proposed change in a safe development or staging environment.",

      "Verify the relevant audit check after implementation.",
    ],

    supplementaryAIAdvice: advice
      ? {
          explanation: advice.explanation,

          actionSteps: advice.actionSteps,

          expectedBenefit:
            advice.expectedBenefit,

          verification:
            advice.verification,

          source: "generative_ai",

          requiresHumanReview: true,
        }
      : null,

    verification: {
      method: "repeat_audit_check",

      description:
        "Repeat the relevant audit check and review the updated evidence.",

      status: "not_verified",
    },

    expectedOutcome:
      "Potential resolution or reduction of the detected issue.",

    guaranteedImprovement: false,
  };
};

// ==========================================
// GENERATE IMPLEMENTATION PHASES
// ==========================================

const generateImplementationPhases = (
  recommendations
) => {
  return PHASES.map((phase) => {
    const tasks = recommendations
      .filter((item) =>
        phase.priorities.includes(
          item.priority
        )
      )
      .map(createImplementationTask);

    return {
      phase: phase.phase,

      title: phase.title,

      suggestedTimeline:
        phase.suggestedTimeline,

      status:
        tasks.length > 0
          ? "pending"
          : "not_required",

      totalTasks: tasks.length,

      completedTasks: 0,

      tasks,
    };
  });
};

// ==========================================
// GENERATE VERIFICATION PHASE
// ==========================================

const generateVerificationPhase = (
  insights
) => {
  const tasks =
    insights.verificationNeeds.map(
      (item, index) => ({
        taskId: `VERIFY-${index + 1}`,

        title:
          `Additional ${item.label} verification`,

        category: item.category,

        priority: "medium",

        objective:
          item.recommendedAction,

        responsibleRole:
          RESPONSIBLE_ROLES[
            item.category
          ] || "Web Developer",

        notTestedChecks:
          item.notTestedChecks,

        status: "pending",

        source: "rule_based_insights",

        aiEnhanced: false,
      })
    );

  tasks.push({
    taskId: "VERIFY-FINAL",

    title: "Run follow-up website audit",

    category: "general",

    priority: "medium",

    objective:
      "Repeat relevant audit checks and compare results with the original audit.",

    responsibleRole: "Web Developer",

    status: "pending",

    source: "rule_based_insights",

    aiEnhanced: false,
  });

  return {
    phase: 4,

    title: "Verification and Follow-up",

    suggestedTimeline:
      "After implementation",

    status: "pending",

    totalTasks: tasks.length,

    completedTasks: 0,

    tasks,
  };
};

// ==========================================
// STRATEGY STATISTICS
// ==========================================

const calculateStrategyStatistics = (
  phases
) => {
  const implementationPhases =
    phases.filter(
      (phase) => phase.phase !== 4
    );

  const implementationTasks =
    implementationPhases.flatMap(
      (phase) => phase.tasks
    );

  const verificationTasks =
    phases.find(
      (phase) => phase.phase === 4
    )?.tasks || [];

  return {
    totalPhases: phases.length,

    implementationTasks:
      implementationTasks.length,

    verificationTasks:
      verificationTasks.length,

    totalTasks:
      implementationTasks.length +
      verificationTasks.length,

    criticalTasks:
      implementationTasks.filter(
        (item) =>
          item.priority === "critical"
      ).length,

    highPriorityTasks:
      implementationTasks.filter(
        (item) =>
          item.priority === "high"
      ).length,

    mediumPriorityTasks:
      implementationTasks.filter(
        (item) =>
          item.priority === "medium"
      ).length,

    lowPriorityTasks:
      implementationTasks.filter(
        (item) =>
          item.priority === "low"
      ).length,

    aiEnhancedTasks:
      implementationTasks.filter(
        (item) => item.aiEnhanced
      ).length,

    completedTasks: 0,

    progress: 0,
  };
};

// ==========================================
// STRATEGY SUCCESS CRITERIA
// ==========================================

const generateSuccessCriteria = (
  audit,
  insights
) => {
  return {
    baselineScore: audit.overallScore,

    baselineCoverage:
      insights.coverageAssessment.coverage,

    criteria: [
      {
        title: "Resolve verified findings",

        measurement:
          "Compare failed and warning checks before and after implementation.",
      },
      {
        title: "Review priority issues",

        measurement:
          "Verify the status of critical and high-priority findings.",
      },
      {
        title: "Improve assessment completeness",

        measurement:
          "Evaluate previously untested checks where possible.",
      },
      {
        title: "Compare audit scores",

        measurement:
          "Compare scores using equivalent audit checks and conditions.",
      },
    ],

    guaranteedScoreIncrease: false,
  };
};

// ==========================================
// BUILD OPTIMIZATION STRATEGY
// ==========================================

const buildOptimizationStrategy = (
  audit,
  analysis
) => {
  const startTime = Date.now();

  validateAudit(audit);

  if (
    !analysis ||
    analysis.success !== true ||
    !Array.isArray(
      analysis.recommendations
    )
  ) {
    throw new TypeError(
      "Valid recommendation analysis is required."
    );
  }

  const insights =
    generateAuditInsights(audit);

  const phases =
    generateImplementationPhases(
      analysis.recommendations
    );

  phases.push(
    generateVerificationPhase(insights)
  );

  const statistics =
    calculateStrategyStatistics(phases);

  return {
    success: true,

    version: STRATEGY_VERSION,

    source:
      statistics.aiEnhancedTasks > 0
        ? "ai_enhanced_strategy"
        : "rule_based_strategy",

    recommendationSource:
      analysis.source,

    provider: analysis.provider,

    model: analysis.model || null,

    fallbackUsed:
      analysis.fallbackUsed,

    overallScore: audit.overallScore,

    auditStatus: audit.status,

    coverage:
      insights.coverageAssessment.coverage,

    objective:
      "Address verified website findings and improve assessment completeness through prioritized implementation and verification.",

    executiveSummary:
      analysis.executiveSummary,

    strengths: insights.strengths,

    weaknesses: insights.weaknesses,

    opportunities:
      insights.opportunities,

    businessImpacts:
      insights.businessImpacts,

    phases,

    statistics,

    successCriteria:
      generateSuccessCriteria(
        audit,
        insights
      ),

    limitations: Array.from(
      new Set([
        ...(analysis.limitations || []),

        ...insights.limitations,

        "Suggested responsible roles are recommendations, not assigned team members.",

        "Implementation timelines depend on website complexity and available resources.",

        "AI-generated advice requires human review before implementation.",

        "Task completion must be verified before marking an issue as resolved.",
      ])
    ),

    metadata: {
      strategyDuration:
        Date.now() - startTime,

      additionalAIRequests: 0,
    },

    generatedAt:
      new Date().toISOString(),
  };
};

// ==========================================
// MAIN STRATEGY SERVICE
// ==========================================

const generateOptimizationStrategy = async (
  audit
) => {
  const startTime = Date.now();

  validateAudit(audit);

  const analysis =
    await generateAuditRecommendations(
      audit
    );

  const strategy =
    buildOptimizationStrategy(
      audit,
      analysis
    );

  return {
    ...strategy,

    usage: analysis.usage,

    metadata: {
      ...strategy.metadata,

      totalDuration:
        Date.now() - startTime,

      aiAttempted:
        analysis.aiAttempted,

      aiUsageKnown:
        analysis.metadata?.aiUsageKnown ??
        false,
    },
  };
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  generateOptimizationStrategy,
  buildOptimizationStrategy,
  createImplementationTask,
  generateImplementationPhases,
  generateVerificationPhase,
  calculateStrategyStatistics,
  generateSuccessCriteria,
};