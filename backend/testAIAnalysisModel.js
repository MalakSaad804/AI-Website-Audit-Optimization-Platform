const assert = require("node:assert/strict");

const mongoose = require("mongoose");

const AIAnalysis = require(
  "./models/AIAnalysis"
);

// ==========================================
// SAMPLE ANALYSIS
// ==========================================

const sampleData = {
  user: new mongoose.Types.ObjectId(),

  audit: new mongoose.Types.ObjectId(),

  version: "1.0",

  auditFingerprint: "a".repeat(64),

  source: "generative_ai",

  provider: "gemini",

  model: "gemini-3.5-flash-lite",

  fallbackUsed: false,

  overallScore: 78,

  coverage: 56,

  auditStatus: "partial",

  analysis: {
    success: true,
    recommendations: [],
  },

  insights: {
    success: true,
    strengths: [],
  },

  strategy: {
    success: true,
    phases: [],
  },

  totalRecommendations: 3,

  aiEnhancedRecommendations: 1,

  totalStrategyTasks: 9,

  usage: {
    inputTokens: 100,
    outputTokens: 50,
    totalTokens: 150,
  },

  generationDuration: 2500,

  expiresAt: new Date(
    Date.now() + 24 * 60 * 60 * 1000
  ),
};

// ==========================================
// TEST RUNNER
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
// VALIDATION TESTS
// ==========================================

const runTests = async () => {
  console.log("====================================");
  console.log("       AI ANALYSIS MODEL");
  console.log("====================================\n");

  await runTest(
    "Valid AI analysis accepted",
    async () => {
      const document =
        new AIAnalysis(sampleData);

      await document.validate();
    }
  );

  await runTest(
    "Missing user rejected",
    async () => {
      const document = new AIAnalysis({
        ...sampleData,
        user: undefined,
      });

      await assert.rejects(
        () => document.validate(),
        /user/
      );
    }
  );

  await runTest(
    "Missing audit rejected",
    async () => {
      const document = new AIAnalysis({
        ...sampleData,
        audit: undefined,
      });

      await assert.rejects(
        () => document.validate(),
        /audit/
      );
    }
  );

  await runTest(
    "Invalid source rejected",
    async () => {
      const document = new AIAnalysis({
        ...sampleData,
        source: "unknown",
      });

      await assert.rejects(
        () => document.validate(),
        /source/
      );
    }
  );

  await runTest(
    "Invalid provider rejected",
    async () => {
      const document = new AIAnalysis({
        ...sampleData,
        provider: "unknown",
      });

      await assert.rejects(
        () => document.validate(),
        /provider/
      );
    }
  );

  await runTest(
    "Invalid fingerprint rejected",
    async () => {
      const document = new AIAnalysis({
        ...sampleData,
        auditFingerprint: "invalid",
      });

      await assert.rejects(
        () => document.validate(),
        /auditFingerprint/
      );
    }
  );

  await runTest(
    "Invalid overall score rejected",
    async () => {
      const document = new AIAnalysis({
        ...sampleData,
        overallScore: 150,
      });

      await assert.rejects(
        () => document.validate(),
        /overallScore/
      );
    }
  );

  await runTest(
    "Invalid coverage rejected",
    async () => {
      const document = new AIAnalysis({
        ...sampleData,
        coverage: -10,
      });

      await assert.rejects(
        () => document.validate(),
        /coverage/
      );
    }
  );

  await runTest(
    "Failed audit status rejected",
    async () => {
      const document = new AIAnalysis({
        ...sampleData,
        auditStatus: "failed",
      });

      await assert.rejects(
        () => document.validate(),
        /auditStatus/
      );
    }
  );

  await runTest(
    "Missing strategy rejected",
    async () => {
      const document = new AIAnalysis({
        ...sampleData,
        strategy: undefined,
      });

      await assert.rejects(
        () => document.validate(),
        /strategy/
      );
    }
  );

  await runTest(
    "Valid cache recognized",
    () => {
      const document =
        new AIAnalysis(sampleData);

      assert.equal(
        document.isCacheValid(
          sampleData.auditFingerprint
        ),
        true
      );
    }
  );

  await runTest(
    "Expired cache rejected",
    () => {
      const document = new AIAnalysis({
        ...sampleData,
        expiresAt: new Date(
          Date.now() - 1000
        ),
      });

      assert.equal(
        document.isCacheValid(
          sampleData.auditFingerprint
        ),
        false
      );
    }
  );

  await runTest(
    "Changed fingerprint invalidates cache",
    () => {
      const document =
        new AIAnalysis(sampleData);

      assert.equal(
        document.isCacheValid(
          "b".repeat(64)
        ),
        false
      );
    }
  );

  await runTest(
    "Changed version invalidates cache",
    () => {
      const document =
        new AIAnalysis(sampleData);

      assert.equal(
        document.isCacheValid(
          sampleData.auditFingerprint,
          "2.0"
        ),
        false
      );
    }
  );

  await runTest(
    "Unique user-audit index defined",
    () => {
      const indexes =
        AIAnalysis.schema.indexes();

      assert.ok(
        indexes.some(
          ([fields, options]) =>
            fields.user === 1 &&
            fields.audit === 1 &&
            options.unique === true
        )
      );
    }
  );

  await runTest(
    "Cache expiration index defined",
    () => {
      const indexes =
        AIAnalysis.schema.indexes();

      assert.ok(
        indexes.some(
          ([fields, options]) =>
            fields.expiresAt === 1 &&
            options.expireAfterSeconds === 0
        )
      );
    }
  );

  await runTest(
    "Rule-based analysis accepted",
    async () => {
      const document = new AIAnalysis({
        ...sampleData,

        source: "rule_based",

        provider: "local",

        model: null,

        fallbackUsed: true,

        fallbackReason: "AI_RATE_LIMIT",

        aiEnhancedRecommendations: 0,

        usage: {
          inputTokens: null,
          outputTokens: null,
          totalTokens: null,
        },
      });

      await document.validate();
    }
  );

  console.log("\n====================================");
  console.log("          TEST SUMMARY");
  console.log("====================================");

  console.log("Total Tests:", passed + failed);
  console.log("Passed:", passed);
  console.log("Failed:", failed);

  console.log("Database Writes: 0");
  console.log("Gemini API Calls: 0");

  if (failed === 0) {
    console.log(
      "\nAll AI Analysis Model Tests Passed!"
    );
  } else {
    process.exitCode = 1;
  }
};

runTests().catch((error) => {
  console.error(error.message);

  process.exitCode = 1;
});