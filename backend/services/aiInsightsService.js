const {
  validateAudit,
} = require("./aiEvidenceService");

const {
  getCategoryInsights,
  getRecommendations,
} = require("./aiFallbackService");

// ==========================================
// CONFIGURATION
// ==========================================

const INSIGHTS_VERSION = "1.0";

const BUSINESS_IMPACTS = {
  seo: {
    area: "Search Visibility",
    description:
      "SEO issues may affect search engine discoverability.",
  },

  performance: {
    area: "User Experience",
    description:
      "Performance issues may affect loading experience and user engagement.",
  },

  accessibility: {
    area: "Inclusive Access",
    description:
      "Accessibility issues may create barriers for some users.",
  },

  mobile: {
    area: "Mobile Experience",
    description:
      "Mobile issues may affect usability on smaller devices.",
  },

  security: {
    area: "Website Protection",
    description:
      "Security configuration issues may weaken protective controls.",
  },

  content: {
    area: "Content Quality",
    description:
      "Content issues may affect clarity and user understanding.",
  },
};

// ==========================================
// SCORE VALIDATION
// ==========================================

const isValidScore = (score) =>
  typeof score === "number" &&
  Number.isFinite(score) &&
  score >= 0 &&
  score <= 100;

// ==========================================
// WEBSITE STRENGTHS
// ==========================================

const generateStrengths = (categories) => {
  return categories
    .filter(
      (item) =>
        isValidScore(item.score) &&
        item.score >= 85
    )
    .sort((a, b) => b.score - a.score)
    .map((item) => ({
      category: item.category,

      label: item.label,

      score: item.score,

      status: item.status,

      title: `Strong evaluated ${item.label} results`,

      description:
        `${item.label} achieved ` +
        `${item.score}/100 across evaluated checks.`,

      requiresVerification:
        item.status !== "completed",
    }));
};

// ==========================================
// WEBSITE WEAKNESSES
// ==========================================

const generateWeaknesses = (categories) => {
  return categories
    .filter(
      (item) =>
        isValidScore(item.score) &&
        item.score < 70
    )
    .sort((a, b) => a.score - b.score)
    .map((item) => ({
      category: item.category,

      label: item.label,

      score: item.score,

      detectedIssues: item.detectedIssues,

      title: `${item.label} requires improvement`,

      description:
        `${item.label} achieved ` +
        `${item.score}/100 across evaluated checks.`,

      priority:
        item.score < 50 ? "high" : "medium",

      improvementPotential:
        item.improvementPotential,
    }));
};

// ==========================================
// IMPROVEMENT OPPORTUNITIES
// ==========================================

const generateOpportunities = (categories) => {
  return categories
    .filter(
      (item) =>
        isValidScore(item.score) &&
        item.improvementPotential > 0
    )
    .sort(
      (a, b) =>
        b.improvementPotential -
        a.improvementPotential
    )
    .map((item, index) => ({
      rank: index + 1,

      category: item.category,

      label: item.label,

      currentScore: item.score,

      categoryWeight: item.weight,

      weightedScoreGap:
        item.improvementPotential,

      detectedIssues:
        item.detectedIssues,

      description:
        `Review verified ${item.label} findings ` +
        "and address relevant recommendations.",

      guaranteedImprovement: false,
    }));
};

// ==========================================
// PRIORITY FINDINGS
// ==========================================

const generatePriorityFindings = (
  recommendations
) => {
  return recommendations
    .filter(
      (item) =>
        item.priority === "critical" ||
        item.priority === "high"
    )
    .map((item) => ({
      title: item.title,

      category: item.category,

      priority: item.priority,

      evidence: item.evidence,

      evidenceStatus:
        item.evidenceStatus,

      recommendedAction:
        item.description,

      source: "audit_check",
    }));
};

// ==========================================
// AUDIT COVERAGE ASSESSMENT
// ==========================================

const generateCoverageAssessment = (audit) => {
  const statistics =
    audit.checkStatistics || {};

  const coverage = isValidScore(
    statistics.coverage
  )
    ? statistics.coverage
    : null;

  let level = "unknown";

  if (coverage !== null) {
    if (coverage >= 90) {
      level = "high";
    } else if (coverage >= 70) {
      level = "moderate";
    } else {
      level = "limited";
    }
  }

  const safeCount = (value) =>
    Number.isInteger(value) && value >= 0
      ? value
      : null;

  return {
    coverage,

    level,

    totalChecks:
      safeCount(statistics.totalChecks),

    testedChecks:
      safeCount(statistics.testedChecks),

    notTestedChecks:
      safeCount(statistics.notTestedChecks),

    auditStatus: audit.status,

    isPartial: audit.status === "partial",

    description:
      coverage === null
        ? "Audit check coverage is unavailable."
        : `${coverage}% of defined audit checks were evaluated.`,

    limitation:
      "Coverage does not represent the percentage of website pages scanned or guarantee audit accuracy.",
  };
};

