const {
  fetchWebsite,
} = require("./websiteFetcher");

const {
  analyzeSEO,
} = require("./seoAnalyzer");

const {
  analyzePerformance,
} = require("./performanceAnalyzer");

const {
  analyzeAccessibility,
} = require("./accessibilityAnalyzer");

const {
  analyzeMobile,
} = require("./mobileAnalyzer");

const {
  analyzeSecurity,
} = require("./securityAnalyzer");

const {
  analyzeContent,
} = require("./contentAnalyzer");

const {
  generateAuditSummary,
} = require("./auditScoringService");

// Safely execute individual analyzer
async function runAnalyzer(
  name,
  analyzer,
  website
) {
  try {
    const result = await analyzer(website);

    return result;
  } catch (error) {
    console.error(
      `${name} analysis failed:`,
      error.message
    );

    return {
      score: null,

      status: "failed",

      summary: `${name} analysis could not be completed.`,

      checks: [],

      metrics: {},
    };
  }
}

// Execute complete website audit
async function runWebsiteAudit(
  inputUrl,
  onProgress = async () => {}
) {
  const startedAt = new Date();

  const startTime = Date.now();

  await onProgress({
    progress: 5,
    currentStep: "Validating website URL",
  });

  await onProgress({
    progress: 10,
    currentStep: "Fetching website content",
  });

  const website = await fetchWebsite(inputUrl);

  const results = {};

  // SEO
  await onProgress({
    progress: 20,
    currentStep: "Analyzing SEO",
  });

  results.seo = await runAnalyzer(
    "SEO",
    analyzeSEO,
    website
  );

  // Performance
  await onProgress({
    progress: 35,
    currentStep: "Analyzing performance",
  });

  results.performance = await runAnalyzer(
    "Performance",
    analyzePerformance,
    website
  );

  // Accessibility
  await onProgress({
    progress: 50,
    currentStep: "Analyzing accessibility",
  });

  results.accessibility = await runAnalyzer(
    "Accessibility",
    analyzeAccessibility,
    website
  );

  // Mobile responsiveness
  await onProgress({
    progress: 65,
    currentStep: "Analyzing mobile responsiveness",
  });

  results.mobile = await runAnalyzer(
    "Mobile Responsiveness",
    analyzeMobile,
    website
  );

  // Security
  await onProgress({
    progress: 75,
    currentStep: "Analyzing website security",
  });

  results.security = await runAnalyzer(
    "Security",
    analyzeSecurity,
    website
  );

  // Content
  await onProgress({
    progress: 85,
    currentStep: "Analyzing content quality",
  });

  results.content = await runAnalyzer(
    "Content",
    analyzeContent,
    website
  );

  // Generate overall score
  await onProgress({
    progress: 95,
    currentStep: "Generating audit summary",
  });

  const auditSummary =
    generateAuditSummary(results);

  const completedAt = new Date();

  const duration = Date.now() - startTime;

  const auditResult = {
    url: inputUrl,

    finalUrl: website.url,

    domain: website.domain,

    websiteTitle:
      results.seo?.metrics?.title || "",

    status: auditSummary.status,

    progress: 100,

    currentStep:
      auditSummary.status === "failed"
        ? "Audit failed"
        : "Audit analysis finished",

    overallScore:
      auditSummary.overallScore,

    healthStatus:
      auditSummary.healthStatus,

    seo: results.seo,

    performance: results.performance,

    accessibility: results.accessibility,

    mobile: results.mobile,

    security: results.security,

    content: results.content,

    issueSummary:
      auditSummary.issueSummary,

    recommendations:
      auditSummary.recommendations,

    categoryScores:
      auditSummary.categoryScores,

    checkStatistics:
      auditSummary.checkStatistics,

    totalRecommendations:
      auditSummary.totalRecommendations,

    availableWeight:
      auditSummary.availableWeight,

    summary:
      auditSummary.summary,

    startedAt,

    completedAt,

    duration,

    errorMessage:
      auditSummary.status === "failed"
        ? "All analysis categories failed."
        : "",
  };

  await onProgress({
    progress: 100,

    currentStep: auditResult.currentStep,
  });

  return auditResult;
}

module.exports = {
  runWebsiteAudit,
};