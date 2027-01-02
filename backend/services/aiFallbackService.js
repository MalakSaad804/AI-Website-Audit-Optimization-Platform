// ==========================================
// AUDIT CATEGORY CONFIGURATION
// ==========================================

const CATEGORY_LABELS = {
  seo: "SEO",
  performance: "Performance",
  accessibility: "Accessibility",
  mobile: "Mobile Responsiveness",
  security: "Security",
  content: "Content Quality",
};

const CATEGORY_WEIGHTS = {
  seo: 25,
  performance: 25,
  accessibility: 15,
  mobile: 15,
  security: 15,
  content: 5,
};

const PRIORITY_ORDER = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

// ==========================================
// VALIDATION HELPERS
// ==========================================

const isValidScore = (score) => {
  return (
    typeof score === "number" &&
    Number.isFinite(score) &&
    score >= 0 &&
    score <= 100
  );
};

const cleanText = (value, maxLength = 1000) => {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
};

const safeCount = (value) => {
  return Number.isInteger(value) && value >= 0
    ? value
    : 0;
};

// ==========================================
// CATEGORY ANALYSIS
// ==========================================

const getCategoryInsights = (audit) => {
  return Object.keys(CATEGORY_LABELS)
    .map((category) => {
      const analysis = audit[category] || {};

      const evaluated =
        ["completed", "partial"].includes(
          analysis.status
        ) && isValidScore(analysis.score);

      const score = evaluated
        ? analysis.score
        : null;

      const checks = Array.isArray(
        analysis.checks
      )
        ? analysis.checks
        : [];

      const issues = checks.filter(
        (check) =>
          check &&
          ["failed", "warning"].includes(
            check.status
          )
      );

      const notTested = checks.filter(
        (check) =>
          check?.status === "not_tested"
      ).length;

      let assessment = "Not evaluated";

      if (score !== null) {
        if (score >= 90) {
          assessment = "Strong evaluated results";
        } else if (score >= 70) {
          assessment = "Good evaluated results";
        } else if (score >= 50) {
          assessment = "Needs improvement";
        } else {
          assessment = "Needs significant improvement";
        }
      }

      return {
        category,

        label: CATEGORY_LABELS[category],

        score,

        weight: CATEGORY_WEIGHTS[category],

        status: analysis.status || "pending",

        assessment,

        detectedIssues: issues.length,

        notTestedChecks: notTested,

        improvementPotential:
          score === null
            ? null
            : Math.round(
                ((100 - score) *
                  CATEGORY_WEIGHTS[category]) /
                  100
              ),
      };
    });
};

// ==========================================
// EVIDENCE-BASED RECOMMENDATIONS
// ==========================================

const getRecommendations = (audit) => {
  const recommendations = [];

  for (const category of Object.keys(
    CATEGORY_LABELS
  )) {
    const analysis = audit[category];

    if (
      !analysis ||
      !["completed", "partial"].includes(
        analysis.status
      )
    ) {
      continue;
    }

    const checks = Array.isArray(
      analysis.checks
    )
      ? analysis.checks
      : [];

    for (const check of checks) {
      if (
        !check ||
        !["failed", "warning"].includes(
          check.status
        )
      ) {
        continue;
      }

      const description = cleanText(
        check.recommendation
      );

      if (!description) {
        continue;
      }

      const priority = Object.hasOwn(
        PRIORITY_ORDER,
        check.severity
      )
        ? check.severity
        : "low";

      recommendations.push({
        title:
          cleanText(check.name, 200) ||
          `Improve ${CATEGORY_LABELS[category]}`,

        description,

        category,

        priority,

        evidence: cleanText(check.message),

        evidenceStatus: check.status,

        source: "audit_check",
      });
    }
  }

  // Remove duplicate recommendations

  const unique = new Map();

  for (const recommendation of recommendations) {
    const key =
      recommendation.category +
      ":" +
      recommendation.description.toLowerCase();

    const existing = unique.get(key);

    if (
      !existing ||
      PRIORITY_ORDER[recommendation.priority] <
        PRIORITY_ORDER[existing.priority]
    ) {
      unique.set(key, recommendation);
    }
  }

  // Sort by severity and category weight

  return Array.from(unique.values()).sort(
    (a, b) =>
      PRIORITY_ORDER[a.priority] -
        PRIORITY_ORDER[b.priority] ||
      CATEGORY_WEIGHTS[b.category] -
        CATEGORY_WEIGHTS[a.category]
  );
};

// ==========================================
// EXECUTIVE SUMMARY
// ==========================================

