const assert = require("node:assert/strict");

const {
  validateAIRecommendations,
} = require(
  "./services/aiRecommendationValidator"
);

// ==========================================
// SAMPLE EVIDENCE
// ==========================================

const sampleEvidence = {
  auditStatus: "partial",

  overallScore: 78,

  evidence: [
    {
      evidenceId: "E1",
      category: "seo",
      priority: "high",
      checkStatus: "failed",
    },

    {
      evidenceId: "E2",
      category: "security",
      priority: "high",
      checkStatus: "warning",
    },
  ],
};

// ==========================================
// SAMPLE RECOMMENDATIONS
// ==========================================

const seoRecommendation = {
  evidenceId: "E1",

  title: "Investigate SEO Findings",

  category: "seo",

  priority: "high",

  explanation:
    "A high-priority SEO check failed.",

  actionSteps: [
    "Review the failed SEO check.",
    "Verify relevant configurations.",
  ],

  expectedBenefit:
    "Potential improvement in SEO quality.",

  verification:
    "Repeat the relevant SEO check.",
};

const securityRecommendation = {
  evidenceId: "E2",

  title: "Investigate Security Findings",

  category: "security",

  priority: "high",

  explanation:
    "A security check returned a warning.",

  actionSteps: [
    "Review the security warning.",
    "Inspect relevant configurations.",
  ],

  expectedBenefit:
    "Potential improvement in security posture.",

  verification:
    "Repeat the relevant security check.",
};

const sampleResponse = {
  executiveSummary:
    "The website achieved an audit score of 78/100.",

  recommendations: [
    seoRecommendation,
    securityRecommendation,
  ],

  limitations: [
    "This is a partial audit.",
  ],
};

// ==========================================
// TEST RUNNER
// ==========================================

let passed = 0;
let failed = 0;

const runTest = (name, callback) => {
  try {
    callback();

    passed++;

    console.log(`[PASS] ${name}`);
  } catch (error) {
    failed++;

    console.error(`[FAIL] ${name}`);

    console.error(error.message);
  }
};

const expectError = (
  response,
  code,
  evidence = sampleEvidence
) => {
  assert.throws(
    () =>
      validateAIRecommendations(
        response,
        evidence
      ),

    { code }
  );
};

// ==========================================
// START TESTS
// ==========================================

console.log("====================================");
console.log("    AI RECOMMENDATION VALIDATOR");
console.log("====================================\n");

// TEST 1

runTest(
  "Valid AI recommendations accepted",
  () => {
    const result =
      validateAIRecommendations(
        sampleResponse,
        sampleEvidence
      );

    assert.equal(
      result.validation.passed,
      true
    );

    assert.equal(
      result.recommendations.length,
      2
    );
  }
);

// TEST 2

runTest(
  "Unknown evidence ID rejected",
  () => {
    expectError(
      {
        ...sampleResponse,

        recommendations: [
          {
            ...seoRecommendation,
            evidenceId: "E999",
          },
        ],
      },

      "AI_UNKNOWN_EVIDENCE"
    );
  }
);

// TEST 3

runTest(
  "Duplicate evidence ID rejected",
  () => {
    expectError(
      {
        ...sampleResponse,

        recommendations: [
          seoRecommendation,
          seoRecommendation,
        ],
      },

      "AI_DUPLICATE_EVIDENCE"
    );
  }
);

// TEST 4

runTest(
  "Incorrect category rejected",
  () => {
    expectError(
      {
        ...sampleResponse,

        recommendations: [
          {
            ...seoRecommendation,
            category: "security",
          },
        ],
      },

      "AI_CATEGORY_MISMATCH"
    );
  }
);

// TEST 5

runTest(
  "Incorrect priority rejected",
  () => {
    expectError(
      {
        ...sampleResponse,

        recommendations: [
          {
            ...seoRecommendation,
            priority: "critical",
          },
        ],
      },

      "AI_PRIORITY_MISMATCH"
    );
  }
);

// TEST 6

runTest(
  "Recommendation limit enforced",
  () => {
    expectError(
      {
        ...sampleResponse,

        recommendations: [
          seoRecommendation,
          securityRecommendation,
          seoRecommendation,
        ],
      },

      "AI_RECOMMENDATION_LIMIT"
    );
  }
);

// TEST 7

runTest(
  "Missing recommendation rejected",
  () => {
    expectError(
      {
        ...sampleResponse,
        recommendations: [],
      },

      "AI_MISSING_RECOMMENDATIONS"
    );
  }
);

