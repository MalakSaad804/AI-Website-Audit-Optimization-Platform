const config = require("../config/pdfConfig");

const {
  safeText,
  formatScore,
  getScoreColor,
  ensureSpace,
  drawDivider,
  drawPageHeading,
  drawSectionHeading,
  drawParagraph,
  drawInformationRow,
  drawScoreCardsGrid,
  drawProgressBar,
  drawNotice,
} = require("./pdfComponents");

const {
  colors,
  categories,
  checkStatuses,
  priorities,
  limits,
  disclaimers,
} = config;

// Check display order
const STATUS_ORDER = {
  failed: 1,
  warning: 2,
  not_tested: 3,
  passed: 4,
};

// Calculate category statistics
const getCategoryStatistics = (checks = []) => {
  const statistics = {
    total: 0,
    passed: 0,
    failed: 0,
    warning: 0,
    notTested: 0,
    unknown: 0,
    tested: 0,
    coverage: null,
  };

  if (!Array.isArray(checks)) {
    return statistics;
  }

  statistics.total = checks.length;

  checks.forEach((check) => {
    switch (check?.status) {
      case "passed":
        statistics.passed++;
        break;

      case "failed":
        statistics.failed++;
        break;

      case "warning":
        statistics.warning++;
        break;

      case "not_tested":
        statistics.notTested++;
        break;

      default:
        statistics.unknown++;
    }
  });

  statistics.tested =
    statistics.passed +
    statistics.failed +
    statistics.warning;

  if (statistics.total > 0) {
    statistics.coverage = Math.round(
      (statistics.tested / statistics.total) * 100
    );
  }

  return statistics;
};

// Sort checks without modifying original audit data
const sortChecks = (checks = []) => {
  if (!Array.isArray(checks)) return [];

  return [...checks].sort((first, second) => {
    const firstStatus =
      STATUS_ORDER[first?.status] ?? 99;

    const secondStatus =
      STATUS_ORDER[second?.status] ?? 99;

    if (firstStatus !== secondStatus) {
      return firstStatus - secondStatus;
    }

    const firstPriority =
      priorities[first?.severity]?.rank ?? 99;

    const secondPriority =
      priorities[second?.severity]?.rank ?? 99;

    if (firstPriority !== secondPriority) {
      return firstPriority - secondPriority;
    }

    return String(first?.name || "").localeCompare(
      String(second?.name || "")
    );
  });
};

// Format category status
const formatCategoryStatus = (status) => {
  const labels = {
    completed: "Completed",
    partial: "Partial",
    pending: "Pending",
    failed: "Failed",
    skipped: "Skipped",
  };

  return labels[status] || "Not available";
};

// Draw category overview
const drawCategoryOverview = (
  doc,
  category,
  categoryData
) => {
  drawScoreCardsGrid(doc, [
    {
      label: "Category Score",
      value: formatScore(categoryData.score),
      color: getScoreColor(categoryData.score),
    },

    {
      label: "Category Status",
      value: formatCategoryStatus(
        categoryData.status
      ),
      color:
        categoryData.status === "completed"
          ? colors.success
          : categoryData.status === "failed"
          ? colors.danger
          : colors.warning,
    },
  ]);

  drawProgressBar(doc, {
    label: category.label,
    score: categoryData.score,
    color: category.color,
  });

  drawInformationRow(
    doc,
    "Category Weight",
    `${category.weight}%`
  );

  if (
    typeof categoryData.summary === "string" &&
    categoryData.summary.trim()
  ) {
    drawSectionHeading(doc, "Category Summary");

    drawParagraph(doc, categoryData.summary);
  }
};

// Draw category check statistics
const drawCategoryStatistics = (doc, checks) => {
  const stats = getCategoryStatistics(checks);

  drawSectionHeading(doc, "Check Statistics");

  drawScoreCardsGrid(doc, [
    {
      label: "Passed Checks",
      value: String(stats.passed),
      color: colors.success,
    },

    {
      label: "Failed Checks",
      value: String(stats.failed),
      color: colors.danger,
    },

    {
      label: "Warning Checks",
      value: String(stats.warning),
      color: colors.warning,
    },

    {
      label: "Not Tested",
      value: String(stats.notTested),
      color: colors.muted,
    },
  ]);

  drawInformationRow(
    doc,
    "Total Checks",
    stats.total
  );

  drawInformationRow(
    doc,
    "Evaluated Checks",
    stats.tested
  );

  drawInformationRow(
    doc,
    "Category Coverage",
    stats.coverage === null
      ? "Not available"
      : `${stats.coverage}%`
  );

  if (stats.unknown > 0) {
    drawNotice(
      doc,
      "Unrecognized Check Status",
      `${stats.unknown} checks have an unrecognized status and are excluded from evaluated checks.`,
      "warning"
    );
  }

  if (stats.notTested > 0) {
    drawParagraph(
      doc,
      `${stats.notTested} checks require additional evaluation. Not-tested checks are not considered passed.`,
      {
        color: colors.muted,
        fontSize: 9,
      }
    );
  }
};

