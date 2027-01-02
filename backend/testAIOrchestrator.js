require("dotenv").config();

const assert = require("node:assert/strict");
const axios = require("axios");

const {
  generateIntelligentAnalysis,
} = require("./services/aiOrchestratorService");

// ==========================================
// SAMPLE AUDIT DATA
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
    checks: [],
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
    checks: [],
  },

  content: {
    score: 100,
    status: "partial",
    checks: [],
  },
};

// ==========================================
// SAMPLE AI RESPONSE
// ==========================================

const sampleAIResponse = {
  executiveSummary:
    "The website achieved an audit score of 78/100. Audit check coverage is 56%.",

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
        "Repeat the relevant SEO check.",
    },
  ],

  limitations: [
    "This is a partial audit.",
  ],
};

// ==========================================
// MOCK RESPONSE
// ==========================================

const createMockResponse = (content) => ({
  data: {
    candidates: [
      {
        finishReason: "STOP",

        content: {
          parts: [{ text: content }],
        },
      },
    ],

    usageMetadata: {
      promptTokenCount: 100,
      candidatesTokenCount: 50,
      totalTokenCount: 150,
    },
  },
});

// ==========================================
// TEST HELPERS
// ==========================================

let passed = 0;
let failed = 0;
let apiCalls = 0;

