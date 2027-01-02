const assert = require("node:assert/strict");

const {
  prepareAuditEvidence,
  serializeAuditEvidence,
} = require("./services/aiEvidenceService");

// ==========================================
// SAMPLE AUDIT
// ==========================================

const sampleAudit = {
  user: "private-user-id",

  domain: "example.com",

  status: "partial",

  overallScore: 78,

  rawHTML: "<html>Private content</html>",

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
// RUN TESTS
// ==========================================

try {
  console.log("====================================");
  console.log("       AI EVIDENCE SERVICE");
  console.log("====================================");

  const evidence =
    prepareAuditEvidence(sampleAudit);

  const serialized =
    serializeAuditEvidence(sampleAudit);

  console.log("\n========== EVIDENCE ==========\n");

  console.log(
    JSON.stringify(evidence, null, 2)
  );

  assert.equal(evidence.overallScore, 78);

  assert.equal(evidence.auditStatus, "partial");

  assert.equal(
    evidence.statistics.coverage,
    56
  );

  assert.equal(
    evidence.categories.length,
    6
  );

  assert.equal(
    evidence.evidence.length,
    2
  );

  assert.equal(
    evidence.evidence[0].evidenceId,
    "E1"
  );

  assert.equal(
    evidence.evidence[0].priority,
    "high"
  );

  assert.equal(
    evidence.evidenceMetadata.included,
    2
  );

  assert.equal(
    evidence.evidenceMetadata.truncated,
    false
  );

  assert.equal(
    serialized.includes("private-user-id"),
    false
  );

  assert.equal(
    serialized.includes("Private content"),
    false
  );

  assert.equal(
    serialized.includes("example.com"),
    false
  );

  assert.ok(
    evidence.statistics.coverageDefinition
      .includes("defined audit checks")
  );

  assert.throws(
    () => prepareAuditEvidence(null),
    TypeError
  );

  assert.throws(
    () =>
      prepareAuditEvidence({
        status: "failed",
      }),
    /evaluated audits/
  );

  assert.throws(
    () =>
      prepareAuditEvidence({
        status: "partial",
        overallScore: 150,
      }),
    /valid overall audit score/
  );

  console.log("\n========== STATISTICS ==========");

  console.log(
    "Categories:",
    evidence.categories.length
  );

  console.log(
    "Evidence Items:",
    evidence.evidence.length
  );

  console.log(
    "Payload Characters:",
    serialized.length
  );

  console.log("Private User ID Excluded: true");
  console.log("Raw HTML Excluded: true");
  console.log("Domain Excluded: true");

  console.log("\n16 Assertions Passed!");

  console.log(
    "AI Evidence Service Test Passed!"
  );
} catch (error) {
  console.error(
    "\nAI Evidence Service Test Failed!"
  );

  console.error(error.message);

  process.exitCode = 1;
}