// Draw an individual audit check
const drawCheckFinding = (
  doc,
  check,
  index
) => {
  const data = check || {};

  const statusStyle =
    checkStatuses[data.status] || {
      label: "Unknown",
      color: colors.muted,
    };

  const severityStyle =
    priorities[data.severity];

  ensureSpace(doc, 115);

  drawParagraph(
    doc,
    `${index + 1}. ${safeText(
      data.name,
      limits.maxTitleLength
    )}`,
    {
      bold: true,
      fontSize: 12,
      color: colors.primary,
    }
  );

  drawParagraph(
    doc,
    `Status: ${statusStyle.label}`,
    {
      bold: true,
      fontSize: 10,
      color: statusStyle.color,
    }
  );

  if (
    severityStyle &&
    ["failed", "warning"].includes(data.status)
  ) {
    drawParagraph(
      doc,
      `Severity: ${severityStyle.label}`,
      {
        bold: true,
        fontSize: 9,
        color: severityStyle.color,
      }
    );
  }

  if (
    typeof data.message === "string" &&
    data.message.trim()
  ) {
    drawInformationRow(
      doc,
      "Finding",
      data.message
    );
  } else {
    drawParagraph(
      doc,
      "No additional finding details were recorded.",
      {
        color: colors.muted,
        fontSize: 9,
      }
    );
  }

  if (
    typeof data.recommendation === "string" &&
    data.recommendation.trim()
  ) {
    drawParagraph(
      doc,
      "Recommended Action",
      {
        bold: true,
        color: colors.accent,
      }
    );

    drawParagraph(
      doc,
      data.recommendation
    );
  }

  if (data.status === "not_tested") {
    drawParagraph(
      doc,
      "Additional verification is required before drawing a conclusion.",
      {
        color: colors.muted,
        fontSize: 9,
      }
    );
  }

  drawDivider(doc);
};

// Draw all checks for a category
const drawCategoryChecks = (doc, checks) => {
  drawSectionHeading(
    doc,
    "Detailed Audit Findings"
  );

  if (!Array.isArray(checks) || checks.length === 0) {
    drawNotice(
      doc,
      "No Recorded Checks",
      "No individual audit checks are available for this category.",
      "info"
    );

    return;
  }

  drawParagraph(
    doc,
    "Failed and warning checks are presented first, followed by unevaluated and passed checks.",
    {
      color: colors.muted,
      fontSize: 9,
    }
  );

  const sortedChecks = sortChecks(checks);

  const visibleChecks = sortedChecks.slice(
    0,
    limits.maxChecksPerCategory
  );

  visibleChecks.forEach((check, index) => {
    drawCheckFinding(doc, check, index);
  });

  if (sortedChecks.length > visibleChecks.length) {
    const omitted =
      sortedChecks.length - visibleChecks.length;

    drawNotice(
      doc,
      "Report Content Limit",
      `${omitted} additional checks are not displayed due to the report content limit. The original audit contains the complete recorded check list.`,
      "warning"
    );
  }
};

// Draw a single category report
const drawSingleCategory = (
  doc,
  audit,
  category
) => {
  const categoryData =
    audit[category.key] || {};

  const checks = Array.isArray(
    categoryData.checks
  )
    ? categoryData.checks
    : [];

  doc.addPage();

  drawPageHeading(
    doc,
    `${category.label} Analysis`,
    "Detailed category assessment and recorded audit findings."
  );

  drawCategoryOverview(
    doc,
    category,
    categoryData
  );

  drawCategoryStatistics(doc, checks);

  if (categoryData.status === "partial") {
    drawNotice(
      doc,
      "Partial Category Assessment",
      "Some checks in this category were not evaluated. The available score should not be treated as a comprehensive assessment.",
      "warning"
    );
  }

  if (category.key === "security") {
    drawNotice(
      doc,
      "Passive Security Assessment",
      disclaimers.security,
      "warning"
    );
  }

  drawCategoryChecks(doc, checks);
};

// Main detailed category findings section
const drawCategoryFindings = (doc, audit) => {
  categories.forEach((category) => {
    drawSingleCategory(
      doc,
      audit,
      category
    );
  });
};

module.exports = {
  getCategoryStatistics,
  sortChecks,
  formatCategoryStatus,
  drawCategoryOverview,
  drawCategoryStatistics,
  drawCheckFinding,
  drawCategoryChecks,
  drawSingleCategory,
  drawCategoryFindings,
};