// ==========================================
// BUSINESS IMPACT INSIGHTS
// ==========================================

const generateBusinessImpacts = (
  categories
) => {
  return categories
    .filter(
      (item) =>
        item.detectedIssues > 0 &&
        BUSINESS_IMPACTS[item.category]
    )
    .map((item) => ({
      category: item.category,

      label: item.label,

      area:
        BUSINESS_IMPACTS[item.category].area,

      potentialImpact:
        BUSINESS_IMPACTS[item.category]
          .description,

      detectedIssues:
        item.detectedIssues,

      score: item.score,

      impactType: "potential",

      verifiedBusinessLoss: false,
    }));
};

// ==========================================
// ADDITIONAL VERIFICATION
// ==========================================

const generateVerificationNeeds = (
  categories
) => {
  return categories
    .filter(
      (item) =>
        item.status !== "completed" ||
        item.notTestedChecks > 0 ||
        item.score === null
    )
    .map((item) => ({
      category: item.category,

      label: item.label,

      status: item.status,

      notTestedChecks:
        item.notTestedChecks,

      recommendedAction:
        `Perform additional ${item.label} checks ` +
        "to improve assessment completeness.",
    }));
};

// ==========================================
// NEXT ACTIONS
// ==========================================

const generateNextActions = (
  findings,
  opportunities,
  verificationNeeds
) => {
  const actions = [];

  if (findings.length > 0) {
    actions.push({
      order: actions.length + 1,

      title: "Address priority findings",

      description:
        `Review ${findings.length} critical or ` +
        "high-priority audit recommendations.",

      priority: "high",
    });
  }

  if (opportunities.length > 0) {
    actions.push({
      order: actions.length + 1,

      title: "Focus on improvement opportunities",

      description:
        `Start with ${opportunities[0].label}, ` +
        "which has the largest estimated weighted score gap.",

      priority: "medium",
    });
  }

  if (verificationNeeds.length > 0) {
    actions.push({
      order: actions.length + 1,

      title: "Complete additional verification",

      description:
        `Review ${verificationNeeds.length} categories ` +
        "requiring additional assessment.",

      priority: "medium",
    });
  }

  actions.push({
    order: actions.length + 1,

    title: "Run a follow-up audit",

    description:
      "Repeat relevant audit checks after implementing improvements.",

    priority: "low",
  });

  return actions;
};

// ==========================================
// MAIN INTELLIGENT INSIGHTS SERVICE
// ==========================================

const generateAuditInsights = (audit) => {
  const startTime = Date.now();

  validateAudit(audit);

  const categories =
    getCategoryInsights(audit);

  const recommendations =
    getRecommendations(audit);

  const strengths =
    generateStrengths(categories);

  const weaknesses =
    generateWeaknesses(categories);

  const opportunities =
    generateOpportunities(categories);

  const priorityFindings =
    generatePriorityFindings(
      recommendations
    );

  const coverageAssessment =
    generateCoverageAssessment(audit);

  const businessImpacts =
    generateBusinessImpacts(categories);

  const verificationNeeds =
    generateVerificationNeeds(categories);

  const nextActions =
    generateNextActions(
      priorityFindings,
      opportunities,
      verificationNeeds
    );

  return {
    success: true,

    version: INSIGHTS_VERSION,

    source: "rule_based_insights",

    overallScore: audit.overallScore,

    auditStatus: audit.status,

    strengths,

    weaknesses,

    opportunities,

    priorityFindings,

    coverageAssessment,

    businessImpacts,

    verificationNeeds,

    nextActions,

    statistics: {
      totalStrengths:
        strengths.length,

      totalWeaknesses:
        weaknesses.length,

      totalOpportunities:
        opportunities.length,

      totalPriorityFindings:
        priorityFindings.length,

      totalBusinessImpacts:
        businessImpacts.length,

      categoriesRequiringVerification:
        verificationNeeds.length,
    },

    limitations: [
      "Insights are based on evaluated audit checks.",

      "Potential business impacts are not measured financial or traffic losses.",

      "Weighted score gaps do not guarantee future score improvements.",

      "High category scores do not establish complete compliance.",

      "Rule-based insights do not independently verify new technical findings.",
    ],

    duration: Date.now() - startTime,

    generatedAt:
      new Date().toISOString(),
  };
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  generateAuditInsights,
  generateStrengths,
  generateWeaknesses,
  generateOpportunities,
  generatePriorityFindings,
  generateCoverageAssessment,
  generateBusinessImpacts,
  generateVerificationNeeds,
  generateNextActions,
};