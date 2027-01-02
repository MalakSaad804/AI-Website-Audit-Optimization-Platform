const config = require("../config/pdfConfig");

const {
  safeText,
  formatScore,
  isValidScore,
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
  getCategoryLabel,
} = require("./pdfRecommendations");

const {
  colors,
  priorities,
  limits,
  disclaimers,
} = config;

// Calculate roadmap statistics
const getRoadmapStatistics = (strategy) => {
  const stats = {
    totalPhases: 0,
    totalTasks: 0,
    implementationTasks: 0,
    verificationTasks: 0,
    unknownTasks: 0,
    aiEnhancedTasks: 0,
    completedTasks: 0,
  };

  if (!Array.isArray(strategy?.phases)) {
    return stats;
  }

  stats.totalPhases = strategy.phases.length;

  strategy.phases.forEach((phase) => {
    const tasks = Array.isArray(phase?.tasks)
      ? phase.tasks
      : [];

    tasks.forEach((task) => {
      stats.totalTasks++;

      if (
        task?.source === "rule_based_insights" ||
        String(task?.taskId || "").startsWith("VERIFY-")
      ) {
        stats.verificationTasks++;
      } else if (task?.source === "audit_check") {
        stats.implementationTasks++;
      } else {
        stats.unknownTasks++;
      }

      if (task?.aiEnhanced === true) {
        stats.aiEnhancedTasks++;
      }

      if (task?.status === "completed") {
        stats.completedTasks++;
      }
    });
  });

  return stats;
};

// Format task status
const formatTaskStatus = (status) => {
  const labels = {
    pending: "Pending",
    in_progress: "In Progress",
    completed: "Completed",
    not_required: "Not Required",
    not_verified: "Not Verified",
  };

  return labels[status] || "Not available";
};

// Draw roadmap overview
const drawRoadmapOverview = (doc, strategy) => {
  const stats = getRoadmapStatistics(strategy);

  drawSectionHeading(
    doc,
    "Roadmap Overview"
  );

  drawScoreCardsGrid(doc, [
    {
      label: "Total Phases",
      value: String(stats.totalPhases),
      color: colors.primary,
    },
    {
      label: "Total Tasks",
      value: String(stats.totalTasks),
      color: colors.accent,
    },
    {
      label: "Implementation Tasks",
      value: String(stats.implementationTasks),
      color: colors.accent,
    },
    {
      label: "Verification Tasks",
      value: String(stats.verificationTasks),
      color: colors.warning,
    },
    {
      label: "AI Enhanced Tasks",
      value: String(stats.aiEnhancedTasks),
      color: colors.accent,
    },
    {
      label: "Recorded Completed Tasks",
      value: String(stats.completedTasks),
      color: colors.success,
    },
  ]);

  if (stats.unknownTasks > 0) {
    drawInformationRow(
      doc,
      "Unclassified Tasks",
      stats.unknownTasks
    );
  }

  if (strategy.objective) {
    drawSectionHeading(
      doc,
      "Optimization Objective"
    );

    drawParagraph(
      doc,
      strategy.objective
    );
  }

  drawNotice(
    doc,
    "Implementation Status",
    "This roadmap is a proposed implementation plan. Task completion and website changes have not been independently verified.",
    "info"
  );
};

// Draw supplementary AI task advice
const drawTaskAIAdvice = (doc, task) => {
  const advice = task?.supplementaryAIAdvice;

  if (
    !advice ||
    advice.source !== "generative_ai"
  ) {
    return;
  }

  drawParagraph(
    doc,
    "Supplementary AI Guidance",
    {
      bold: true,
      fontSize: 11,
      color: colors.accent,
    }
  );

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
    drawBulletList(
      doc,
      advice.actionSteps.slice(0, 6)
    );

    if (advice.actionSteps.length > 6) {
      drawParagraph(
        doc,
        "Additional AI action steps were omitted.",
        {
          color: colors.muted,
          fontSize: 9,
        }
      );
    }
  }

  if (advice.expectedBenefit) {
    drawInformationRow(
      doc,
      "Potential Benefit",
      advice.expectedBenefit
    );
  }

  if (advice.verification) {
    drawInformationRow(
      doc,
      "Suggested Verification",
      advice.verification
    );
  }

  drawParagraph(
    doc,
    disclaimers.ai,
    {
      color: colors.warning,
      fontSize: 9,
    }
  );
};