const runTest = async (name, callback) => {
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

const mockSuccess = () => {
  axios.post = async () => {
    apiCalls++;

    return createMockResponse(
      JSON.stringify(sampleAIResponse)
    );
  };
};

const mockProviderError = (status) => {
  axios.post = async () => {
    apiCalls++;

    const error = new Error(
      "Mock provider error"
    );

    error.response = { status };

    throw error;
  };
};

const assertFallback = (result, reason) => {
  assert.equal(result.success, true);

  assert.equal(
    result.source,
    "rule_based"
  );

  assert.equal(result.fallbackUsed, true);

  assert.equal(
    result.fallbackReason,
    reason
  );

  assert.equal(
    result.recommendations.length,
    1
  );
};

// ==========================================
// MAIN TEST RUNNER
// ==========================================

const runTests = async () => {
  console.log("====================================");
  console.log("      AI ORCHESTRATOR SERVICE");
  console.log("====================================\n");

  const originalPost = axios.post;

  const environment = {
    AI_ENABLED: "true",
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

  // Prevent accidental live API requests.

  axios.post = async () => {
    throw new Error(
      "Unexpected external API request."
    );
  };

  try {
    // TEST 1

    await runTest(
      "Successful Gemini response",
      async () => {
        mockSuccess();

        const result =
          await generateIntelligentAnalysis(
            sampleAudit
          );

        assert.equal(
          result.source,
          "generative_ai"
        );

        assert.equal(
          result.fallbackUsed,
          false
        );

        assert.equal(
          result.validation.passed,
          true
        );

        assert.equal(
          result.usage.totalTokens,
          150
        );
      }
    );

    // TEST 2-5

    const providerErrors = [
      [429, "AI_RATE_LIMIT"],
      [403, "AI_AUTH_ERROR"],
      [404, "AI_MODEL_NOT_FOUND"],
      [500, "AI_PROVIDER_ERROR"],
    ];

    for (const [
      status,
      expectedCode,
    ] of providerErrors) {
      await runTest(
        `HTTP ${status} automatic fallback`,
        async () => {
          mockProviderError(status);

          const result =
            await generateIntelligentAnalysis(
              sampleAudit
            );

          assertFallback(
            result,
            expectedCode
          );

          assert.equal(
            result.aiAttempted,
            true
          );

          assert.equal(
            result.usage.totalTokens,
            null
          );
        }
      );
    }

    // TEST 6

    await runTest(
      "Timeout automatic fallback",
      async () => {
        axios.post = async () => {
          apiCalls++;

          const error = new Error(
            "Mock timeout"
          );

          error.code = "ECONNABORTED";

          throw error;
        };

        const result =
          await generateIntelligentAnalysis(
            sampleAudit
          );

        assertFallback(
          result,
          "AI_TIMEOUT"
        );
      }
    );

    // TEST 7

    await runTest(
      "Invalid JSON automatic fallback",
      async () => {
        axios.post = async () => {
          apiCalls++;

          return createMockResponse(
            "{invalid json}"
          );
        };

        const result =
          await generateIntelligentAnalysis(
            sampleAudit
          );

        assertFallback(
          result,
          "AI_INVALID_JSON"
        );
      }
    );

    // TEST 8

    await runTest(
      "Invalid evidence automatic fallback",
      async () => {
        axios.post = async () => {
          apiCalls++;

          return createMockResponse(
            JSON.stringify({
              ...sampleAIResponse,

              recommendations: [
                {
                  ...sampleAIResponse
                    .recommendations[0],

                  evidenceId: "E999",
                },
              ],
            })
          );
        };

        const result =
          await generateIntelligentAnalysis(
            sampleAudit
          );

        assertFallback(
          result,
          "AI_UNKNOWN_EVIDENCE"
        );
      }
    );

    // TEST 9

    await runTest(
      "Disabled AI uses local fallback",
      async () => {
        const before = apiCalls;

        process.env.AI_ENABLED = "false";

        try {
          const result =
            await generateIntelligentAnalysis(
              sampleAudit
            );

          assertFallback(
            result,
            "AI_NOT_AVAILABLE"
          );

          assert.equal(
            result.aiAttempted,
            false
          );

          assert.equal(
            result.usage.totalTokens,
            0
          );

          assert.equal(apiCalls, before);

        } finally {
          process.env.AI_ENABLED = "true";
        }
      }
    );

    // TEST 10

    await runTest(
      "Missing API key uses fallback",
      async () => {
        const before = apiCalls;

        process.env.GEMINI_API_KEY = "";

        try {
          const result =
            await generateIntelligentAnalysis(
              sampleAudit
            );

          assertFallback(
            result,
            "AI_NOT_AVAILABLE"
          );

          assert.equal(apiCalls, before);

        } finally {
          process.env.GEMINI_API_KEY =
            "mock-test-key";
        }
      }
    );

    // TEST 11

    await runTest(
      "Disabled fallback returns provider error",
      async () => {
        process.env.AI_FALLBACK_ENABLED =
          "false";

        mockProviderError(429);

        try {
          await assert.rejects(
            () =>
              generateIntelligentAnalysis(
                sampleAudit
              ),

            { code: "AI_RATE_LIMIT" }
          );

        } finally {
          process.env.AI_FALLBACK_ENABLED =
            "true";
        }
      }
    );

    // TEST 12

    await runTest(
      "Invalid audit rejected before API call",
      async () => {
        const before = apiCalls;

        await assert.rejects(
          () =>
            generateIntelligentAnalysis(
              null
            ),

          TypeError
        );

        assert.equal(apiCalls, before);
      }
    );

    // TEST 13

    await runTest(
      "Failed audit rejected",
      async () => {
        await assert.rejects(
          () =>
            generateIntelligentAnalysis({
              status: "failed",
              overallScore: null,
            }),

          /evaluated audits/
        );
      }
    );

    // TEST 14

    await runTest(
      "AI and fallback both disabled",
      async () => {
        process.env.AI_ENABLED = "false";

        process.env.AI_FALLBACK_ENABLED =
          "false";

        try {
          await assert.rejects(
            () =>
              generateIntelligentAnalysis(
                sampleAudit
              ),

            { code: "AI_NOT_AVAILABLE" }
          );

        } finally {
          process.env.AI_ENABLED = "true";

          process.env.AI_FALLBACK_ENABLED =
            "true";
        }
      }
    );

  } finally {
    axios.post = originalPost;

    for (const key of Object.keys(originalEnv)) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    }
  }

  // ========================================
  // FINAL SUMMARY
  // ========================================

  console.log("\n====================================");
  console.log("          TEST SUMMARY");
  console.log("====================================");

  console.log("Total Tests:", passed + failed);
  console.log("Passed:", passed);
  console.log("Failed:", failed);
  console.log("Mock API Calls:", apiCalls);
  console.log("Real API Calls: 0");

  if (failed === 0) {
    console.log(
      "\nAll AI Orchestrator Tests Passed!"
    );
  } else {
    process.exitCode = 1;
  }
};

runTests().catch((error) => {
  console.error(
    "Test runner failed:",
    error.message
  );

  process.exitCode = 1;
});