const fs = require("node:fs/promises");
const path = require("node:path");
const assert = require("node:assert/strict");

const {
  generatePDFReport,
  validateReportData,
  prepareReportData,
} = require("./services/pdfReportService");

const {
  categories,
} = require("./config/pdfConfig");

// Sample category data
const createCategory = (
  score,
  label
) => ({
  score,
  status: "partial",

  summary:
    `${label} automated assessment completed with additional verification required.`,

  checks: [
    {
      name: `${label} Basic Check`,
      status: "passed",
      message: "Basic requirement satisfied.",
      severity: "low",
    },
    {
      name: `${label} Improvement Check`,
      status: "warning",
      message: "An improvement opportunity was detected.",
      recommendation:
        "Review the configuration and implement appropriate improvements.",
      severity: "medium",
    },
    {
      name: `${label} Advanced Verification`,
      status: "not_tested",
      message:
        "Additional manual verification is required.",
    },
  ],

  metrics: {},
});

// Sample audit
const audit = {
  _id: "6b360c60c8f10480e6b33979",

  url: "https://www.wikipedia.org",

  finalUrl: "https://www.wikipedia.org/",

  domain: "www.wikipedia.org",

  websiteTitle: "Wikipedia - Sample Test Report",

  status: "partial",

  progress: 100,

  overallScore: 85,

  healthStatus: "good",

  availableWeight: 100,

  seo: createCategory(88, "SEO"),

  performance: createCategory(
    88,
    "Performance"
  ),

  accessibility: createCategory(
    80,
    "Accessibility"
  ),

  mobile: createCategory(
    92,
    "Mobile Responsiveness"
  ),

  security: createCategory(
    71,
    "Security"
  ),

  content: createCategory(
    94,
    "Content Quality"
  ),

  checkStatistics: {
    totalChecks: 18,
    passedChecks: 6,
    failedChecks: 0,
    warningChecks: 6,
    notTestedChecks: 6,
    testedChecks: 12,
    coverage: 66.67,
  },

  issueSummary: {
    total: 6,
    critical: 0,
    high: 0,
    medium: 6,
    low: 0,
  },

  summary:
    "This is a synthetic test audit created to verify professional PDF report generation. It is not a new live assessment of Wikipedia.",

  duration: 1200,

  createdAt: new Date(),

  completedAt: new Date(),
};

// Generate category score records
audit.categoryScores = categories.map(
  (category) => ({
    category: category.key,
    label: category.label,
    score: audit[category.key].score,
    weight: category.weight,
    status: "partial",

    weightedContribution:
      (
        audit[category.key].score *
        category.weight
      ) / 100,
  })
);

// Generate sample recommendations
audit.recommendations = categories.map(
  (category) => ({
    title: `${category.label} Improvement`,

    description:
      "Review the recorded warning and verify the appropriate improvement.",

    category: category.key,

    priority: "medium",
  })
);

audit.totalRecommendations =
  audit.recommendations.length;

// Mock AI analysis
const analysis = {
  source: "generative_ai",

  provider: "gemini",

  model: "mock-test-model",

  fallbackUsed: false,

  overallScore: audit.overallScore,

  auditStatus: audit.status,

  generatedAt: new Date(),

  recommendations:
    audit.recommendations.map(
      (item, index) => ({
        ...item,

        evidenceId: `E${index + 1}`,

        evidence:
          "Synthetic warning finding for PDF testing.",

        evidenceStatus: "warning",

        aiEnhanced: index === 0,

        aiAdvice:
          index === 0
            ? {
                title:
                  "Review SEO Configuration",

                explanation:
                  "Sample supplementary AI advice for testing report layout.",

                actionSteps: [
                  "Review the original finding.",
                  "Inspect the relevant configuration.",
                  "Test changes before deployment.",
                ],

                expectedBenefit:
                  "Potential improvement in technical website quality.",

                verification:
                  "Repeat the relevant audit check.",

                source: "generative_ai",

                scope: "category_level_advice",
              }
            : null,
      })
    ),

  limitations: [
    "This AI analysis contains mock data for PDF testing only.",
  ],
};

