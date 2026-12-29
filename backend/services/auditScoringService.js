const CATEGORY_WEIGHTS = Object.freeze({
  seo: 25,
  performance: 25,
  accessibility: 15,
  mobile: 15,
  security: 15,
  content: 5,
});

const CATEGORY_LABELS = {
  seo: "SEO",
  performance: "Performance",
  accessibility: "Accessibility",
  mobile: "Mobile Responsiveness",
  security: "Security",
  content: "Content Quality",
};

const PRIORITY_ORDER = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

// Validate category score
function isValidScore(score) {
  return (
    typeof score === "number" &&
    Number.isFinite(score) &&
    score >= 0 &&
    score <= 100
  );
}

// Website health classification
function getHealthStatus(score) {
  if (!isValidScore(score)) {
    return "Not Evaluated";
  }

  if (score >= 90) {
    return "Excellent";
  }

  if (score >= 70) {
    return "Good";
  }

  if (score >= 50) {
    return "Needs Improvement";
  }

  return "Poor";
}

// Calculate weighted overall score
function calculateOverallScore(results = {}) {
  let weightedScore = 0;
  let availableWeight = 0;

  const categoryScores = [];

  for (const [category, weight] of Object.entries(
    CATEGORY_WEIGHTS
  )) {
    const result = results[category];

    const score = result?.score;

    const available =
      isValidScore(score) &&
      ["completed", "partial"].includes(
        result?.status
      );

    if (available) {
      weightedScore += score * weight;

      availableWeight += weight;
    }

    categoryScores.push({
      category,

      label: CATEGORY_LABELS[category],

      score: available ? score : null,

      weight,

      status: result?.status || "pending",

      weightedContribution: available
        ? Number(
            ((score * weight) / 100)
              .toFixed(2)
          )
        : null,
    });
  }

  const overallScore =
    availableWeight > 0
      ? Math.round(
          weightedScore / availableWeight
        )
      : null;

  return {
    overallScore,

    healthStatus:
      getHealthStatus(overallScore),

    availableWeight,

    totalWeight: 100,

    categoryScores,
  };
}

// Determine recommendation priority
function getPriority(check) {
  const severity = check.severity;

  if (
    Object.prototype.hasOwnProperty.call(
      PRIORITY_ORDER,
      severity
    )
  ) {
    return severity;
  }

  return check.status === "failed"
    ? "medium"
    : "low";
}

// Generate issue summary
function generateIssueSummary(results = {}) {
  const summary = {
    total: 0,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };

  for (const category of Object.keys(
    CATEGORY_WEIGHTS
  )) {
    const checks = results[category]?.checks;

    if (!Array.isArray(checks)) {
      continue;
    }

    for (const check of checks) {
      if (!check) continue;

      if (
        !["failed", "warning"].includes(
          check.status
        )
      ) {
        continue;
      }

      const priority = getPriority(check);

      summary.total++;

      summary[priority]++;
    }
  }

  return summary;
}

// Generate prioritized recommendations
function generateRecommendations(results = {}) {
  const recommendations = [];

  const seen = new Set();

  for (const category of Object.keys(
    CATEGORY_WEIGHTS
  )) {
    const checks = results[category]?.checks;

    if (!Array.isArray(checks)) {
      continue;
    }

    for (const check of checks) {
      if (!check) continue;

      if (
        !["failed", "warning"].includes(
          check.status
        )
      ) {
        continue;
      }

      const description =
        typeof check.recommendation === "string"
          ? check.recommendation.trim()
          : "";

      if (!description) {
        continue;
      }

      const key =
        `${category}:${description.toLowerCase()}`;

      if (seen.has(key)) {
        continue;
      }

      seen.add(key);

      recommendations.push({
        title: check.name || "Website Improvement",

        description,

        category,

        priority: getPriority(check),
      });
    }
  }

  recommendations.sort((a, b) => {
    const priorityDifference =
      PRIORITY_ORDER[b.priority] -
      PRIORITY_ORDER[a.priority];

    if (priorityDifference !== 0) {
      return priorityDifference;
    }

    return (
      CATEGORY_WEIGHTS[b.category] -
      CATEGORY_WEIGHTS[a.category]
    );
  });

  return recommendations;
}

// Calculate total check statistics
function calculateCheckStatistics(results = {}) {
  const statistics = {
    totalChecks: 0,
    passedChecks: 0,
    failedChecks: 0,
    warningChecks: 0,
    notTestedChecks: 0,
    testedChecks: 0,
    coverage: 0,
  };

  for (const category of Object.keys(
    CATEGORY_WEIGHTS
  )) {
    const checks = results[category]?.checks;

    if (!Array.isArray(checks)) {
      continue;
    }

    for (const check of checks) {
      if (!check) continue;

      statistics.totalChecks++;

      switch (check.status) {
        case "passed":
          statistics.passedChecks++;
          break;

        case "failed":
          statistics.failedChecks++;
          break;

        case "warning":
          statistics.warningChecks++;
          break;

        default:
          statistics.notTestedChecks++;
          break;
      }
    }
  }

  statistics.testedChecks =
    statistics.passedChecks +
    statistics.failedChecks +
    statistics.warningChecks;

  statistics.coverage =
    statistics.totalChecks > 0
      ? Math.round(
          (
            statistics.testedChecks /
            statistics.totalChecks
          ) * 100
        )
      : 0;

  return statistics;
}

// Determine overall audit status
function getAuditStatus(results = {}) {
  const categories = Object.keys(
    CATEGORY_WEIGHTS
  );

  const availableCategories = categories.filter(
    (category) =>
      isValidScore(results[category]?.score) &&
      ["completed", "partial"].includes(
        results[category]?.status
      )
  );

  if (availableCategories.length === 0) {
    return "failed";
  }

  const allCompleted = categories.every(
    (category) =>
      results[category]?.status === "completed" &&
      isValidScore(results[category]?.score)
  );

  return allCompleted
    ? "completed"
    : "partial";
}

// Combine all audit results
function generateAuditSummary(results = {}) {
  const scoring =
    calculateOverallScore(results);

  const issueSummary =
    generateIssueSummary(results);

  const recommendations =
    generateRecommendations(results);

  const checkStatistics =
    calculateCheckStatistics(results);

  const status =
    getAuditStatus(results);

  return {
    status,

    overallScore: scoring.overallScore,

    healthStatus: scoring.healthStatus,

    availableWeight: scoring.availableWeight,

    categoryScores: scoring.categoryScores,

    issueSummary,

    recommendations,

    totalRecommendations:
      recommendations.length,

    checkStatistics,

    summary:
      scoring.overallScore === null
        ? "No valid audit scores were available."
        : `Website health score is ${scoring.overallScore}/100. ` +
          `${issueSummary.total} improvement opportunities identified. ` +
          `${checkStatistics.coverage}% of reported checks were evaluated. ` +
          `Audit status: ${status}.`,
  };
}

module.exports = {
  CATEGORY_WEIGHTS,
  CATEGORY_LABELS,
  getHealthStatus,
  calculateOverallScore,
  generateIssueSummary,
  generateRecommendations,
  calculateCheckStatistics,
  getAuditStatus,
  generateAuditSummary,
};