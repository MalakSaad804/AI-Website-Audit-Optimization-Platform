const config = require("../config/pdfConfig");

const {
  safeText,
  formatDate,
  ensureSpace,
  drawDivider,
  drawPageHeading,
  drawSectionHeading,
  drawParagraph,
  drawInformationRow,
  drawScoreCardsGrid,
  drawNotice,
  drawBulletList,
} = require("./pdfComponents");

const {
  colors,
  categories,
  priorities,
  limits,
  disclaimers,
} = config;

// Get category label
const getCategoryLabel = (category) => {
  return (
    categories.find(
      (item) => item.key === category
    )?.label || "Unknown Category"
  );
};

// Check whether supplementary AI advice exists
const hasAIAdvice = (recommendation) => {
  return Boolean(
    recommendation?.aiEnhanced === true &&
    recommendation?.aiAdvice &&
    typeof recommendation.aiAdvice === "object" &&
    recommendation.aiAdvice.source === "generative_ai"
  );
};

// Sort recommendations by priority
const sortRecommendations = (
  recommendations = []
) => {
  if (!Array.isArray(recommendations)) {
    return [];
  }

  return [...recommendations].sort(
    (first, second) => {
      const firstRank =
        priorities[first?.priority]?.rank ?? 99;

      const secondRank =
        priorities[second?.priority]?.rank ?? 99;

      if (firstRank !== secondRank) {
        return firstRank - secondRank;
      }

      return String(first?.title || "").localeCompare(
        String(second?.title || "")
      );
    }
  );
};

// Calculate recommendation statistics
const getRecommendationStatistics = (
  recommendations = []
) => {
  const stats = {
    total: 0,
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    unknown: 0,
    aiEnhanced: 0,
    ruleBased: 0,
  };

  if (!Array.isArray(recommendations)) {
    return stats;
  }

  stats.total = recommendations.length;

  recommendations.forEach((item) => {
    if (
      ["critical", "high", "medium", "low"]
        .includes(item?.priority)
    ) {
      stats[item.priority]++;
    } else {
      stats.unknown++;
    }

    if (hasAIAdvice(item)) {
      stats.aiEnhanced++;
    } else {
      stats.ruleBased++;
    }
  });

  return stats;
};

// Select recommendation source
const getReportRecommendations = (
  audit,
  analysis = null
) => {
  if (
    analysis &&
    Array.isArray(analysis.recommendations)
  ) {
    return analysis.recommendations;
  }

  return Array.isArray(audit.recommendations)
    ? audit.recommendations
    : [];
};

// Draw recommendation statistics
const drawRecommendationOverview = (
  doc,
  recommendations
) => {
  const stats = getRecommendationStatistics(
    recommendations
  );

  drawSectionHeading(
    doc,
    "Recommendation Overview"
  );

  drawScoreCardsGrid(doc, [
    {
      label: "Total Recommendations",
      value: String(stats.total),
      color: colors.primary,
    },

    {
      label: "AI Enhanced",
      value: String(stats.aiEnhanced),
      color: colors.accent,
    },

    {
      label: "Without AI Advice",
      value: String(stats.ruleBased),
      color: colors.muted,
    },

    {
      label: "Critical Priority",
      value: String(stats.critical),
      color: colors.critical,
    },

    {
      label: "High Priority",
      value: String(stats.high),
      color: colors.danger,
    },

    {
      label: "Medium Priority",
      value: String(stats.medium),
      color: colors.warning,
    },

    {
      label: "Low Priority",
      value: String(stats.low),
      color: colors.accent,
    },
  ]);

  if (stats.unknown > 0) {
    drawInformationRow(
      doc,
      "Unrecognized Priority",
      stats.unknown
    );
  }
};

// Draw supplementary AI advice
const drawAIAdvice = (doc, recommendation) => {
  if (!hasAIAdvice(recommendation)) {
    return;
  }

  const advice = recommendation.aiAdvice;

  ensureSpace(doc, 100);

  drawSectionHeading(
    doc,
    "Supplementary AI Advice"
  );

  if (advice.title) {
    drawParagraph(doc, advice.title, {
      bold: true,
      fontSize: 12,
      color: colors.accent,
    });
  }

  if (advice.explanation) {
    drawParagraph(
      doc,
      advice.explanation
    );
  }

  if (
    Array.isArray(advice.actionSteps) &&
    advice.actionSteps.length > 0
  ) {
    drawParagraph(
      doc,
      "Suggested Implementation Steps",
      {
        bold: true,
        color: colors.primary,
      }
    );

    drawBulletList(
      doc,
      advice.actionSteps.slice(0, 6)
    );

    if (advice.actionSteps.length > 6) {
      drawParagraph(
        doc,
        "Additional action steps were omitted due to the report content limit.",
        {
          color: colors.muted,
          fontSize: 9,
        }
      );
    }
  }

  if (advice.expectedBenefit) {
    drawParagraph(
      doc,
      "Potential Benefit",
      {
        bold: true,
        color: colors.success,
      }
    );

    drawParagraph(
      doc,
      advice.expectedBenefit
    );
  }

  if (advice.verification) {
    drawParagraph(
      doc,
      "Verification Instructions",
      {
        bold: true,
        color: colors.primary,
      }
    );

    drawParagraph(
      doc,
      advice.verification
    );
  }

  drawNotice(
    doc,
    "Human Review Required",
    "This is supplementary category-level AI advice. It must be reviewed against the original audit evidence before implementation.",
    "warning"
  );
};