// Draw individual roadmap task
const drawRoadmapTask = (
  doc,
  task,
  index
) => {
  const item = task || {};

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
      fontSize: 13,
      color: colors.primary,
    }
  );

  if (item.taskId) {
    drawInformationRow(
      doc,
      "Task ID",
      item.taskId
    );
  }

  drawInformationRow(
    doc,
    "Category",
    item.category === "general"
      ? "General"
      : getCategoryLabel(item.category)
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
    "Status",
    formatTaskStatus(item.status)
  );

  if (item.responsibleRole) {
    drawInformationRow(
      doc,
      "Suggested Responsible Role",
      item.responsibleRole
    );
  }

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

  if (item.finding) {
    drawParagraph(
      doc,
      "Original Audit Finding",
      {
        bold: true,
        color: colors.primary,
      }
    );

    drawParagraph(
      doc,
      item.finding
    );
  }

  if (item.objective) {
    drawInformationRow(
      doc,
      "Objective",
      item.objective
    );
  }

  if (
    Array.isArray(item.implementationSteps) &&
    item.implementationSteps.length > 0
  ) {
    drawParagraph(
      doc,
      "Implementation Steps",
      {
        bold: true,
        color: colors.accent,
      }
    );

    drawBulletList(
      doc,
      item.implementationSteps.slice(0, 20)
    );

    if (item.implementationSteps.length > 20) {
      drawParagraph(
        doc,
        "Additional implementation steps were omitted.",
        {
          color: colors.muted,
          fontSize: 9,
        }
      );
    }
  }

  if (
    Number.isInteger(item.notTestedChecks) &&
    item.notTestedChecks > 0
  ) {
    drawInformationRow(
      doc,
      "Checks Requiring Verification",
      item.notTestedChecks
    );
  }

  drawTaskAIAdvice(doc, item);

  if (item.expectedOutcome) {
    drawInformationRow(
      doc,
      "Expected Outcome",
      item.expectedOutcome
    );
  }

  if (
    item.verification &&
    typeof item.verification === "object"
  ) {
    if (item.verification.description) {
      drawInformationRow(
        doc,
        "Verification Method",
        item.verification.description
      );
    }

    drawInformationRow(
      doc,
      "Verification Status",
      formatTaskStatus(
        item.verification.status
      )
    );
  }

  drawDivider(doc);
};

// Draw individual roadmap phase
const drawRoadmapPhase = (
  doc,
  phase,
  visibleTasks
) => {
  doc.addPage();

  drawPageHeading(
    doc,
    `Phase ${safeText(phase.phase, 10)}: ${safeText(
      phase.title,
      limits.maxTitleLength
    )}`,
    "Website optimization implementation plan."
  );

  drawInformationRow(
    doc,
    "Suggested Timeline",
    phase.suggestedTimeline
  );

  drawInformationRow(
    doc,
    "Phase Status",
    formatTaskStatus(phase.status)
  );

  const tasks = Array.isArray(phase.tasks)
    ? phase.tasks
    : [];

  drawInformationRow(
    doc,
    "Total Phase Tasks",
    tasks.length
  );

  drawParagraph(
    doc,
    "The suggested timeline and responsible roles are planning estimates, not confirmed commitments.",
    {
      color: colors.muted,
      fontSize: 9,
    }
  );

  drawSectionHeading(
    doc,
    "Phase Tasks"
  );

  if (tasks.length === 0) {
    drawNotice(
      doc,
      "No Tasks Required",
      "No implementation tasks were recorded for this phase.",
      "info"
    );

    return;
  }

  visibleTasks.forEach((task, index) => {
    drawRoadmapTask(
      doc,
      task,
      index
    );
  });

  if (visibleTasks.length < tasks.length) {
    drawNotice(
      doc,
      "Report Content Limit",
      `${tasks.length - visibleTasks.length} tasks were omitted due to the report content limit.`,
      "warning"
    );
  }
};

