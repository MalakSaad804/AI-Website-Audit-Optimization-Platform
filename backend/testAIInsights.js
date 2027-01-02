const assert = require("node:assert/strict");

const {
  generateAuditInsights,
} = require("./services/aiInsightsService");

// ==========================================
// SAMPLE AUDIT
// ==========================================

const sampleAudit = {
  status: "partial",

  overallScore: 78,

  checkStatistics: {
    totalChecks: 70,
    testedChecks: 39,
    passedChecks: 22,
    failedChecks: 2,
    warningChecks: 15,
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
          "Configure and test a suitable CSP.",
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
// TEST RUNNER
// ==========================================

try {
  console.log(
    "========================================"
  );

  console.log(
    "       INTELLIGENT AUDIT INSIGHTS"
  );

  console.log(
    "========================================"
  );

  const result =
    generateAuditInsights(sampleAudit);

  // ========================================
  // VALIDATION ASSERTIONS
  // ========================================

  assert.equal(result.success, true);

  assert.equal(
    result.source,
    "rule_based_insights"
  );

  assert.equal(
    result.overallScore,
    78
  );

  assert.equal(
    result.strengths.length,
    3
  );

  assert.equal(
    result.weaknesses.length,
    1
  );

  assert.equal(
    result.weaknesses[0].category,
    "seo"
  );

  assert.equal(
    result.opportunities[0].category,
    "seo"
  );

  assert.equal(
    result.priorityFindings.length,
    2
  );

  assert.equal(
    result.coverageAssessment.coverage,
    56
  );

  assert.equal(
    result.coverageAssessment.level,
    "limited"
  );

  assert.equal(
    result.coverageAssessment.isPartial,
    true
  );

  assert.equal(
    result.businessImpacts.length,
    3
  );

  assert.equal(
    result.verificationNeeds.length,
    5
  );

  assert.equal(
    result.nextActions.length,
    4
  );

  assert.ok(
    result.businessImpacts.every(
      (item) =>
        item.verifiedBusinessLoss === false
    )
  );

  assert.ok(
    result.opportunities.every(
      (item) =>
        item.guaranteedImprovement === false
    )
  );

  assert.throws(
    () => generateAuditInsights(null),
    TypeError
  );

  assert.throws(
    () =>
      generateAuditInsights({
        status: "failed",
        overallScore: null,
      }),

    /evaluated audits/
  );

  // ========================================
  // DISPLAY STRENGTHS
  // ========================================

  console.log(
    "\n========== WEBSITE STRENGTHS ==========\n"
  );

  console.table(
    result.strengths.map((item) => ({
      category: item.label,

      score: item.score,

      requiresVerification:
        item.requiresVerification,
    }))
  );

  // ========================================
  // DISPLAY WEAKNESSES
  // ========================================

  console.log(
    "\n========== WEBSITE WEAKNESSES ==========\n"
  );

  console.table(
    result.weaknesses.map((item) => ({
      category: item.label,

      score: item.score,

      priority: item.priority,
    }))
  );

  // ========================================
  // DISPLAY OPPORTUNITIES
  // ========================================

  console.log(
    "\n========== IMPROVEMENT OPPORTUNITIES ==========\n"
  );

  console.table(
    result.opportunities.map(
      (item) => ({
        rank: item.rank,

        category: item.label,

        score: item.currentScore,

        weightedGap:
          item.weightedScoreGap,
      })
    )
  );

  // ========================================
  // DISPLAY PRIORITY FINDINGS
  // ========================================

  console.log(
    "\n========== PRIORITY FINDINGS ==========\n"
  );

  console.table(
    result.priorityFindings.map(
      (item) => ({
        title: item.title,

        category: item.category,

        priority: item.priority,
      })
    )
  );

  // ========================================
  // DISPLAY COVERAGE
  // ========================================

  console.log(
    "\n========== AUDIT COVERAGE ==========\n"
  );

  console.log(
    result.coverageAssessment
  );

  // ========================================
  // DISPLAY BUSINESS IMPACTS
  // ========================================

  console.log(
    "\n========== BUSINESS IMPACTS ==========\n"
  );

  console.table(
    result.businessImpacts.map(
      (item) => ({
        category: item.label,

        area: item.area,

        issues: item.detectedIssues,

        impactType: item.impactType,
      })
    )
  );

  // ========================================
  // DISPLAY NEXT ACTIONS
  // ========================================

  console.log(
    "\n========== NEXT ACTIONS ==========\n"
  );

  console.table(
    result.nextActions.map(
      (item) => ({
        order: item.order,

        title: item.title,

        priority: item.priority,
      })
    )
  );

  // ========================================
  // FINAL SUMMARY
  // ========================================

  console.log(
    "\n========== STATISTICS ==========\n"
  );

  console.log(result.statistics);

  console.log(
    "Duration:",
    result.duration,
    "ms"
  );

  console.log(
    "\n18 Assertions Passed!"
  );

  console.log(
    "Intelligent Audit Insights Test Passed!"
  );

} catch (error) {
  console.error(
    "\nIntelligent Audit Insights Test Failed!"
  );

  console.error(error.message);

  process.exitCode = 1;
}