// Create implementation tasks
const implementationTasks =
  analysis.recommendations.map(
    (item) => ({
      taskId: `TASK-${item.evidenceId}`,

      evidenceId: item.evidenceId,

      title: item.title,

      category: item.category,

      priority: item.priority,

      finding: item.evidence,

      evidenceStatus: item.evidenceStatus,

      objective: item.description,

      responsibleRole: "Web Developer",

      status: "pending",

      source: "audit_check",

      aiEnhanced: item.aiEnhanced,

      implementationSteps: [
        "Review the audit finding.",
        "Implement an appropriate improvement.",
        "Test the change.",
        "Repeat the audit check.",
      ],

      supplementaryAIAdvice:
        item.aiAdvice,

      expectedOutcome:
        "Address the recorded improvement opportunity.",

      verification: {
        method: "repeat_audit_check",

        description:
          "Run the relevant audit check again.",

        status: "not_verified",
      },

      guaranteedImprovement: false,
    })
  );

// Mock optimization strategy
const strategy = {
  overallScore: audit.overallScore,

  auditStatus: audit.status,

  objective:
    "Improve website quality through evidence-based implementation and verification.",

  phases: [
    {
      phase: 1,

      title: "Immediate Priorities",

      suggestedTimeline: "1-2 days",

      status: "not_required",

      tasks: [],
    },
    {
      phase: 2,

      title: "Core Improvements",

      suggestedTimeline: "3-7 days",

      status: "pending",

      tasks: implementationTasks,
    },
    {
      phase: 3,

      title: "Additional Refinements",

      suggestedTimeline: "1-2 weeks",

      status: "not_required",

      tasks: [],
    },
    {
      phase: 4,

      title: "Verification and Follow-up",

      suggestedTimeline:
        "After implementation",

      status: "pending",

      tasks: [
        {
          taskId: "VERIFY-FINAL",

          title: "Run Follow-up Audit",

          category: "general",

          priority: "medium",

          objective:
            "Compare the evaluated results after improvements.",

          responsibleRole: "QA Engineer",

          status: "pending",

          source: "rule_based_insights",

          aiEnhanced: false,
        },
      ],
    },
  ],

  successCriteria: {
    baselineScore: audit.overallScore,

    baselineCoverage:
      audit.checkStatistics.coverage,

    criteria: [
      {
        title: "Resolve Recorded Findings",

        measurement:
          "Repeat the relevant failed or warning checks.",
      },
      {
        title: "Improve Audit Completeness",

        measurement:
          "Evaluate previously untested checks where possible.",
      },
      {
        title: "Compare Audit Results",

        measurement:
          "Compare scores and coverage after implementation.",
      },
    ],

    guaranteedScoreIncrease: false,
  },

  limitations: [
    "This roadmap uses synthetic test data.",
    "No website changes have been performed.",
  ],
};

// Validate generated PDF
const validatePDFBuffer = (buffer) => {
  assert.ok(
    Buffer.isBuffer(buffer),
    "PDF must be a Buffer."
  );

  assert.ok(
    buffer.length > 0,
    "PDF must not be empty."
  );

  assert.equal(
    buffer.subarray(0, 5).toString(),
    "%PDF-",
    "Invalid PDF signature."
  );

  assert.ok(
    buffer
      .subarray(-1024)
      .toString()
      .includes("%%EOF"),

    "PDF end marker is missing."
  );

  assert.ok(
    buffer.length <= 20 * 1024 * 1024,
    "PDF exceeds maximum output size."
  );
};