// Draw success criteria
const drawSuccessCriteria = (
  doc,
  strategy
) => {
  doc.addPage();

  drawPageHeading(
    doc,
    "Success Criteria & Verification",
    "Measuring progress after website improvements."
  );

  const criteria =
    strategy.successCriteria || {};

  drawScoreCardsGrid(doc, [
    {
      label: "Baseline Audit Score",
      value: formatScore(
        criteria.baselineScore
      ),
      color: colors.accent,
    },
    {
      label: "Baseline Coverage",
      value: isValidScore(
        criteria.baselineCoverage
      )
        ? `${criteria.baselineCoverage}%`
        : "N/A",
      color: colors.accent,
    },
  ]);

  if (
    Array.isArray(criteria.criteria) &&
    criteria.criteria.length > 0
  ) {
    drawSectionHeading(
      doc,
      "Success Measurements"
    );

    criteria.criteria
      .slice(0, 30)
      .forEach((item, index) => {
        ensureSpace(doc, 65);

        drawParagraph(
          doc,
          `${index + 1}. ${safeText(item?.title)}`,
          {
            bold: true,
            color: colors.primary,
          }
        );

        drawParagraph(
          doc,
          item?.measurement
        );
      });

    if (criteria.criteria.length > 30) {
      drawParagraph(
        doc,
        "Additional success measurements were omitted.",
        {
          color: colors.muted,
          fontSize: 9,
        }
      );
    }
  }

  drawNotice(
    doc,
    "No Guaranteed Improvement",
    disclaimers.improvement,
    "warning"
  );
};

// Draw roadmap limitations
const drawRoadmapLimitations = (
  doc,
  strategy
) => {
  drawSectionHeading(
    doc,
    "Roadmap Limitations"
  );

  const limitations = [
    disclaimers.general,
    disclaimers.coverage,
    disclaimers.ai,
    disclaimers.security,
    disclaimers.improvement,
  ];

  if (strategy.auditStatus === "partial") {
    limitations.push(
      disclaimers.partial
    );
  }

  if (Array.isArray(strategy.limitations)) {
    limitations.push(
      ...strategy.limitations.slice(0, 30)
    );

    if (strategy.limitations.length > 30) {
      limitations.push(
        "Additional strategy limitations were omitted."
      );
    }
  }

  drawBulletList(
    doc,
    [...new Set(
      limitations.filter(
        (item) =>
          typeof item === "string" &&
          item.trim()
      )
    )]
  );
};

// Main optimization roadmap section
const drawOptimizationRoadmap = (
  doc,
  strategy = null
) => {
  doc.addPage();

  drawPageHeading(
    doc,
    "Optimization Roadmap",
    "Structured implementation and verification strategy."
  );

  if (
    !strategy ||
    !Array.isArray(strategy.phases) ||
    strategy.phases.length === 0
  ) {
    drawNotice(
      doc,
      "Roadmap Not Available",
      "No optimization strategy was supplied for this report. Generate an AI Assistant analysis to prepare a structured roadmap.",
      "info"
    );

    return;
  }

  drawRoadmapOverview(
    doc,
    strategy
  );

  let remainingTasks =
    limits.maxRoadmapTasks;

  const phases = strategy.phases.slice(0, 20);

  phases.forEach((phase) => {
    const tasks = Array.isArray(phase.tasks)
      ? phase.tasks
      : [];

    const visibleTasks = tasks.slice(
      0,
      remainingTasks
    );

    drawRoadmapPhase(
      doc,
      phase,
      visibleTasks
    );

    remainingTasks -= visibleTasks.length;
  });

  if (strategy.phases.length > phases.length) {
    drawNotice(
      doc,
      "Phase Content Limit",
      `${strategy.phases.length - phases.length} additional phases were omitted.`,
      "warning"
    );
  }

  drawSuccessCriteria(
    doc,
    strategy
  );

  drawRoadmapLimitations(
    doc,
    strategy
  );
};

module.exports = {
  getRoadmapStatistics,
  formatTaskStatus,
  drawRoadmapOverview,
  drawTaskAIAdvice,
  drawRoadmapTask,
  drawRoadmapPhase,
  drawSuccessCriteria,
  drawRoadmapLimitations,
  drawOptimizationRoadmap,
};