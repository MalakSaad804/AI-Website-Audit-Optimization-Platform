const PDFDocument = require("pdfkit");

const config = require("../config/pdfConfig");

const {
  isValidScore,
  formatDate,
  drawPageHeading,
  drawSectionHeading,
  drawInformationRow,
  drawParagraph,
  drawBulletList,
  drawNotice,
  addPageNumbers,
} = require("../utils/pdfComponents");

const {
  drawCoverPage,
} = require("../utils/pdfCoverPage");

const {
  drawExecutiveSummary,
} = require("../utils/pdfExecutiveSummary");

const {
  drawCategoryFindings,
} = require("../utils/pdfCategoryFindings");

const {
  drawRecommendations,
} = require("../utils/pdfRecommendations");

const {
  drawOptimizationRoadmap,
} = require("../utils/pdfRoadmap");

const {
  brand,
  page,
  colors,
  disclaimers,
} = config;

// Maximum generated PDF size: 20 MB
const MAX_PDF_SIZE = 20 * 1024 * 1024;

// Convert Mongoose documents to plain objects
const toPlainObject = (value) => {
  if (
    value &&
    typeof value.toObject === "function"
  ) {
    return value.toObject();
  }

  return value;
};

// Validate audit data
const validateReportData = (audit) => {
  if (
    !audit ||
    typeof audit !== "object" ||
    Array.isArray(audit)
  ) {
    throw new Error(
      "Valid audit data is required."
    );
  }

  if (
    !["completed", "partial"].includes(
      audit.status
    )
  ) {
    throw new Error(
      "Only completed or partial audits can generate reports."
    );
  }

  if (!isValidScore(audit.overallScore)) {
    throw new Error(
      "Invalid overall audit score."
    );
  }

  if (
    typeof audit.url !== "string" ||
    !audit.url.trim()
  ) {
    throw new Error(
      "Website URL is required."
    );
  }

  return true;
};

// Validate optional AI report data
const validateOptionalData = (
  audit,
  analysis,
  strategy
) => {
  if (analysis !== null) {
    if (
      !analysis ||
      typeof analysis !== "object" ||
      Array.isArray(analysis)
    ) {
      throw new Error(
        "Invalid AI analysis data."
      );
    }

    if (
      analysis.overallScore !== audit.overallScore ||
      analysis.auditStatus !== audit.status
    ) {
      throw new Error(
        "AI analysis does not match the audit results."
      );
    }

    if (
      !Array.isArray(analysis.recommendations)
    ) {
      throw new Error(
        "Invalid AI recommendation data."
      );
    }
  }

  if (strategy !== null) {
    if (
      !strategy ||
      typeof strategy !== "object" ||
      Array.isArray(strategy)
    ) {
      throw new Error(
        "Invalid optimization strategy."
      );
    }

    if (
      strategy.overallScore !== audit.overallScore ||
      strategy.auditStatus !== audit.status
    ) {
      throw new Error(
        "Optimization strategy does not match the audit results."
      );
    }

    if (!Array.isArray(strategy.phases)) {
      throw new Error(
        "Invalid optimization roadmap phases."
      );
    }
  }

  return true;
};

// Prepare report data
const prepareReportData = (
  audit,
  options = {}
) => {
  const auditData = toPlainObject(audit);

  validateReportData(auditData);

  if (
    !options ||
    typeof options !== "object" ||
    Array.isArray(options)
  ) {
    throw new Error(
      "Invalid PDF report options."
    );
  }

  const analysis =
    toPlainObject(options.analysis) ?? null;

  const strategy =
    toPlainObject(options.strategy) ?? null;

  validateOptionalData(
    auditData,
    analysis,
    strategy
  );

  return {
    audit: auditData,
    analysis,
    strategy,

    includeDetailedFindings:
      options.includeDetailedFindings !== false,

    includeRecommendations:
      options.includeRecommendations !== false,

    includeRoadmap:
      options.includeRoadmap !== false,

    generatedAt: new Date(),
  };
};

