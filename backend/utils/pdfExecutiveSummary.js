const config = require("../config/pdfConfig");

const {
  isValidScore,
  formatScore,
  getScoreColor,
  formatDate,
  formatDuration,
  getContentWidth,
  ensureSpace,
  drawPageHeading,
  drawSectionHeading,
  drawParagraph,
  drawInformationRow,
  drawScoreCardsGrid,
  drawProgressBar,
  drawNotice,
} = require("./pdfComponents");

const { colors, fonts, categories, disclaimers } = config;

// Validate statistics
const isValidCount = (value) => {
  return (
    Number.isInteger(value) &&
    value >= 0
  );
};

const formatCount = (value) => {
  return isValidCount(value)
    ? String(value)
    : "N/A";
};

// Draw website information
const drawWebsiteInformation = (doc, audit) => {
  drawSectionHeading(doc, "Website Information");

  drawInformationRow(
    doc,
    "Website",
    audit.websiteTitle || audit.domain
  );

  drawInformationRow(doc, "URL", audit.url);

  if (
    audit.finalUrl &&
    audit.finalUrl !== audit.url
  ) {
    drawInformationRow(
      doc,
      "Final URL",
      audit.finalUrl
    );
  }

  drawInformationRow(doc, "Domain", audit.domain);

  drawInformationRow(
    doc,
    "Audit Status",
    audit.status.toUpperCase()
  );

  drawInformationRow(
    doc,
    "Website Health",
    audit.healthStatus
  );

  drawInformationRow(
    doc,
    "Audit Date",
    formatDate(
      audit.completedAt || audit.createdAt
    )
  );

  drawInformationRow(
    doc,
    "Audit Duration",
    formatDuration(audit.duration)
  );
};

// Draw main statistics cards
const drawExecutiveCards = (doc, audit) => {
  const stats = audit.checkStatistics || {};

  const totalRecommendations =
    audit.totalRecommendations ??
    (
      Array.isArray(audit.recommendations)
        ? audit.recommendations.length
        : null
    );

  drawScoreCardsGrid(doc, [
    {
      label: "Overall Audit Score",
      value: formatScore(audit.overallScore),
      color: getScoreColor(audit.overallScore),
    },

    {
      label: "Audit Coverage",
      value: isValidScore(stats.coverage)
        ? `${stats.coverage}%`
        : "N/A",
      color: colors.accent,
    },

    {
      label: "Total Recommendations",
      value: formatCount(totalRecommendations),
      color: colors.accent,
    },

    {
      label: "Total Audit Checks",
      value: formatCount(stats.totalChecks),
      color: colors.primary,
    },
  ]);
};

// Draw category performance chart
const drawCategoryChart = (doc, audit) => {
  drawSectionHeading(
    doc,
    "Category Performance"
  );

  drawParagraph(
    doc,
    "Scores represent the evaluated checks in each audit category.",
    {
      color: colors.muted,
      fontSize: 9,
    }
  );

  categories.forEach((category) => {
    const data = audit[category.key] || {};

    drawProgressBar(doc, {
      label: category.label,
      score: data.score,
      color: category.color,
    });
  });

  drawParagraph(
    doc,
    "Category scores are based on available evidence. Unevaluated checks are not treated as passed checks.",
    {
      color: colors.muted,
      fontSize: 9,
    }
  );
};

