const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const Audit = require("./models/Audit");
const AIAnalysis = require("./models/AIAnalysis");

const {
  generateAuditFingerprint,
  calculateExpiration,
  getCacheConfig,
  getCacheStatus,
  getOwnedAudit,
  getCachedAnalysis,
  getOrGenerateAnalysis,
} = require("./services/aiCacheService");

// ==========================================
// SAMPLE AUDIT
// ==========================================

const userId = new mongoose.Types.ObjectId();
const auditId = new mongoose.Types.ObjectId();
const otherUserId = new mongoose.Types.ObjectId();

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
// TEST HELPERS
// ==========================================

let passed = 0;
let failed = 0;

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

// ==========================================
// MAIN TEST RUNNER
// ==========================================

const runTests = async () => {
  console.log("====================================");
  console.log("       AI CACHE MANAGEMENT");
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
  // MOCK DATABASE QUERIES
  // ========================================

  Audit.findOne = (filter) => ({
    lean: async () => {
      if (
        String(filter._id) === String(auditId) &&
        String(filter.user) === String(userId)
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
    await runTest(
      "Valid SHA-256 fingerprint generated",
      () => {
        const fingerprint =
          generateAuditFingerprint(sampleAudit);

        assert.match(
          fingerprint,
          /^[a-f0-9]{64}$/
        );
      }
    );

    await runTest(
      "Identical audit fingerprint remains stable",
      () => {
        assert.equal(
          generateAuditFingerprint(sampleAudit),

          generateAuditFingerprint({
            ...sampleAudit,
          })
        );
      }
    );

    await runTest(
      "Changed score invalidates fingerprint",
      () => {
        assert.notEqual(
          generateAuditFingerprint(sampleAudit),

          generateAuditFingerprint({
            ...sampleAudit,
            overallScore: 85,
          })
        );
      }
    );

    await runTest(
      "Changed finding invalidates fingerprint",
      () => {
        const changed = {
          ...sampleAudit,

          seo: {
            ...sampleAudit.seo,

            checks: [
              {
                ...sampleAudit.seo.checks[0],

                message: "Changed finding.",
              },
            ],
          },
        };

        assert.notEqual(
          generateAuditFingerprint(sampleAudit),

          generateAuditFingerprint(changed)
        );
      }
    );

    await runTest(
      "Invalid audit rejected",
      () => {
        assert.throws(
          () => generateAuditFingerprint(null),

          TypeError
        );
      }
    );

    await runTest(
      "AI cache expires after 24 hours",
      () => {
        const now = Date.now();

        assert.equal(
          calculateExpiration(
            "generative_ai",
            now
          ).getTime() - now,

          24 * 60 * 60 * 1000
        );
      }
    );

    await runTest(
      "Fallback cache expires after 15 minutes",
      () => {
        const now = Date.now();

        assert.equal(
          calculateExpiration(
            "rule_based",
            now
          ).getTime() - now,

          15 * 60 * 1000
        );
      }
    );

    await runTest(
      "Invalid configuration uses defaults",
      () => {
        process.env.AI_CACHE_TTL_HOURS =
          "invalid";

        try {
          assert.equal(
            getCacheConfig().ttlHours,
            24
          );
        } finally {
          process.env.AI_CACHE_TTL_HOURS =
            "24";
        }
      }
    );

    await runTest(
      "Audit owner can access audit",
      async () => {
        const result = await getOwnedAudit(
          userId,
          auditId
        );

        assert.equal(
          String(result._id),
          String(auditId)
        );
      }
    );

    await runTest(
      "Different user cannot access audit",
      async () => {
        await assert.rejects(
          () => getOwnedAudit(
            otherUserId,
            auditId
          ),

          {
            code: "AUDIT_NOT_FOUND",
          }
        );
      }
    );

    await runTest(
      "Invalid audit ID rejected",
      async () => {
        await assert.rejects(
          () => getOwnedAudit(
            userId,
            "invalid-id"
          ),

          {
            code: "INVALID_ID",
          }
        );
      }
    );

    await runTest(
      "Missing cache returns null",
      async () => {
        const result =
          await getCachedAnalysis(
            userId,
            auditId
          );

        assert.equal(result, null);
      }
    );

    await runTest(
      "Cache miss generates and stores analysis",
      async () => {
        const result =
          await getOrGenerateAnalysis(
            userId,
            auditId
          );

        assert.equal(result.success, true);

        assert.equal(result.cached, false);

        assert.equal(
          result.source,
          "rule_based"
        );

        assert.equal(mockWrites, 1);

        assert.ok(result.analysis);

        assert.ok(result.insights);

        assert.ok(result.strategy);
      }
    );

    await runTest(
      "Cache hit avoids repeated generation",
      async () => {
        const result =
          await getOrGenerateAnalysis(
            userId,
            auditId
          );

        assert.equal(result.cached, true);

        assert.equal(mockWrites, 1);
      }
    );

    await runTest(
      "Expired cache generates fresh analysis",
      async () => {
        storedRecord.expiresAt = new Date(
          Date.now() - 1000
        );

        const result =
          await getOrGenerateAnalysis(
            userId,
            auditId
          );

        assert.equal(result.cached, false);

        assert.equal(mockWrites, 2);
      }
    );

    await runTest(
      "Cross-user cache access rejected",
      async () => {
        await assert.rejects(
          () => getCachedAnalysis(
            otherUserId,
            auditId
          ),

          {
            code: "AUDIT_NOT_FOUND",
          }
        );
      }
    );

    await runTest(
      "Concurrent duplicate generation rejected",
      async () => {
        storedRecord = null;

        const results = await Promise.allSettled([
          getOrGenerateAnalysis(
            userId,
            auditId
          ),

          getOrGenerateAnalysis(
            userId,
            auditId
          ),
        ]);

        const successful = results.filter(
          (item) => item.status === "fulfilled"
        );

        const rejected = results.filter(
          (item) => item.status === "rejected"
        );

        assert.equal(successful.length, 1);

        assert.equal(rejected.length, 1);

        assert.equal(
          rejected[0].reason.code,
          "AI_GENERATION_IN_PROGRESS"
        );
      }
    );

    await runTest(
      "Generation lock released after completion",
      () => {
        assert.equal(
          getCacheStatus().activeGenerations,
          0
        );
      }
    );

    console.log("\n========== CACHE STATUS ==========\n");

    console.log(getCacheStatus());

    console.log("\n====================================");
    console.log("          TEST SUMMARY");
    console.log("====================================");

    console.log("Total Tests:", passed + failed);
    console.log("Passed:", passed);
    console.log("Failed:", failed);
    console.log("Mock Database Writes:", mockWrites);
    console.log("Real Database Writes: 0");
    console.log("Gemini API Calls: 0");

    if (failed === 0) {
      console.log(
        "\nAll AI Cache Management Tests Passed!"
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
        process.env[key] = originalEnv[key];
      }
    }
  }
};

runTests().catch((error) => {
  console.error(
    "AI Cache Test Failed:",
    error.message
  );

  process.exitCode = 1;
});