require("dotenv").config();

const assert = require("node:assert/strict");
const axios = require("axios");

const {
  generateAuditRecommendations,
} = require(
  "./services/aiRecommendationService"
);

// ==========================================
// SAMPLE AUDIT
// ==========================================

const sampleAudit = {
  status: "partial",

  overallScore: 78,

  checkStatistics: {
    totalChecks: 70,
    testedChecks: 39,
    notTestedChecks: 31,
    coverage: 56,
  },

  issueSummary: {
    total: 3,
    critical: 0,
    high: 2,
    medium: 1,
    low: 0,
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
// MOCK AI RESPONSE
// ==========================================

const sampleAIResponse = {
  executiveSummary:
    "The partial audit identifies areas requiring improvement.",

  recommendations: [
    {
      evidenceId: "E1",

      title: "Investigate SEO Findings",

      category: "seo",

      priority: "high",

      explanation:
        "A high-priority SEO check failed.",

      actionSteps: [
        "Review the failed SEO check.",
        "Apply the relevant improvement.",
      ],

      expectedBenefit:
        "Potential improvement in SEO quality.",

      verification:
        "Repeat the relevant SEO audit check.",
    },
  ],

  limitations: [
    "This is a partial audit.",
  ],
};

// ==========================================
// DISPLAY ANALYSIS
// ==========================================

const displayAnalysis = (result) => {
  console.log("\n========== SUMMARY ==========\n");

  console.log(result.executiveSummary);

  console.log(
    "\n========== RECOMMENDATIONS ==========\n"
  );

  console.table(
    result.recommendations.map(
      (item) => ({
        id: item.evidenceId,

        title: item.title,

        category: item.category,

        priority: item.priority,

        aiEnhanced: item.aiEnhanced,
      })
    )
  );

  console.log(
    "\n========== OPTIMIZATION PLAN ==========\n"
  );

  console.table(
    result.optimizationPlan.map(
      (phase) => ({
        phase: phase.phase,

        title: phase.title,

        timeline:
          phase.suggestedTimeline,

        tasks: phase.totalTasks,
      })
    )
  );

  console.log(
    "\n========== METADATA =========="
  );

  console.log("Source:", result.source);

  console.log("Provider:", result.provider);

  console.log(
    "Fallback Used:",
    result.fallbackUsed
  );

  console.log(
    "Total Recommendations:",
    result.totalRecommendations
  );

  console.log(
    "AI Enhanced:",
    result.recommendationStats.aiEnhanced
  );

  console.log(
    "Rule Based:",
    result.recommendationStats.ruleBased
  );

  console.log(
    "Duration:",
    result.metadata.totalDuration,
    "ms"
  );

  console.log("Usage:", result.usage);
};

// ==========================================
// TEST RUNNER
// ==========================================

const runTests = async () => {
  console.log("====================================");
  console.log("     AI RECOMMENDATION SERVICE");
  console.log("====================================");

  const originalPost = axios.post;

  const environment = {
    AI_ENABLED: "true",

    AI_PROVIDER: "gemini",

    GEMINI_API_KEY: "mock-test-key",

    GEMINI_MODEL: "gemini-3.5-flash-lite",

    AI_FALLBACK_ENABLED: "true",
  };

  const originalEnv = {};

  let apiCalls = 0;

  for (const key of Object.keys(environment)) {
    originalEnv[key] = process.env[key];

    process.env[key] = environment[key];
  }

  try {
    // ======================================
    // TEST 1: GENERATIVE AI INTEGRATION
    // ======================================

    axios.post = async () => {
      apiCalls++;

      return {
        data: {
          candidates: [
            {
              finishReason: "STOP",

              content: {
                parts: [
                  {
                    text: JSON.stringify(
                      sampleAIResponse
                    ),
                  },
                ],
              },
            },
          ],

          usageMetadata: {
            promptTokenCount: 100,

            candidatesTokenCount: 50,

            totalTokenCount: 150,
          },
        },
      };
    };

    const aiResult =
      await generateAuditRecommendations(
        sampleAudit
      );

    assert.equal(aiResult.success, true);

    assert.equal(
      aiResult.source,
      "generative_ai"
    );

    assert.equal(
      aiResult.fallbackUsed,
      false
    );

    assert.equal(
      aiResult.overallScore,
      78
    );

    assert.equal(
      aiResult.coverage,
      56
    );

    assert.equal(
      aiResult.totalRecommendations,
      3
    );

    assert.equal(
      aiResult.recommendationStats.aiEnhanced,
      1
    );

    assert.equal(
      aiResult.recommendationStats.ruleBased,
      2
    );

    assert.equal(
      aiResult.recommendations[0].title,
      "Meta Description"
    );

    assert.equal(
      aiResult.recommendations[0].evidence,
      "Meta description was not found."
    );

    assert.equal(
      aiResult.recommendations[0].aiEnhanced,
      true
    );

    assert.equal(
      aiResult.recommendations[0]
        .aiAdvice.source,
      "generative_ai"
    );

    assert.equal(
      aiResult.categoryInsights.length,
      6
    );

    assert.equal(
      aiResult.optimizationPlan[0].totalTasks,
      2
    );

    assert.equal(
      aiResult.optimizationPlan[1].totalTasks,
      1
    );

    assert.equal(
      aiResult.usage.totalTokens,
      150
    );

    console.log(
      "\n[PASS] Generative AI integration"
    );

    displayAnalysis(aiResult);

    // ======================================
    // TEST 2: AUTOMATIC FALLBACK
    // ======================================

    axios.post = async () => {
      apiCalls++;

      const error = new Error(
        "Mock rate limit"
      );

      error.response = {
        status: 429,
      };

      throw error;
    };

    const fallbackResult =
      await generateAuditRecommendations(
        sampleAudit
      );

    assert.equal(
      fallbackResult.source,
      "rule_based"
    );

    assert.equal(
      fallbackResult.fallbackUsed,
      true
    );

    assert.equal(
      fallbackResult.fallbackReason,
      "AI_RATE_LIMIT"
    );

    assert.equal(
      fallbackResult.totalRecommendations,
      3
    );

    assert.equal(
      fallbackResult.recommendationStats
        .aiEnhanced,
      0
    );

    assert.equal(
      fallbackResult.recommendationStats
        .ruleBased,
      3
    );

    assert.equal(
      fallbackResult.aiSummary,
      null
    );

    assert.equal(
      fallbackResult.usage.totalTokens,
      null
    );

    console.log(
      "\n[PASS] Automatic fallback integration"
    );

    // ======================================
    // TEST 3: CONSISTENT RESPONSE STRUCTURE
    // ======================================

    assert.deepEqual(
      Object.keys(aiResult).sort(),

      Object.keys(fallbackResult).sort()
    );

    assert.deepEqual(
      Object.keys(
        aiResult.recommendations[0]
      ).sort(),

      Object.keys(
        fallbackResult.recommendations[0]
      ).sort()
    );

    console.log(
      "[PASS] Consistent response structure"
    );

    // ======================================
    // TEST 4: AI DISABLED
    // ======================================

    process.env.AI_ENABLED = "false";

    const before = apiCalls;

    const localResult =
      await generateAuditRecommendations(
        sampleAudit
      );

    assert.equal(
      localResult.source,
      "rule_based"
    );

    assert.equal(
      localResult.aiAttempted,
      false
    );

    assert.equal(
      localResult.usage.totalTokens,
      0
    );

    assert.equal(apiCalls, before);

    console.log(
      "[PASS] AI disabled uses local analysis"
    );

    // ======================================
    // TEST 5: INVALID AUDIT
    // ======================================

    await assert.rejects(
      () =>
        generateAuditRecommendations(
          null
        ),

      TypeError
    );

    console.log(
      "[PASS] Invalid audit rejected"
    );

    console.log(
      "\n===================================="
    );

    console.log("          TEST SUMMARY");

    console.log(
      "===================================="
    );

    console.log("Test Groups: 5");

    console.log("Passed: 5");

    console.log("Failed: 0");

    console.log("Mock API Calls:", apiCalls);

    console.log("Real API Calls: 0");

    console.log(
      "\nAll AI Recommendation Integration Tests Passed!"
    );

  } finally {
    axios.post = originalPost;

    for (
      const key of Object.keys(originalEnv)
    ) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] =
          originalEnv[key];
      }
    }
  }
};

runTests().catch((error) => {
  console.error(
    "\nAI Recommendation Integration Test Failed!"
  );

  console.error(error.message);

  process.exitCode = 1;
});