// TEST 8

runTest(
  "Empty title rejected",
  () => {
    expectError(
      {
        ...sampleResponse,

        recommendations: [
          {
            ...seoRecommendation,
            title: "",
          },
        ],
      },

      "AI_INVALID_TEXT"
    );
  }
);

// TEST 9

runTest(
  "Oversized explanation rejected",
  () => {
    expectError(
      {
        ...sampleResponse,

        recommendations: [
          {
            ...seoRecommendation,
            explanation: "a".repeat(1501),
          },
        ],
      },

      "AI_TEXT_TOO_LONG"
    );
  }
);

// TEST 10

runTest(
  "HTML content rejected",
  () => {
    expectError(
      {
        ...sampleResponse,

        recommendations: [
          {
            ...seoRecommendation,
            title: "<script>alert(1)</script>",
          },
        ],
      },

      "AI_UNSAFE_CONTENT"
    );
  }
);

// TEST 11

runTest(
  "Invalid action steps rejected",
  () => {
    expectError(
      {
        ...sampleResponse,

        recommendations: [
          {
            ...seoRecommendation,
            actionSteps: [],
          },
        ],
      },

      "AI_INVALID_ACTION_STEPS"
    );
  }
);

// TEST 12

runTest(
  "Invalid limitations rejected",
  () => {
    expectError(
      {
        ...sampleResponse,
        limitations: "invalid",
      },

      "AI_INVALID_LIMITATIONS"
    );
  }
);

// TEST 13

runTest(
  "Mandatory audit limitations included",
  () => {
    const result =
      validateAIRecommendations(
        sampleResponse,
        sampleEvidence
      );

    assert.ok(
      result.limitations.includes(
        "Audit coverage refers to evaluated checks, not website pages."
      )
    );

    assert.ok(
      result.limitations.includes(
        "The audit is partial and is not a comprehensive website assessment."
      )
    );
  }
);

// TEST 14

runTest(
  "Empty evidence handled correctly",
  () => {
    const result =
      validateAIRecommendations(
        {
          ...sampleResponse,
          recommendations: [],
        },

        {
          ...sampleEvidence,
          evidence: [],
        }
      );

    assert.equal(
      result.recommendations.length,
      0
    );
  }
);

// TEST 15

runTest(
  "Unknown response properties removed",
  () => {
    const result =
      validateAIRecommendations(
        {
          ...sampleResponse,

          unknownField: "remove this",

          recommendations: [
            {
              ...seoRecommendation,
              unknownField: "remove this",
            },
          ],
        },

        sampleEvidence
      );

    assert.equal(
      Object.hasOwn(
        result,
        "unknownField"
      ),
      false
    );

    assert.equal(
      Object.hasOwn(
        result.recommendations[0],
        "unknownField"
      ),
      false
    );
  }
);

// TEST 16

runTest(
  "Invalid evidence rejected",
  () => {
    expectError(
      sampleResponse,

      "AI_INVALID_EVIDENCE",

      {
        evidence: [
          {
            evidenceId: "E1",
            category: "unknown",
            priority: "high",
            checkStatus: "failed",
          },
        ],
      }
    );
  }
);

// TEST 17

runTest(
  "Invalid executive summary rejected",
  () => {
    expectError(
      {
        ...sampleResponse,
        executiveSummary: "",
      },

      "AI_INVALID_TEXT"
    );
  }
);

// TEST 18

runTest(
  "Priority sorting verified",
  () => {
    const result =
      validateAIRecommendations(
        {
          ...sampleResponse,

          recommendations: [
            {
              ...seoRecommendation,
              priority: "low",
            },

            securityRecommendation,
          ],
        },

        {
          ...sampleEvidence,

          evidence: [
            {
              ...sampleEvidence.evidence[0],
              priority: "low",
            },

            sampleEvidence.evidence[1],
          ],
        }
      );

    assert.equal(
      result.recommendations[0].evidenceId,
      "E2"
    );
  }
);

// ==========================================
// TEST SUMMARY
// ==========================================

console.log("\n====================================");
console.log("          TEST SUMMARY");
console.log("====================================");

console.log("Total Tests:", passed + failed);
console.log("Passed:", passed);
console.log("Failed:", failed);

if (failed === 0) {
  console.log(
    "\nAll AI Recommendation Validation Tests Passed!"
  );
} else {
  process.exitCode = 1;
}