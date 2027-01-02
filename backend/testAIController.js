const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Audit = require("./models/Audit");
const AIAnalysis = require("./models/AIAnalysis");

const {
  getAIStatus,
  generateAIAnalysis,
  getAIAnalysis,
  getAIInsights,
  getAIStrategy,
} = require("./controllers/aiController");

// ==========================================
// TEST DATA
// ==========================================

const userId =
  new mongoose.Types.ObjectId();

const auditId =
  new mongoose.Types.ObjectId();

const otherUserId =
  new mongoose.Types.ObjectId();

const sampleAudit = {
  _id: auditId,

  user: userId,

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
// MOCK REQUEST
// ==========================================

const createRequest = (
  options = {}
) => ({
  user: {
    _id: userId,
  },

  params: {
    auditId: String(auditId),
  },

  body: {},

  ...options,
});

// ==========================================
// MOCK RESPONSE
// ==========================================

const createResponse = () => ({
  statusCode: 200,

  body: null,

  headers: {},

  status(code) {
    this.statusCode = code;

    return this;
  },

  json(data) {
    this.body = data;

    return this;
  },

  setHeader(name, value) {
    this.headers[
      name.toLowerCase()
    ] = value;

    return this;
  },
});

// ==========================================
// TEST HELPER
// ==========================================

let passed = 0;
let failed = 0;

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
// EXECUTE CONTROLLER
// ==========================================

const executeController = async (
  controller,
  options = {}
) => {
  const req = createRequest(options);

  const res = createResponse();

  await controller(req, res);

  return res;
};

// ==========================================
// MAIN TEST RUNNER
// ==========================================

const runTests = async () => {
  console.log("====================================");
  console.log("       AI ASSISTANT CONTROLLER");
  console.log("====================================\n");

  const originalAuditFindOne =
    Audit.findOne;

  const originalCacheFindOne =
    AIAnalysis.findOne;

  const originalCacheUpdate =
    AIAnalysis.findOneAndUpdate;

  const environment = {
    AI_ENABLED: "false",

    AI_FALLBACK_ENABLED: "true",

    AI_CACHE_TTL_HOURS: "24",

    AI_FALLBACK_CACHE_TTL_MINUTES: "15",

    AI_MAX_CONCURRENT_GENERATIONS: "2",
  };

  const originalEnv = {};

  for (const key of Object.keys(environment)) {
    originalEnv[key] = process.env[key];

    process.env[key] = environment[key];
  }

  let storedRecord = null;
  let mockWrites = 0;

  // ========================================
  // MOCK DATABASE
  // ========================================

  Audit.findOne = (filter) => ({
    lean: async () => {
      if (
        String(filter._id) ===
          String(auditId) &&

        String(filter.user) ===
          String(userId)
      ) {
        return sampleAudit;
      }

      return null;
    },
  });

  AIAnalysis.findOne = (filter) => ({
    lean: async () => {
      if (!storedRecord) {
        return null;
      }

      const matches =
        String(storedRecord.user) ===
          String(filter.user) &&

        String(storedRecord.audit) ===
          String(filter.audit) &&

        storedRecord.version ===
          filter.version &&

        storedRecord.auditFingerprint ===
          filter.auditFingerprint &&

        storedRecord.expiresAt >
          filter.expiresAt.$gt;

      return matches
        ? storedRecord
        : null;
    },
  });

  AIAnalysis.findOneAndUpdate = (
    filter,
    update
  ) => ({
    lean: async () => {
      mockWrites++;

      storedRecord = {
        user: filter.user,

        audit: filter.audit,

        ...update.$set,
      };

      return storedRecord;
    },
  });

  try {
    // ======================================
    // STATUS TESTS
    // ======================================

    await runTest(
      "AI status returned successfully",
      async () => {
        const res =
          await executeController(
            getAIStatus
          );

        assert.equal(
          res.statusCode,
          200
        );

        assert.equal(
          res.body.success,
          true
        );

        assert.equal(
          res.body.features.caching,
          true
        );
      }
    );

    await runTest(
      "Provider credentials are not exposed",
      async () => {
        const res =
          await executeController(
            getAIStatus
          );

        assert.equal(
          Object.hasOwn(
            res.body.provider,
            "apiKey"
          ),
          false
        );
      }
    );

    await runTest(
      "Unauthenticated request rejected",
      async () => {
        const res =
          await executeController(
            getAIStatus,
            {
              user: null,
            }
          );

        assert.equal(
          res.statusCode,
          401
        );

        assert.equal(
          res.body.code,
          "AUTHENTICATION_REQUIRED"
        );
      }
    );

    // ======================================
    // CACHE MISS TESTS
    // ======================================

    await runTest(
      "Missing analysis returns 404",
      async () => {
        const res =
          await executeController(
            getAIAnalysis
          );

        assert.equal(
          res.statusCode,
          404
        );

        assert.equal(
          res.body.code,
          "AI_ANALYSIS_NOT_FOUND"
        );
      }
    );

    await runTest(
      "Missing strategy returns 404",
      async () => {
        const res =
          await executeController(
            getAIStrategy
          );

        assert.equal(
          res.statusCode,
          404
        );
      }
    );

    await runTest(
      "Local insights available without cache",
      async () => {
        const res =
          await executeController(
            getAIInsights
          );

        assert.equal(
          res.statusCode,
          200
        );

        assert.equal(
          res.body.cached,
          false
        );

        assert.equal(
          res.body.source,
          "rule_based_insights"
        );

        assert.equal(mockWrites, 0);
      }
    );

    // ======================================
    // GENERATION TESTS
    // ======================================

    await runTest(
      "AI analysis generated successfully",
      async () => {
        const res =
          await executeController(
            generateAIAnalysis
          );

        assert.equal(
          res.statusCode,
          200
        );

        assert.equal(
          res.body.success,
          true
        );

        assert.equal(
          res.body.cached,
          false
        );

        assert.equal(
          res.body.source,
          "rule_based"
        );

        assert.ok(res.body.analysis);
        assert.ok(res.body.insights);
        assert.ok(res.body.strategy);

        assert.equal(mockWrites, 1);
      }
    );

    await runTest(
      "Repeated generation uses cache",
      async () => {
        const res =
          await executeController(
            generateAIAnalysis
          );

        assert.equal(
          res.statusCode,
          200
        );

        assert.equal(
          res.body.cached,
          true
        );

        assert.equal(mockWrites, 1);
      }
    );

    // ======================================
    // SAVED ANALYSIS TESTS
    // ======================================

    await runTest(
      "Saved recommendations retrieved",
      async () => {
        const res =
          await executeController(
            getAIAnalysis
          );

        assert.equal(
          res.statusCode,
          200
        );

        assert.equal(
          res.body.cached,
          true
        );

        assert.equal(
          res.body.analysis.overallScore,
          78
        );
      }
    );

    await runTest(
      "Saved insights retrieved",
      async () => {
        const res =
          await executeController(
            getAIInsights
          );

        assert.equal(
          res.statusCode,
          200
        );

        assert.equal(
          res.body.cached,
          true
        );

        assert.ok(res.body.insights);
      }
    );

    await runTest(
      "Saved strategy retrieved",
      async () => {
        const res =
          await executeController(
            getAIStrategy
          );

        assert.equal(
          res.statusCode,
          200
        );

        assert.equal(
          res.body.strategy.phases.length,
          4
        );
      }
    );

    // ======================================
    // SECURITY TESTS
    // ======================================

    await runTest(
      "Invalid audit ID rejected",
      async () => {
        const res =
          await executeController(
            generateAIAnalysis,
            {
              params: {
                auditId: "invalid-id",
              },
            }
          );

        assert.equal(
          res.statusCode,
          400
        );

        assert.equal(
          res.body.code,
          "INVALID_ID"
        );
      }
    );

    await runTest(
      "Cross-user generation rejected",
      async () => {
        const res =
          await executeController(
            generateAIAnalysis,
            {
              user: {
                _id: otherUserId,
              },
            }
          );

        assert.equal(
          res.statusCode,
          404
        );

        assert.equal(
          res.body.code,
          "AUDIT_NOT_FOUND"
        );
      }
    );

    await runTest(
      "Cross-user reads rejected",
      async () => {
        const controllers = [
          getAIAnalysis,
          getAIInsights,
          getAIStrategy,
        ];

        for (const controller of controllers) {
          const res =
            await executeController(
              controller,
              {
                user: {
                  _id: otherUserId,
                },
              }
            );

          assert.equal(
            res.statusCode,
            404
          );

          assert.equal(
            res.body.code,
            "AUDIT_NOT_FOUND"
          );
        }
      }
    );

    await runTest(
      "Failed audit generation rejected",
      async () => {
        const originalStatus =
          sampleAudit.status;

        sampleAudit.status = "failed";

        try {
          const res =
            await executeController(
              generateAIAnalysis
            );

          assert.equal(
            res.statusCode,
            409
          );

          assert.equal(
            res.body.code,
            "AUDIT_NOT_READY"
          );
        } finally {
          sampleAudit.status =
            originalStatus;
        }
      }
    );

    await runTest(
      "Private responses disable HTTP caching",
      async () => {
        const res =
          await executeController(
            getAIAnalysis
          );

        assert.equal(
          res.headers["cache-control"],
          "no-store"
        );
      }
    );

    await runTest(
      "Expired analysis returns 404",
      async () => {
        storedRecord.expiresAt =
          new Date(Date.now() - 1000);

        const res =
          await executeController(
            getAIAnalysis
          );

        assert.equal(
          res.statusCode,
          404
        );
      }
    );

    await runTest(
      "Unexpected errors are safely handled",
      async () => {
        const currentFindOne =
          Audit.findOne;

        Audit.findOne = () => {
          throw new Error(
            "Private internal database details"
          );
        };

        try {
          const res =
            await executeController(
              getAIAnalysis
            );

          assert.equal(
            res.statusCode,
            500
          );

          assert.equal(
            res.body.code,
            "AI_INTERNAL_ERROR"
          );

          assert.equal(
            JSON.stringify(res.body)
              .includes(
                "Private internal database details"
              ),
            false
          );
        } finally {
          Audit.findOne =
            currentFindOne;
        }
      }
    );

    // ======================================
    // FINAL SUMMARY
    // ======================================

    console.log("\n====================================");
    console.log("          TEST SUMMARY");
    console.log("====================================");

    console.log(
      "Total Tests:",
      passed + failed
    );

    console.log("Passed:", passed);

    console.log("Failed:", failed);

    console.log(
      "Mock Database Writes:",
      mockWrites
    );

    console.log("Real Database Writes: 0");

    console.log("Gemini API Calls: 0");

    if (failed === 0) {
      console.log(
        "\nAll AI Assistant Controller Tests Passed!"
      );
    } else {
      process.exitCode = 1;
    }

  } finally {
    Audit.findOne =
      originalAuditFindOne;

    AIAnalysis.findOne =
      originalCacheFindOne;

    AIAnalysis.findOneAndUpdate =
      originalCacheUpdate;

    for (const key of Object.keys(originalEnv)) {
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
    "AI Controller Test Failed:",
    error.message
  );

  process.exitCode = 1;
});