// Draw individual recommendation
const drawRecommendation = (
  doc,
  recommendation,
  index
) => {
  const item = recommendation || {};

  const priority =
    priorities[item.priority] || {
      label: "Unknown",
      color: colors.muted,
    };

  ensureSpace(doc, 125);

  drawParagraph(
    doc,
    `${index + 1}. ${safeText(
      item.title,
      limits.maxTitleLength
    )}`,
    {
      bold: true,
      fontSize: 14,
      color: colors.primary,
    }
  );

  drawInformationRow(
    doc,
    "Category",
    getCategoryLabel(item.category)
  );

  drawParagraph(
    doc,
    `Priority: ${priority.label}`,
    {
      bold: true,
      color: priority.color,
    }
  );

  drawInformationRow(
    doc,
    "Source",
    hasAIAdvice(item)
      ? "Audit finding with supplementary AI advice"
      : "Rule-based audit recommendation"
  );

  if (item.evidenceId) {
    drawInformationRow(
      doc,
      "Evidence ID",
      item.evidenceId
    );
  }

  if (item.evidenceStatus) {
    drawInformationRow(
      doc,
      "Evidence Status",
      item.evidenceStatus
    );
  }

  if (item.evidence) {
    drawParagraph(
      doc,
      "Original Audit Evidence",
      {
        bold: true,
        color: colors.primary,
      }
    );

    drawParagraph(
      doc,
      item.evidence
    );
  }

  drawParagraph(
    doc,
    "Recommended Solution",
    {
      bold: true,
      color: colors.accent,
    }
  );

  drawParagraph(
    doc,
    item.description
  );

  if (hasAIAdvice(item)) {
    drawAIAdvice(doc, item);
  }

  drawDivider(doc);
};

// Draw AI source information
const drawAISourceInformation = (
  doc,
  analysis
) => {
  drawSectionHeading(
    doc,
    "Analysis Source"
  );

  if (!analysis) {
    drawNotice(
      doc,
      "Rule-Based Recommendations",
      "No AI analysis was supplied for this report. Recommendations are based on recorded audit findings.",
      "info"
    );

    return;
  }

  const isGenerative =
    analysis.source === "generative_ai";

  drawInformationRow(
    doc,
    "Analysis Type",
    isGenerative
      ? "Generative AI Enhanced"
      : "Rule-Based Analysis"
  );

  drawInformationRow(
    doc,
    "Provider",
    analysis.provider || "Local"
  );

  if (analysis.model) {
    drawInformationRow(
      doc,
      "AI Model",
      analysis.model
    );
  }

  if (analysis.generatedAt) {
    drawInformationRow(
      doc,
      "Generated At",
      formatDate(analysis.generatedAt)
    );
  }

  if (analysis.fallbackUsed) {
    drawNotice(
      doc,
      "Rule-Based Fallback",
      "Generative AI was unavailable or could not provide a validated response. Local audit recommendations were used instead.",
      "info"
    );
  }

  if (isGenerative) {
    drawNotice(
      doc,
      "AI Advice Disclaimer",
      disclaimers.ai,
      "warning"
    );
  }
};

// Main recommendations section
const drawRecommendations = (
  doc,
  audit,
  analysis = null
) => {
  const recommendations =
    getReportRecommendations(
      audit,
      analysis
    );

  doc.addPage();

  drawPageHeading(
    doc,
    "Recommendations & AI Advice",
    "Prioritized website improvement opportunities."
  );

  drawRecommendationOverview(
    doc,
    recommendations
  );

  drawAISourceInformation(
    doc,
    analysis
  );

  doc.addPage();

  drawPageHeading(
    doc,
    "Detailed Recommendations",
    "Original audit findings and suggested improvements."
  );

  if (recommendations.length === 0) {
    drawNotice(
      doc,
      "No Recorded Recommendations",
      "No recommendations are available for this audit. This does not establish that the website is free of issues.",
      "info"
    );

    return;
  }

  const sorted = sortRecommendations(
    recommendations
  );

  const visible = sorted.slice(
    0,
    limits.maxRecommendations
  );

  visible.forEach((item, index) => {
    drawRecommendation(
      doc,
      item,
      index
    );
  });

  if (sorted.length > visible.length) {
    drawNotice(
      doc,
      "Report Content Limit",
      `${sorted.length - visible.length} additional recommendations were omitted due to the report content limit.`,
      "warning"
    );
  }

  drawNotice(
    doc,
    "Expected Results",
    disclaimers.improvement,
    "info"
  );
};

module.exports = {
  getCategoryLabel,
  hasAIAdvice,
  sortRecommendations,
  getRecommendationStatistics,
  getReportRecommendations,
  drawRecommendationOverview,
  drawAIAdvice,
  drawRecommendation,
  drawAISourceInformation,
  drawRecommendations,
};