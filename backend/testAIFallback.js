const assert = require("node:assert/strict");

const {
  generateFallbackAnalysis,
} = require("./services/aiFallbackService");

// ==========================================
// SAMPLE AUDIT DATA
// ==========================================

const sampleAudit = {
  domain: "example.com",

  status: "partial",

  overallScore: 78,

  checkStatistics: {
    totalChecks: 70,
    testedChecks: 39,
    notTestedChecks: 31,
    coverage: 56,
  },

  seo: {
    score: 55,
    status: "completed",

    checks: [
      {
        name: "Meta Description",

        status: "failed",

        severity: "high",

        message:
          "Meta description was not found.",

        recommendation:
          "Add a descriptive meta description.",
      },
    ],
  },

  performance: {
    score: 86,
    status: "partial",

    checks: [
      {
        name: "Browser Caching",

        status: "warning",

        severity: "medium",

        message:
          "Cache control header was not detected.",

        recommendation:
          "Configure appropriate caching policies.",
      },
    ],
  },

  accessibility: {
    score: 83,
    status: "partial",
    checks: [],
  },

  mobile: {
    score: 100,
    status: "partial",
    checks: [],
  },

  security: {
    score: 70,
    status: "partial",

    checks: [
      {
        name: "Content Security Policy",

        status: "warning",

        severity: "high",

        message:
          "Content Security Policy header was not found.",

        recommendation:
          "Configure and test a suitable Content Security Policy.",
      },
    ],
  },

  content: {
    score: 100,
    status: "partial",
    checks: [],
  },
};

// ==========================================
// TEST EXECUTION
// ==========================================

try {
  console.log("====================================");
  console.log("       AI FALLBACK SERVICE");
  console.log("====================================");

  const result = generateFallbackAnalysis(
    sampleAudit,
    {
      reason: "AI_RATE_LIMIT",
    }
  );

  console.log("\n========== SUMMARY ==========\n");

  console.log(result.executiveSummary);

  console.log("\n========== PRIORITIES ==========\n");

  console.table(result.priorities);

  console.log(
    "\n========== RECOMMENDATIONS ==========\n"
  );

  console.table(
    result.recommendations.map((item) => ({
      title: item.title,
      category: item.category,
      priority: item.priority,
    }))
  );

  console.log(
    "\n========== OPTIMIZATION PLAN ==========\n"
  );

  console.table(
    result.optimizationPlan.map((phase) => ({
      phase: phase.phase,
      title: phase.title,
      timeline: phase.suggestedTimeline,
      tasks: phase.totalTasks,
    }))
  );

  console.log(
    "\n========== LIMITATIONS ==========\n"
  );

  result.limitations.forEach(
    (limitation, index) => {
      console.log(
        `${index + 1}. ${limitation}`
      );
    }
  );

  // ========================================
  // AUTOMATED ASSERTIONS
  // ========================================

  assert.equal(result.success, true);

  assert.equal(
    result.source,
    "rule_based"
  );

  assert.equal(result.provider, "local");

  assert.equal(
    result.fallbackReason,
    "AI_RATE_LIMIT"
  );

  assert.equal(result.overallScore, 78);

  assert.equal(result.coverage, 56);

  assert.equal(
    result.categoryInsights.length,
    6
  );

  assert.equal(
    result.totalRecommendations,
    3
  );

  assert.equal(
    result.recommendations[0].priority,
    "high"
  );

  assert.equal(
    result.usage.totalTokens,
    0
  );

  assert.ok(
    result.executiveSummary.includes(
      "56% of defined audit checks"
    )
  );

  assert.equal(
    result.optimizationPlan[0].totalTasks,
    2
  );

  assert.throws(
    () => generateFallbackAnalysis(null),
    TypeError
  );

  assert.throws(
    () =>
      generateFallbackAnalysis({
        status: "failed",
      }),
    /evaluated audit/
  );

  console.log("\n========== METADATA ==========");

  console.log("Source:", result.source);

  console.log("Provider:", result.provider);

  console.log(
    "Fallback Reason:",
    result.fallbackReason
  );

  console.log(
    "Recommendations:",
    result.totalRecommendations
  );

  console.log(
    "Token Usage:",
    result.usage.totalTokens
  );

  console.log(
    "Duration:",
    result.duration,
    "ms"
  );

  console.log("\n14 Assertions Passed!");

  console.log(
    "AI Fallback Service Test Passed!"
  );
} catch (error) {
  console.error(
    "\nAI Fallback Service Test Failed!"
  );

  console.error(error.message);

  process.exitCode = 1;
}