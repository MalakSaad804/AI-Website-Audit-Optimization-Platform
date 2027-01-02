require("dotenv").config();

const assert = require("node:assert/strict");

const {
  parseAIJsonResponse,
  validateJsonStructure,
  generateStructuredAIResponse,
} = require("./services/aiJsonService");

// ==========================================
// SAMPLE JSON RESPONSE
// ==========================================

const sampleResponse = {
  executiveSummary:
    "The website requires SEO improvements.",

  recommendations: [
    {
      evidenceId: "E1",

      title: "Review SEO",

      category: "seo",

      priority: "high",

      explanation:
        "SEO requires additional attention.",

      actionSteps: [
        "Review evaluated SEO checks.",
        "Verify the relevant findings.",
      ],

      expectedBenefit:
        "Potential improvement in SEO quality.",

      verification:
        "Repeat the relevant audit checks.",
    },
  ],

  limitations: [
    "This is a partial audit.",
  ],
};

// ==========================================
// SAMPLE WEBSITE AUDIT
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

  issueSummary: {
    total: 17,
    critical: 0,
    high: 2,
    medium: 10,
    low: 5,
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

    checks: [
      {
        name: "Content Security Policy",
        status: "warning",
        severity: "high",

        message:
          "Content Security Policy header was not found.",

        recommendation:
          "Configure a suitable CSP.",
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

const runTests = async () => {
  console.log("====================================");
  console.log("        AI JSON SERVICE");
  console.log("====================================");

  // TEST 1: Valid JSON

  const parsed = parseAIJsonResponse(
    JSON.stringify(sampleResponse)
  );

  assert.deepEqual(parsed, sampleResponse);

  console.log("[PASS] Valid JSON parsed");

  // TEST 2: Markdown wrapped JSON

  const fenced =
    "```json\n" +
    JSON.stringify(sampleResponse) +
    "\n```";

  assert.deepEqual(
    parseAIJsonResponse(fenced),
    sampleResponse
  );

  console.log("[PASS] Markdown JSON parsed");

  // TEST 3: Invalid JSON

  assert.throws(
    () => parseAIJsonResponse("{invalid}"),
    { code: "AI_INVALID_JSON" }
  );

  console.log("[PASS] Invalid JSON rejected");

  // TEST 4: Empty response

  assert.throws(
    () => parseAIJsonResponse(""),
    { code: "AI_EMPTY_JSON" }
  );

  console.log("[PASS] Empty response rejected");

  // TEST 5: JSON array

  assert.throws(
    () => parseAIJsonResponse("[]"),
    { code: "AI_INVALID_JSON_OBJECT" }
  );

  console.log("[PASS] JSON array rejected");

  // TEST 6: JSON null

  assert.throws(
    () => parseAIJsonResponse("null"),
    { code: "AI_INVALID_JSON_OBJECT" }
  );

  console.log("[PASS] JSON null rejected");

  // TEST 7: Oversized response

  assert.throws(
    () => parseAIJsonResponse("a".repeat(50001)),
    { code: "AI_JSON_TOO_LARGE" }
  );

  console.log("[PASS] Oversized response rejected");

  // TEST 8: Valid structure

  const validated =
    validateJsonStructure(sampleResponse);

  assert.equal(
    validated.recommendations.length,
    1
  );

  console.log("[PASS] Valid structure accepted");

  // TEST 9: Missing summary

  assert.throws(
    () =>
      validateJsonStructure({
        ...sampleResponse,
        executiveSummary: "",
      }),

    { code: "AI_INVALID_SUMMARY" }
  );

  console.log("[PASS] Missing summary rejected");

  // TEST 10: Invalid recommendations

  assert.throws(
    () =>
      validateJsonStructure({
        ...sampleResponse,
        recommendations: "invalid",
      }),

    { code: "AI_INVALID_RECOMMENDATIONS" }
  );

  console.log("[PASS] Invalid recommendations rejected");

  // TEST 11: Invalid limitations

  assert.throws(
    () =>
      validateJsonStructure({
        ...sampleResponse,
        limitations: [123],
      }),

    { code: "AI_INVALID_LIMITATIONS" }
  );

  console.log("[PASS] Invalid limitations rejected");

  console.log("\n11 Local Tests Passed!");

  // ========================================
  // OPTIONAL LIVE GEMINI TEST
  // ========================================

  if (!process.argv.includes("--live")) {
    console.log(
      "\nLive Gemini test skipped."
    );

    console.log(
      "Run node testAIJson.js --live to test Gemini."
    );

    return;
  }

  console.log(
    "\n========== LIVE GEMINI TEST ==========\n"
  );

  const result =
    await generateStructuredAIResponse(
      sampleAudit
    );

  assert.equal(result.success, true);

  assert.equal(
    result.source,
    "generative_ai"
  );

  assert.ok(
    typeof result.data.executiveSummary ===
      "string"
  );

  assert.ok(
    Array.isArray(
      result.data.recommendations
    )
  );

  assert.ok(
    Array.isArray(
      result.data.limitations
    )
  );

  console.log(
    JSON.stringify(result.data, null, 2)
  );

  console.log("\n========== METADATA ==========");

  console.log("Source:", result.source);

  console.log("Model:", result.model);

  console.log(
    "Recommendations:",
    result.metadata.recommendationCount
  );

  console.log(
    "Evidence Items:",
    result.metadata.evidenceCount
  );

  console.log(
    "Duration:",
    result.metadata.totalDuration,
    "ms"
  );

  console.log("Token Usage:", result.usage);

  console.log(
    "\nLive Gemini JSON Test Passed!"
  );

  console.log(
    "AI JSON Service Test Passed!"
  );
};

runTests().catch((error) => {
  console.error("\nAI JSON Service Test Failed!");

  console.error("Code:", error.code);

  console.error("Message:", error.message);

  process.exitCode = 1;
});