// Draw final report information
const drawReportConclusion = (
  doc,
  report
) => {
  const {
    audit,
    analysis,
    strategy,
    generatedAt,
  } = report;

  doc.addPage();

  drawPageHeading(
    doc,
    "Report Conclusion",
    "Assessment scope, limitations and recommended next steps."
  );

  drawSectionHeading(
    doc,
    "Report Information"
  );

  drawInformationRow(
    doc,
    "Report Provider",
    brand.name
  );

  drawInformationRow(
    doc,
    "Report Version",
    brand.version
  );

  if (audit._id) {
    drawInformationRow(
      doc,
      "Audit Reference",
      String(audit._id)
    );
  }

  drawInformationRow(
    doc,
    "Generated At",
    formatDate(generatedAt)
  );

  drawInformationRow(
    doc,
    "AI Analysis Included",
    report.includeRecommendations && analysis
      ? "Yes"
      : "No"
  );

  drawInformationRow(
    doc,
    "Optimization Roadmap Included",
    report.includeRoadmap && strategy
      ? "Yes"
      : "No"
  );

  drawSectionHeading(
    doc,
    "Assessment Limitations"
  );

  const limitations = [
    disclaimers.general,
    disclaimers.coverage,
    disclaimers.security,
    disclaimers.improvement,

    "Website content and configuration may change after the audit was performed.",

    "Automated findings require appropriate manual verification.",

    "Long text and large result collections may be truncated in this report.",
  ];

  if (audit.status === "partial") {
    limitations.push(
      disclaimers.partial
    );
  }

  if (analysis || strategy) {
    limitations.push(
      disclaimers.ai
    );
  }

  if (
    report.includeRecommendations &&
    Array.isArray(analysis?.limitations)
  ) {
    limitations.push(
      ...analysis.limitations.slice(0, 30)
    );

    if (analysis.limitations.length > 30) {
      limitations.push(
        "Additional AI analysis limitations were omitted."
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

  drawSectionHeading(
    doc,
    "Recommended Next Steps"
  );

  drawBulletList(doc, [
    "Review the recorded audit findings and prioritize important issues.",

    "Manually verify failed, warning and not-tested checks.",

    "Implement appropriate improvements in a safe testing environment.",

    "Validate changes before deploying them to production.",

    "Run a follow-up website audit and compare evaluated results.",
  ]);

  drawNotice(
    doc,
    "Important Notice",
    "This report is an automated assessment and optimization guide. It is not a certification of website quality, accessibility or security.",
    "info"
  );

  drawParagraph(
    doc,
    `Generated by ${brand.name} - ${brand.tagline}`,
    {
      bold: true,
      color: colors.primary,
      align: "center",
    }
  );
};

// Generate professional PDF report
const generatePDFReport = async (
  audit,
  options = {}
) => {
  const report = prepareReportData(
    audit,
    options
  );

  return new Promise((resolve, reject) => {
    let doc;
    let totalSize = 0;
    let settled = false;

    const chunks = [];

    const fail = (error) => {
      if (settled) return;

      settled = true;
      chunks.length = 0;

      if (doc && !doc.destroyed) {
        doc.destroy();
      }

      reject(error);
    };

    try {
      doc = new PDFDocument({
        size: page.size,

        margins: {
          ...page.margins,
        },

        bufferPages: true,
        autoFirstPage: true,
        compress: true,

        info: {
          Title: brand.reportTitle,
          Author: brand.author,

          Subject:
            "Website Audit and Optimization Assessment",

          Creator: brand.name,

          Keywords:
            "Website Audit, SEO, Performance, Accessibility, Security, Optimization",

          CreationDate: report.generatedAt,
        },
      });

      // Collect PDF chunks
      doc.on("data", (chunk) => {
        if (settled) return;

        totalSize += chunk.length;

        if (totalSize > MAX_PDF_SIZE) {
          fail(
            new Error(
              "Generated PDF exceeds the maximum allowed size."
            )
          );

          return;
        }

        chunks.push(chunk);
      });

      // Handle PDF errors
      doc.on("error", fail);

      // Handle completed PDF
      doc.on("end", () => {
        if (settled) return;

        try {
          const buffer = Buffer.concat(chunks);

          if (buffer.length === 0) {
            throw new Error(
              "Generated PDF is empty."
            );
          }

          if (
            buffer
              .subarray(0, 5)
              .toString() !== "%PDF-"
          ) {
            throw new Error(
              "Invalid generated PDF signature."
            );
          }

          settled = true;
          chunks.length = 0;

          resolve(buffer);
        } catch (error) {
          fail(error);
        }
      });

      // Section 1: Premium cover page
      drawCoverPage(
        doc,
        report.audit
      );

      // Section 2: Executive summary
      drawExecutiveSummary(
        doc,
        report.audit
      );

      // Section 3: Detailed category findings
      if (report.includeDetailedFindings) {
        drawCategoryFindings(
          doc,
          report.audit
        );
      }

      // Section 4: Recommendations and AI advice
      if (report.includeRecommendations) {
        drawRecommendations(
          doc,
          report.audit,
          report.analysis
        );
      }

      // Section 5: Optimization roadmap
      if (report.includeRoadmap) {
        drawOptimizationRoadmap(
          doc,
          report.strategy
        );
      }

      // Section 6: Report conclusion
      drawReportConclusion(
        doc,
        report
      );

      // Section 7: Page numbers and footers
      addPageNumbers(doc, {
        darkCover: true,
      });

      // Finalize PDF document
      doc.end();
    } catch (error) {
      fail(error);
    }
  });
};

module.exports = {
  validateReportData,
  validateOptionalData,
  prepareReportData,
  generatePDFReport,
};