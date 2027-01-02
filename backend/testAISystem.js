const fs = require("node:fs");
const path = require("node:path");

const {
  spawnSync,
} = require("node:child_process");

// ==========================================
// AI SERVICE FILES
// ==========================================

const serviceFiles = [
  "services/aiProviderService.js",
  "services/aiFallbackService.js",
  "services/aiEvidenceService.js",
  "services/aiPromptService.js",
  "services/aiJsonService.js",
  "services/aiRecommendationValidator.js",
  "services/aiOrchestratorService.js",
  "services/aiRecommendationService.js",
];

// ==========================================
// AI TEST SUITES
// ==========================================

const testSuites = [
  {
    name: "AI Provider Validation",
    file: "testAIValidation.js",
  },
  {
    name: "Rule-Based Fallback",
    file: "testAIFallback.js",
  },
  {
    name: "Audit Evidence Preparation",
    file: "testAIEvidence.js",
  },
  {
    name: "AI Prompt Engineering",
    file: "testAIPrompt.js",
  },
  {
    name: "Structured JSON Response",
    file: "testAIJson.js",
  },
  {
    name: "AI Recommendation Validation",
    file: "testAIRecommendationValidator.js",
  },
  {
    name: "Automatic Fallback Switching",
    file: "testAIOrchestrator.js",
  },
  {
    name: "AI Recommendation Integration",
    file: "testAIRecommendationService.js",
  },
];

// ==========================================
// TEST CONFIGURATION
// ==========================================

const results = [];

const startTime = Date.now();

const testEnvironment = {
  ...process.env,

  AI_ENABLED: "false",

  GEMINI_API_KEY: "",

  AI_FALLBACK_ENABLED: "true",
};

// ==========================================
// EXECUTE NODE COMMAND
// ==========================================

const executeNode = (args) => {
  const startedAt = Date.now();

  const result = spawnSync(
    process.execPath,
    args,
    {
      cwd: __dirname,

      encoding: "utf8",

      env: testEnvironment,

      timeout: 60000,

      maxBuffer: 5 * 1024 * 1024,

      windowsHide: true,
    }
  );

  return {
    passed:
      result.status === 0 &&
      !result.error,

    duration: Date.now() - startedAt,

    output: result.stdout || "",

    error:
      result.stderr ||
      result.error?.message ||
      "",
  };
};

// ==========================================
// SYNTAX VALIDATION
// ==========================================

const validateSyntax = (file) => {
  const filePath = path.join(
    __dirname,
    file
  );

  if (!fs.existsSync(filePath)) {
    console.error(
      `[FAIL] Missing file: ${file}`
    );

    return false;
  }

  const result = executeNode([
    "--check",
    file,
  ]);

  if (result.passed) {
    console.log(`[PASS] ${file}`);

    return true;
  }

  console.error(`[FAIL] ${file}`);

  console.error(result.error);

  return false;
};

// ==========================================
// RUN TEST SUITE
// ==========================================

const runTestSuite = (suite) => {
  const filePath = path.join(
    __dirname,
    suite.file
  );

  if (!fs.existsSync(filePath)) {
    results.push({
      suite: suite.name,
      status: "FAILED",
      duration: "0 ms",
    });

    console.error(
      `[FAIL] Missing test: ${suite.file}`
    );

    return;
  }

  const result = executeNode([
    suite.file,
  ]);

  results.push({
    suite: suite.name,

    status: result.passed
      ? "PASSED"
      : "FAILED",

    duration: `${result.duration} ms`,
  });

  if (result.passed) {
    console.log(
      `[PASS] ${suite.name} (${result.duration} ms)`
    );
  } else {
    console.error(
      `[FAIL] ${suite.name}`
    );

    console.error(result.output);

    console.error(result.error);
  }
};

// ==========================================
// MAIN TEST RUNNER
// ==========================================

const runAllTests = () => {
  console.log(
    "========================================"
  );

  console.log(
    "       AUDITAI COMPLETE AI SYSTEM"
  );

  console.log(
    "========================================"
  );

  console.log(
    "\n========== SYNTAX VALIDATION ==========\n"
  );

  const allFiles = [
    ...serviceFiles,

    ...testSuites.map(
      (suite) => suite.file
    ),
  ];

  let syntaxPassed = 0;
  let syntaxFailed = 0;

  for (const file of allFiles) {
    if (validateSyntax(file)) {
      syntaxPassed++;
    } else {
      syntaxFailed++;
    }
  }

  console.log(
    "\n========== AUTOMATED TESTS ==========\n"
  );

  for (const suite of testSuites) {
    runTestSuite(suite);
  }

  const passed = results.filter(
    (item) => item.status === "PASSED"
  ).length;

  const failed = results.filter(
    (item) => item.status === "FAILED"
  ).length;

  console.log(
    "\n========== TEST RESULTS ==========\n"
  );

  console.table(results);

  console.log(
    "\n========================================"
  );

  console.log(
    "             FINAL SUMMARY"
  );

  console.log(
    "========================================"
  );

  console.log(
    "AI Service Files:",
    serviceFiles.length
  );

  console.log(
    "Syntax Checks:",
    allFiles.length
  );

  console.log(
    "Syntax Passed:",
    syntaxPassed
  );

  console.log(
    "Syntax Failed:",
    syntaxFailed
  );

  console.log(
    "Test Suites:",
    testSuites.length
  );

  console.log("Suites Passed:", passed);

  console.log("Suites Failed:", failed);

  console.log(
    "Live Gemini Tests: Disabled"
  );

  console.log(
    "Total Duration:",
    Date.now() - startTime,
    "ms"
  );

  if (
    failed === 0 &&
    syntaxFailed === 0
  ) {
    console.log(
      "\nALL AI SYSTEM TESTS PASSED!"
    );

    console.log(
      "AI Recommendation System Ready for API Integration."
    );
  } else {
    console.error(
      "\nAI SYSTEM TESTING FAILED!"
    );

    process.exitCode = 1;
  }
};

// ==========================================
// START TESTING
// ==========================================

runAllTests();