// Draw audit check distribution
const drawCheckDistribution = (doc, audit) => {
  drawSectionHeading(
    doc,
    "Audit Check Distribution"
  );

  const stats = audit.checkStatistics || {};

  const segments = [
    {
      label: "Passed",
      value: stats.passedChecks,
      color: colors.success,
    },

    {
      label: "Failed",
      value: stats.failedChecks,
      color: colors.danger,
    },

    {
      label: "Warnings",
      value: stats.warningChecks,
      color: colors.warning,
    },

    {
      label: "Not Tested",
      value: stats.notTestedChecks,
      color: "#94A3B8",
    },
  ];

  const valid = segments.every(
    (segment) => isValidCount(segment.value)
  );

  const total = valid
    ? segments.reduce(
        (sum, segment) => sum + segment.value,
        0
      )
    : 0;

  const consistent =
    valid &&
    isValidCount(stats.totalChecks) &&
    total === stats.totalChecks;

  ensureSpace(doc, 150);

  const x = doc.page.margins.left;
  const y = doc.y;
  const width = getContentWidth(doc);
  const barHeight = 18;

  if (consistent && total > 0) {
    let currentX = x;

    segments.forEach((segment) => {
      if (segment.value === 0) return;

      const segmentWidth =
        (segment.value / total) * width;

      doc
        .save()
        .rect(
          currentX,
          y,
          segmentWidth,
          barHeight
        )
        .fill(segment.color)
        .restore();

      currentX += segmentWidth;
    });

    doc.x = x;
    doc.y = y + barHeight + 18;
  } else {
    drawParagraph(
      doc,
      "A distribution chart is unavailable because check statistics are missing, inconsistent or empty.",
      {
        color: colors.muted,
      }
    );
  }

  // Chart legend
  segments.forEach((segment) => {
    ensureSpace(doc, 24);

    const rowY = doc.y;

    doc
      .save()
      .roundedRect(
        x,
        rowY + 2,
        10,
        10,
        2
      )
      .fill(segment.color)
      .restore();

    doc
      .font(fonts.regular)
      .fontSize(10)
      .fillColor(colors.text)
      .text(
        segment.label,
        x + 20,
        rowY,
        {
          width: width - 120,
          lineBreak: false,
        }
      );

    doc
      .font(fonts.bold)
      .fontSize(10)
      .fillColor(colors.text)
      .text(
        formatCount(segment.value),
        x + width - 90,
        rowY,
        {
          width: 90,
          align: "right",
          lineBreak: false,
        }
      );

    doc.x = x;
    doc.y = rowY + 24;
  });

  drawInformationRow(
    doc,
    "Total Checks",
    formatCount(stats.totalChecks)
  );

  drawInformationRow(
    doc,
    "Evaluated Checks",
    formatCount(stats.testedChecks)
  );

  drawInformationRow(
    doc,
    "Audit Coverage",
    isValidScore(stats.coverage)
      ? `${stats.coverage}%`
      : "N/A"
  );

  drawParagraph(
    doc,
    disclaimers.coverage,
    {
      color: colors.muted,
      fontSize: 9,
    }
  );
};

// Draw issue priority cards
const drawIssueSummary = (doc, audit) => {
  drawSectionHeading(
    doc,
    "Issue Priority Summary"
  );

  const issues = audit.issueSummary || {};

  drawScoreCardsGrid(doc, [
    {
      label: "Critical Issues",
      value: formatCount(issues.critical),
      color: colors.critical,
    },

    {
      label: "High Priority Issues",
      value: formatCount(issues.high),
      color: colors.danger,
    },

    {
      label: "Medium Priority Issues",
      value: formatCount(issues.medium),
      color: colors.warning,
    },

    {
      label: "Low Priority Issues",
      value: formatCount(issues.low),
      color: colors.accent,
    },
  ]);

  drawInformationRow(
    doc,
    "Total Detected Issues",
    formatCount(issues.total)
  );

  drawParagraph(
    doc,
    "Issue priorities describe the recorded audit findings and do not represent confirmed business losses.",
    {
      color: colors.muted,
      fontSize: 9,
    }
  );
};

// Draw audit summary and limitations
const drawAuditOverview = (doc, audit) => {
  drawSectionHeading(doc, "Audit Overview");

  if (
    typeof audit.summary === "string" &&
    audit.summary.trim()
  ) {
    drawParagraph(doc, audit.summary);
  } else {
    drawParagraph(
      doc,
      `The website received an overall audit score of ${formatScore(
        audit.overallScore
      )}. The following sections present the available audit findings and category scores.`
    );
  }

  if (audit.status === "partial") {
    drawNotice(
      doc,
      "Partial Audit Notice",
      disclaimers.partial,
      "warning"
    );
  }

  drawNotice(
    doc,
    "Assessment Scope",
    disclaimers.general,
    "info"
  );
};

// Main executive summary section
const drawExecutiveSummary = (doc, audit) => {
  doc.addPage();

  drawPageHeading(
    doc,
    "Executive Summary",
    "Website audit overview and performance indicators."
  );

  drawExecutiveCards(doc, audit);

  drawWebsiteInformation(doc, audit);

  drawAuditOverview(doc, audit);

  doc.addPage();

  drawPageHeading(
    doc,
    "Performance Analytics",
    "Category scores and evaluated audit checks."
  );

  drawCategoryChart(doc, audit);

  drawCheckDistribution(doc, audit);

  doc.addPage();

  drawPageHeading(
    doc,
    "Issue Analysis",
    "Priorities and detected improvement opportunities."
  );

  drawIssueSummary(doc, audit);

  drawNotice(
    doc,
    "Security Assessment",
    disclaimers.security,
    "warning"
  );
};

module.exports = {
  drawExecutiveSummary,
  drawWebsiteInformation,
  drawExecutiveCards,
  drawCategoryChart,
  drawCheckDistribution,
  drawIssueSummary,
  drawAuditOverview,
};