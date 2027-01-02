const config = require("../config/pdfConfig");

const {
  safeText,
  isValidScore,
  formatDate,
} = require("./pdfComponents");

const { colors, fonts, brand } = config;

// Draw decorative background
const drawCoverBackground = (doc) => {
  const width = doc.page.width;
  const height = doc.page.height;

  doc
    .save()
    .rect(0, 0, width, height)
    .fill(colors.primary)
    .restore();

  // Decorative circles
  doc
    .save()
    .opacity(0.08)
    .circle(width - 30, 90, 160)
    .fill(colors.lightBlue)
    .circle(width - 10, height - 120, 180)
    .fill(colors.accent)
    .restore();

  // Decorative grid
  doc
    .save()
    .opacity(0.07)
    .strokeColor(colors.white)
    .lineWidth(0.5);

  for (let x = 0; x < width; x += 35) {
    doc.moveTo(x, 0).lineTo(x, height).stroke();
  }

  for (let y = 0; y < height; y += 35) {
    doc.moveTo(0, y).lineTo(width, y).stroke();
  }

  doc.restore();

  // Top accent line
  doc
    .save()
    .rect(0, 0, width, 7)
    .fill(colors.accent)
    .restore();
};

// Draw brand identity
const drawBrand = (doc, x, y) => {
  doc
    .save()
    .roundedRect(x, y, 48, 48, 12)
    .fill(colors.accent)
    .restore();

  // Custom activity logo
  doc
    .save()
    .strokeColor(colors.white)
    .lineWidth(2.5)
    .lineCap("round")
    .lineJoin("round")
    .moveTo(x + 8, y + 25)
    .lineTo(x + 17, y + 25)
    .lineTo(x + 22, y + 13)
    .lineTo(x + 28, y + 35)
    .lineTo(x + 33, y + 25)
    .lineTo(x + 40, y + 25)
    .stroke()
    .restore();

  doc
    .font(fonts.bold)
    .fontSize(25)
    .fillColor(colors.white)
    .text(brand.name, x + 60, y + 2, {
      lineBreak: false,
    });

  doc
    .font(fonts.regular)
    .fontSize(10)
    .fillColor("#93C5FD")
    .text(
      brand.tagline.toUpperCase(),
      x + 60,
      y + 32,
      {
        lineBreak: false,
      }
    );
};

// Draw circular score indicator
const drawScoreRing = (doc, cx, cy, score) => {
  const radius = 73;
  const valid = isValidScore(score);

  doc
    .save()
    .circle(cx, cy, radius + 15)
    .lineWidth(0.8)
    .strokeColor("#334B73")
    .stroke()
    .restore();

  // Ring background
  doc
    .save()
    .circle(cx, cy, radius)
    .lineWidth(11)
    .strokeColor("#243B64")
    .stroke()
    .restore();

  // Score progress
  if (valid && score > 0) {
    const circumference = 2 * Math.PI * radius;

    doc
      .save()
      .translate(cx, cy)
      .rotate(-90)
      .lineWidth(11)
      .lineCap("round")
      .strokeColor(colors.lightBlue);

    if (score < 100) {
      doc.dash(
        circumference * (score / 100),
        {
          space: circumference * (1 - score / 100),
        }
      );
    }

    doc.circle(0, 0, radius).stroke();

    doc.restore();
  }

  doc
    .font(fonts.bold)
    .fontSize(valid ? 49 : 30)
    .fillColor(colors.white)
    .text(
      valid ? String(score) : "N/A",
      cx - 65,
      cy - 36,
      {
        width: 130,
        align: "center",
        lineBreak: false,
      }
    );

  doc
    .font(fonts.regular)
    .fontSize(10)
    .fillColor("#CBD5E1")
    .text(
      valid ? "OUT OF 100" : "NOT EVALUATED",
      cx - 65,
      cy + 20,
      {
        width: 130,
        align: "center",
        lineBreak: false,
      }
    );

  doc
    .font(fonts.bold)
    .fontSize(10)
    .fillColor("#93C5FD")
    .text(
      "OVERALL AUDIT SCORE",
      cx - 100,
      cy + 104,
      {
        width: 200,
        align: "center",
        lineBreak: false,
      }
    );
};