const generateSummary = (audit, insights) => {
  const score = isValidScore(
    audit.overallScore
  )
    ? audit.overallScore
    : null;

  const coverage =
    audit.checkStatistics?.coverage;

  const coverageText = isValidScore(coverage)
    ? `${coverage}% of defined audit checks were evaluated.`
    : "Audit check coverage is unavailable.";

  const evaluated = insights
    .filter((item) => item.score !== null)
    .sort((a, b) => a.score - b.score);

  const summary = [];

  if (score !== null) {
    summary.push(
      `The website achieved an overall audit score of ${score}/100.`
    );
  } else {
    summary.push(
      "An overall audit score is unavailable."
    );
  }

  summary.push(coverageText);

  if (evaluated.length > 0) {
    const weakest = evaluated[0];

    summary.push(
      `${weakest.label} has the lowest evaluated category score (${weakest.score}/100).`
    );
  }

  if (evaluated.length > 1) {
    const strongest =
      evaluated[evaluated.length - 1];

    summary.push(
      `${strongest.label} has the highest evaluated category score (${strongest.score}/100).`
    );
  }

  if (audit.status === "partial") {
    summary.push(
      "This is a partial audit. Results should not be treated as a complete assessment of the website."
    );
  }

  return summary.join(" ");
};

// ==========================================
// AUDIT LIMITATIONS
// ==========================================

const getLimitations = (audit, insights) => {
  const limitations = [
    "Audit scores reflect evaluated checks, not every page or feature of the website.",

    "Recommendations are based on available audit evidence.",

    "A high category score does not prove that every requirement has been satisfied.",

    "Rule-based analysis does not independently verify new website findings.",
  ];

  const notTested = safeCount(
    audit.checkStatistics?.notTestedChecks
  );

  if (notTested > 0) {
    limitations.push(
      `${notTested} audit checks were not tested.`
    );
  }

  for (const insight of insights) {
    if (insight.status === "partial") {
      limitations.push(
        `${insight.label} analysis is partial and requires additional verification.`
      );
    }

    if (insight.score === null) {
      limitations.push(
        `${insight.label} does not have a valid evaluated score.`
      );
    }
  }

  return limitations;
};

// ==========================================
// OPTIMIZATION PLAN
// ==========================================

const generateOptimizationPlan = (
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

      tasks: tasks.slice(0, 10),
    };
  });
};

// ==========================================
// MAIN FALLBACK ANALYSIS
// ==========================================

const generateFallbackAnalysis = (
  audit,
  options = {}
) => {
  const startTime = Date.now();

  if (
    !audit ||
    typeof audit !== "object" ||
    Array.isArray(audit)
  ) {
    throw new TypeError(
      "Valid audit data is required."
    );
  }

  if (
    !["completed", "partial"].includes(
      audit.status
    )
  ) {
    throw new Error(
      "An evaluated audit is required."
    );
  }

  const categoryInsights =
    getCategoryInsights(audit);

  const recommendations =
    getRecommendations(audit);

  const executiveSummary =
    generateSummary(
      audit,
      categoryInsights
    );

  const limitations =
    getLimitations(
      audit,
      categoryInsights
    );

  const optimizationPlan =
    generateOptimizationPlan(
      recommendations
    );

  const priorities = categoryInsights
    .filter(
      (item) =>
        item.score !== null &&
        item.improvementPotential > 0
    )
    .sort(
      (a, b) =>
        b.improvementPotential -
        a.improvementPotential
    )
    .slice(0, 3)
    .map((item) => ({
      category: item.category,

      label: item.label,

      score: item.score,

      improvementPotential:
        item.improvementPotential,
    }));

  return {
    success: true,

    source: "rule_based",

    provider: "local",

    model: null,

    fallbackReason:
      cleanText(options.reason, 200) ||
      "RULE_BASED_ANALYSIS",

    executiveSummary,

    overallScore: isValidScore(
      audit.overallScore
    )
      ? audit.overallScore
      : null,

    auditStatus: audit.status,

    coverage: isValidScore(
      audit.checkStatistics?.coverage
    )
      ? audit.checkStatistics.coverage
      : null,

    categoryInsights,

    priorities,

    recommendations,

    totalRecommendations:
      recommendations.length,

    optimizationPlan,

    limitations,

    duration: Date.now() - startTime,

    usage: {
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    },

    generatedAt: new Date().toISOString(),
  };
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  generateFallbackAnalysis,
  getCategoryInsights,
  getRecommendations,
};