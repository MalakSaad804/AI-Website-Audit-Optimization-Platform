const assert = require("node:assert/strict");

const axios = require("axios");

const {
  generateOptimizationStrategy,
  buildOptimizationStrategy,
} = require("./services/aiStrategyService");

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

const mockAIResponse = {
  executiveSummary:
    "The evaluated website checks identify improvement opportunities.",

  recommendations: [
    {
      evidenceId: "E1",

      title: "Review SEO Findings",

      category: "seo",

      priority: "high",

      explanation:
        "A high-priority SEO check failed.",

      actionSteps: [
        "Review the original SEO finding.",
        "Verify the relevant configuration.",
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
// TEST HELPERS
// ==========================================

let passed = 0;
let failed = 0;
let apiCalls = 0;

const runTest = async (
  name,
  callback
) => {
  try {
    await callback();

    passed++;

    console.log(`[PASS] ${name}`);
  } catch (error) {
    failed++;

    console.error(`[FAIL] ${name}`);
    console.error(error.message);
  }
};

// ==========================================
// MAIN TEST RUNNER
// ==========================================

const runTests = async () => {
  console.log("====================================");
  console.log("     AI OPTIMIZATION STRATEGY");
  console.log("====================================\n");

  const originalPost = axios.post;

  const environment = {
    AI_ENABLED: "false",
    AI_PROVIDER: "gemini",
    GEMINI_API_KEY: "mock-test-key",
    GEMINI_MODEL: "gemini-3.5-flash-lite",
    AI_FALLBACK_ENABLED: "true",
  };

  const originalEnv = {};

  for (const key of Object.keys(environment)) {
    originalEnv[key] = process.env[key];

    process.env[key] = environment[key];
  }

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
                    mockAIResponse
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

  try {
    const localStrategy =
      await generateOptimizationStrategy(
        sampleAudit
      );

    await runTest(
      "Rule-based strategy generated",
      () => {
        assert.equal(
          localStrategy.success,
          true
        );

        assert.equal(
          localStrategy.source,
          "rule_based_strategy"
        );

        assert.equal(apiCalls, 0);
      }
    );

    await runTest(
      "Four strategy phases generated",
      () => {
        assert.equal(
          localStrategy.phases.length,
          4
        );
      }
    );

    await runTest(
      "Original audit score preserved",
      () => {
        assert.equal(
          localStrategy.overallScore,
          78
        );
      }
    );

    await runTest(
      "Original coverage preserved",
      () => {
        assert.equal(
          localStrategy.coverage,
          56
        );
      }
    );

    await runTest(
      "High-priority tasks assigned correctly",
      () => {
        assert.equal(
          localStrategy.phases[0].totalTasks,
          2
        );
      }
    );

    await runTest(
      "Medium-priority tasks assigned correctly",
      () => {
        assert.equal(
          localStrategy.phases[1].totalTasks,
          1
        );
      }
    );

    await runTest(
      "Empty phase handled correctly",
      () => {
        assert.equal(
          localStrategy.phases[2].status,
          "not_required"
        );
      }
    );

    await runTest(
      "Additional verification tasks generated",
      () => {
        assert.equal(
          localStrategy.phases[3].totalTasks,
          6
        );
      }
    );

    await runTest(
      "Total task statistics correct",
      () => {
        assert.equal(
          localStrategy.statistics
            .implementationTasks,
          3
        );

        assert.equal(
          localStrategy.statistics
            .verificationTasks,
          6
        );

        assert.equal(
          localStrategy.statistics.totalTasks,
          9
        );
      }
    );

    await runTest(
      "Initial task progress is zero",
      () => {
        assert.equal(
          localStrategy.statistics.progress,
          0
        );

        assert.equal(
          localStrategy.statistics
            .completedTasks,
          0
        );
      }
    );

    await runTest(
      "Responsible roles assigned",
      () => {
        assert.ok(
          localStrategy.phases[0]
            .tasks[0].responsibleRole
        );
      }
    );

    await runTest(
      "Success criteria do not guarantee scores",
      () => {
        assert.equal(
          localStrategy.successCriteria
            .guaranteedScoreIncrease,
          false
        );
      }
    );

    // ======================================
    // AI-ENHANCED STRATEGY
    // ======================================

    process.env.AI_ENABLED = "true";

    const aiStrategy =
      await generateOptimizationStrategy(
        sampleAudit
      );

    await runTest(
      "AI-enhanced strategy generated",
      () => {
        assert.equal(
          aiStrategy.source,
          "ai_enhanced_strategy"
        );

        assert.equal(
          aiStrategy.statistics
            .aiEnhancedTasks,
          1
        );
      }
    );

    await runTest(
      "Original verified findings preserved",
      () => {
        assert.equal(
          aiStrategy.phases[0]
            .tasks[0].title,
          "Meta Description"
        );

        assert.equal(
          aiStrategy.phases[0]
            .tasks[0].finding,
          "Meta description was not found."
        );
      }
    );

    await runTest(
      "AI advice requires human review",
      () => {
        assert.equal(
          aiStrategy.phases[0]
            .tasks[0]
            .supplementaryAIAdvice
            .requiresHumanReview,
          true
        );
      }
    );

    await runTest(
      "No duplicate AI request",
      () => {
        assert.equal(apiCalls, 1);

        assert.equal(
          aiStrategy.metadata
            .additionalAIRequests,
          0
        );
      }
    );

    await runTest(
      "AI token usage preserved",
      () => {
        assert.equal(
          aiStrategy.usage.totalTokens,
          150
        );
      }
    );

    await runTest(
      "Invalid audit rejected",
      async () => {
        await assert.rejects(
          () =>
            generateOptimizationStrategy(
              null
            ),

          TypeError
        );
      }
    );

    await runTest(
      "Invalid recommendation analysis rejected",
      () => {
        assert.throws(
          () =>
            buildOptimizationStrategy(
              sampleAudit,
              null
            ),

          TypeError
        );
      }
    );

    await runTest(
      "AI and fallback task counts consistent",
      () => {
        assert.equal(
          aiStrategy.statistics.totalTasks,

          localStrategy.statistics.totalTasks
        );
      }
    );

    // ======================================
    // DISPLAY STRATEGY
    // ======================================

    console.log(
      "\n========== OPTIMIZATION PHASES ==========\n"
    );

    console.table(
      aiStrategy.phases.map(
        (phase) => ({
          phase: phase.phase,

          title: phase.title,

          timeline:
            phase.suggestedTimeline,

          tasks: phase.totalTasks,

          status: phase.status,
        })
      )
    );

    console.log(
      "\n========== STATISTICS ==========\n"
    );

    console.log(aiStrategy.statistics);

    console.log(
      "\n========== METADATA =========="
    );

    console.log("Source:", aiStrategy.source);

    console.log(
      "Duration:",
      aiStrategy.metadata.totalDuration,
      "ms"
    );

    console.log(
      "\n===================================="
    );

    console.log("          TEST SUMMARY");

    console.log(
      "===================================="
    );

    console.log("Total Tests:", passed + failed);

    console.log("Passed:", passed);

    console.log("Failed:", failed);

    console.log("Mock API Calls:", apiCalls);

    console.log("Real API Calls: 0");

    if (failed === 0) {
      console.log(
        "\nAll AI Optimization Strategy Tests Passed!"
      );
    } else {
      process.exitCode = 1;
    }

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
    "\nAI Strategy Test Failed!"
  );

  console.error(error.message);

  process.exitCode = 1;
});