// Draw information card
const drawCoverCard = (
  doc,
  {
    x,
    y,
    width,
    label,
    value,
    color = colors.lightBlue,
  }
) => {
  doc
    .save()
    .roundedRect(x, y, width, 72, 9)
    .fillAndStroke("#142B55", "#334B73")
    .restore();

  doc
    .font(fonts.bold)
    .fontSize(21)
    .fillColor(color)
    .text(safeText(value, 25), x + 14, y + 13, {
      width: width - 28,
      lineBreak: false,
    });

  doc
    .font(fonts.regular)
    .fontSize(10)
    .fillColor("#CBD5E1")
    .text(safeText(label, 40), x + 14, y + 44, {
      width: width - 28,
      lineBreak: false,
    });
};

// Main cover page
const drawCoverPage = (doc, audit) => {
  const width = doc.page.width;
  const height = doc.page.height;

  const margin = 45;
  const contentWidth = width - margin * 2;

  const stats = audit.checkStatistics || {};

  const coverage = isValidScore(stats.coverage)
    ? `${stats.coverage}%`
    : "N/A";

  const isPartial = audit.status === "partial";

  const status = isPartial
    ? "Partial"
    : "Completed";

  drawCoverBackground(doc);

  drawBrand(doc, margin, 45);

  // Report label
  doc
    .font(fonts.bold)
    .fontSize(10)
    .fillColor(colors.lightBlue)
    .text(
      "WEBSITE INTELLIGENCE REPORT",
      margin,
      130,
      {
        width: contentWidth,
        lineBreak: false,
      }
    );

  // Main title
  doc
    .font(fonts.bold)
    .fontSize(31)
    .fillColor(colors.white)
    .text(
      "Website Audit &\nOptimization Report",
      margin,
      153,
      {
        width: contentWidth,
        lineGap: 5,
      }
    );

  // Divider
  doc
    .save()
    .strokeColor("#334B73")
    .lineWidth(1)
    .moveTo(margin, 245)
    .lineTo(width - margin, 245)
    .stroke()
    .restore();

  // Website domain
  doc
    .font(fonts.bold)
    .fontSize(19)
    .fillColor(colors.white)
    .text(
      safeText(audit.domain || audit.url, 120),
      margin,
      263,
      {
        width: contentWidth,
        height: 45,
        ellipsis: true,
      }
    );

  // Website title
  doc
    .font(fonts.regular)
    .fontSize(11)
    .fillColor("#CBD5E1")
    .text(
      safeText(audit.websiteTitle || audit.domain, 150),
      margin,
      313,
      {
        width: contentWidth,
        height: 30,
        ellipsis: true,
      }
    );

  // Score ring
  drawScoreRing(
    doc,
    width / 2,
    440,
    audit.overallScore
  );

  // Information cards
  const gap = 12;
  const cardWidth = (contentWidth - gap) / 2;

  drawCoverCard(doc, {
    x: margin,
    y: 575,
    width: cardWidth,
    label: "Audit Coverage",
    value: coverage,
  });

  drawCoverCard(doc, {
    x: margin + cardWidth + gap,
    y: 575,
    width: cardWidth,
    label: "Audit Status",
    value: status,
    color: isPartial ? "#FBBF24" : "#4ADE80",
  });

  // Audit date
  doc
    .font(fonts.regular)
    .fontSize(10)
    .fillColor("#CBD5E1")
    .text(
      `Audit Date: ${formatDate(
        audit.completedAt || audit.createdAt
      )}`,
      margin,
      670,
      {
        width: contentWidth,
        lineBreak: false,
      }
    );

  // Important notice
  doc
    .font(fonts.regular)
    .fontSize(9)
    .fillColor(isPartial ? "#FBBF24" : "#CBD5E1")
    .text(
      isPartial
        ? "Partial automated assessment. Some checks were not evaluated."
        : "Automated assessment. Manual verification is recommended.",
      margin,
      697,
      {
        width: contentWidth,
        lineGap: 3,
      }
    );

  // Brand version
  doc
    .font(fonts.regular)
    .fontSize(9)
    .fillColor("#94A3B8")
    .text(
      `${brand.name} | Version ${brand.version}`,
      margin,
      height - 82,
      {
        width: contentWidth,
        lineBreak: false,
      }
    );

  // Reset document cursor
  doc.x = doc.page.margins.left;
  doc.y = doc.page.margins.top;
};

module.exports = {
  drawCoverPage,
};