// Generate and save test report
const generateTestReport = async (
  filename,
  options = {}
) => {
  const startTime = Date.now();

  const buffer = await generatePDFReport(
    audit,
    options
  );

  validatePDFBuffer(buffer);

  const filePath = path.join(
    __dirname,
    filename
  );

  await fs.writeFile(
    filePath,
    buffer
  );

  console.log(`PASS: ${filename}`);

  console.log(
    `File Size: ${(buffer.length / 1024).toFixed(2)} KB`
  );

  console.log(
    `Generation Time: ${Date.now() - startTime} ms`
  );

  console.log(
    `Saved To: ${filePath}`
  );

  console.log("--------------------------------");
};

// Main test runner
const runTests = async () => {
  console.log(
    "================================"
  );

  console.log(
    "AUDITAI PROFESSIONAL PDF TESTS"
  );

  console.log(
    "================================"
  );

  // Test 1: Audit validation
  assert.equal(
    validateReportData(audit),
    true
  );

  console.log(
    "PASS: Audit Data Validation"
  );

  // Test 2: Report preparation
  const prepared = prepareReportData(
    audit,
    {
      analysis,
      strategy,
    }
  );

  assert.equal(
    prepared.includeDetailedFindings,
    true
  );

  assert.equal(
    prepared.includeRecommendations,
    true
  );

  assert.equal(
    prepared.includeRoadmap,
    true
  );

  console.log(
    "PASS: Report Data Preparation"
  );

  // Test 3: Complete professional report
  await generateTestReport(
    "test-professional-report.pdf",
    {
      analysis,
      strategy,
    }
  );

  // Test 4: Report without AI
  await generateTestReport(
    "test-rule-based-report.pdf"
  );

  // Test 5: Compact report
  await generateTestReport(
    "test-compact-report.pdf",
    {
      includeDetailedFindings: false,
      includeRecommendations: false,
      includeRoadmap: false,
    }
  );

  // Test 6: Invalid audit
  await assert.rejects(
    () => generatePDFReport(null),
    /Valid audit data/
  );

  console.log(
    "PASS: Invalid Audit Rejected"
  );

  // Test 7: Running audit
  await assert.rejects(
    () =>
      generatePDFReport({
        ...audit,
        status: "running",
      }),

    /Only completed or partial/
  );

  console.log(
    "PASS: Running Audit Rejected"
  );

  // Test 8: Invalid score
  await assert.rejects(
    () =>
      generatePDFReport({
        ...audit,
        overallScore: 150,
      }),

    /Invalid overall audit score/
  );

  console.log(
    "PASS: Invalid Score Rejected"
  );

  // Test 9: Missing website URL
  await assert.rejects(
    () =>
      generatePDFReport({
        ...audit,
        url: "",
      }),

    /Website URL is required/
  );

  console.log(
    "PASS: Missing URL Rejected"
  );

  // Test 10: Mismatched AI analysis
  await assert.rejects(
    () =>
      generatePDFReport(audit, {
        analysis: {
          ...analysis,
          overallScore: 50,
        },
      }),

    /AI analysis does not match/
  );

  console.log(
    "PASS: Mismatched AI Analysis Rejected"
  );

  // Test 11: Mismatched strategy
  await assert.rejects(
    () =>
      generatePDFReport(audit, {
        strategy: {
          ...strategy,
          auditStatus: "completed",
        },
      }),

    /Optimization strategy does not match/
  );

  console.log(
    "PASS: Mismatched Strategy Rejected"
  );

  // Test 12: Invalid report options
  await assert.rejects(
    () =>
      generatePDFReport(
        audit,
        null
      ),

    /Invalid PDF report options/
  );

  console.log(
    "PASS: Invalid Options Rejected"
  );

  console.log(
    "================================"
  );

  console.log(
    "ALL 12 PROFESSIONAL PDF TESTS PASSED"
  );

  console.log(
    "================================"
  );
};

runTests().catch((error) => {
  console.error(
    "PDF TEST FAILED:"
  );

  console.error(error);

  process.exitCode = 1;
});