const config = require("../config/pdfConfig");

const { colors, fonts, fontSizes, limits } = config;

// Safe text formatting
const safeText = (value, maxLength = limits.maxTextLength) => {
  if (value === null || value === undefined) {
    return "Not available";
  }

  const text = String(value)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .trim();

  if (!text) return "Not available";

  if (text.length > maxLength) {
    return text.slice(0, maxLength) + "... [truncated]";
  }

  return text;
};

// Validate score
const isValidScore = (score) => {
  return (
    typeof score === "number" &&
    Number.isFinite(score) &&
    score >= 0 &&
    score <= 100
  );
};

// Format score
const formatScore = (score) => {
  return isValidScore(score)
    ? `${score}/100`
    : "Not evaluated";
};

// Score color
const getScoreColor = (score) => {
  if (!isValidScore(score)) return colors.muted;
  if (score >= 80) return colors.success;
  if (score >= 60) return colors.warning;

  return colors.danger;
};

// Format date
const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date
    .toISOString()
    .replace("T", " ")
    .slice(0, 19) + " UTC";
};

// Format audit duration
const formatDuration = (duration) => {
  if (
    typeof duration !== "number" ||
    !Number.isFinite(duration) ||
    duration < 0
  ) {
    return "Not available";
  }

  if (duration < 1000) {
    return `${duration} ms`;
  }

  return `${(duration / 1000).toFixed(2)} seconds`;
};

// Available page width
const getContentWidth = (doc) => {
  return (
    doc.page.width -
    doc.page.margins.left -
    doc.page.margins.right
  );
};

// Available page bottom
const getContentBottom = (doc) => {
  return doc.page.height - doc.page.margins.bottom;
};

// Check available space
const ensureSpace = (doc, requiredHeight = 60) => {
  if (doc.y + requiredHeight > getContentBottom(doc)) {
    doc.addPage();
    return true;
  }

  return false;
};

// Horizontal divider
const drawDivider = (doc) => {
  ensureSpace(doc, 15);

  const x = doc.page.margins.left;
  const y = doc.y;
  const width = getContentWidth(doc);

  doc
    .save()
    .lineWidth(0.8)
    .strokeColor(colors.border)
    .moveTo(x, y)
    .lineTo(x + width, y)
    .stroke()
    .restore();

  doc.y = y + 12;
  doc.x = x;
};

// Page heading
const drawPageHeading = (doc, title, subtitle = "") => {
  ensureSpace(doc, 100);

  const x = doc.page.margins.left;

  doc
    .font(fonts.bold)
    .fontSize(fontSizes.pageTitle)
    .fillColor(colors.primary)
    .text(safeText(title, limits.maxTitleLength), x, doc.y);

  if (subtitle) {
    doc
      .moveDown(0.4)
      .font(fonts.regular)
      .fontSize(fontSizes.body)
      .fillColor(colors.muted)
      .text(safeText(subtitle));
  }

  doc.moveDown(0.8);

  drawDivider(doc);
};

// Section heading
const drawSectionHeading = (doc, title) => {
  ensureSpace(doc, 75);

  const x = doc.page.margins.left;
  const y = doc.y;

  doc
    .save()
    .roundedRect(x, y, 4, 20, 2)
    .fill(colors.accent)
    .restore();

  doc
    .font(fonts.bold)
    .fontSize(fontSizes.sectionTitle)
    .fillColor(colors.primary)
    .text(safeText(title, limits.maxTitleLength), x + 12, y, {
      width: getContentWidth(doc) - 12,
    });

  doc.moveDown(0.6);
  doc.x = x;
};

// Paragraph
const drawParagraph = (doc, text, options = {}) => {
  ensureSpace(doc, 40);

  doc
    .font(options.bold ? fonts.bold : fonts.regular)
    .fontSize(options.fontSize || fontSizes.body)
    .fillColor(options.color || colors.text)
    .text(safeText(text), doc.page.margins.left, doc.y, {
      width: getContentWidth(doc),
      lineGap: 3,
      align: options.align || "left",
    });

  doc.moveDown(0.6);
};

// Information row
const drawInformationRow = (doc, label, value) => {
  ensureSpace(doc, 45);

  doc
    .font(fonts.bold)
    .fontSize(fontSizes.body)
    .fillColor(colors.text)
    .text(safeText(label, 100) + ": ", doc.page.margins.left, doc.y, {
      continued: true,
    })
    .font(fonts.regular)
    .fillColor(colors.muted)
    .text(safeText(value));

  doc.moveDown(0.4);
};

// Status badge
const drawBadge = (doc, label, x, y, style = {}) => {
  const text = safeText(label, 40);

  doc.font(fonts.bold).fontSize(9);

  const width = doc.widthOfString(text) + 20;
  const height = 22;

  doc
    .save()
    .roundedRect(x, y, width, height, 5)
    .fill(style.background || colors.neutralLight)
    .restore();

  doc
    .fillColor(style.color || colors.neutral)
    .text(text, x + 10, y + 6, {
      width: width - 20,
      lineBreak: false,
    });

  return { width, height };
};

// Score card
const drawScoreCard = (
  doc,
  {
    x,
    y,
    width,
    height = 85,
    label,
    value,
    color = colors.accent,
  }
) => {
  doc
    .save()
    .roundedRect(x, y, width, height, 8)
    .fillAndStroke(colors.card, colors.border)
    .restore();

  doc
    .font(fonts.bold)
    .fontSize(22)
    .fillColor(color)
    .text(safeText(value, 30), x + 12, y + 12, {
      width: width - 24,
      lineBreak: false,
    });

  doc
    .font(fonts.regular)
    .fontSize(10)
    .fillColor(colors.muted)
    .text(safeText(label, 60), x + 12, y + 46, {
      width: width - 24,
    });
};

// Score cards grid
const drawScoreCardsGrid = (doc, cards) => {
  const gap = 12;
  const columns = 2;
  const height = 85;

  const width =
    (getContentWidth(doc) - gap) / columns;

  const startX = doc.page.margins.left;

  for (let index = 0; index < cards.length; index += columns) {
    ensureSpace(doc, height + gap);

    const y = doc.y;

    cards
      .slice(index, index + columns)
      .forEach((card, column) => {
        drawScoreCard(doc, {
          ...card,
          x: startX + column * (width + gap),
          y,
          width,
          height,
        });
      });

    doc.x = startX;
    doc.y = y + height + gap;
  }
};

// Progress bar
const drawProgressBar = (
  doc,
  {
    label,
    score,
    color,
  }
) => {
  ensureSpace(doc, 55);

  const x = doc.page.margins.left;
  const y = doc.y;
  const width = getContentWidth(doc);

  const valid = isValidScore(score);

  doc
    .font(fonts.bold)
    .fontSize(11)
    .fillColor(colors.text)
    .text(safeText(label, 80), x, y, {
      width: width - 115,
      lineBreak: false,
    });

  doc
    .font(fonts.bold)
    .fontSize(10)
    .fillColor(getScoreColor(score))
    .text(formatScore(score), x + width - 110, y, {
      width: 110,
      align: "right",
      lineBreak: false,
    });

  const barY = y + 22;
  const barHeight = 9;

  doc
    .save()
    .roundedRect(x, barY, width, barHeight, 4)
    .fill(colors.border)
    .restore();

  if (valid && score > 0) {
    const filledWidth = (score / 100) * width;

    doc
      .save()
      .roundedRect(
        x,
        barY,
        filledWidth,
        barHeight,
        Math.min(4, filledWidth / 2)
      )
      .fill(color || getScoreColor(score))
      .restore();
  }

  doc.x = x;
  doc.y = barY + barHeight + 15;
};

// Notice box
const drawNotice = (doc, title, message, type = "info") => {
  const styles = {
    info: {
      background: colors.card,
      color: colors.accent,
    },
    warning: {
      background: colors.warningLight,
      color: colors.warning,
    },
    success: {
      background: colors.successLight,
      color: colors.success,
    },
    danger: {
      background: colors.dangerLight,
      color: colors.danger,
    },
  };

  const style = styles[type] || styles.info;

  const x = doc.page.margins.left;
  const width = getContentWidth(doc);
  const padding = 14;
  const textWidth = width - padding * 2;

  const safeTitle = safeText(title, 150);
  const safeMessage = safeText(message);

  doc.font(fonts.bold).fontSize(12);

  const titleHeight = doc.heightOfString(safeTitle, {
    width: textWidth,
  });

  doc.font(fonts.regular).fontSize(10);

  const messageHeight = doc.heightOfString(safeMessage, {
    width: textWidth,
    lineGap: 3,
  });

  const height =
    titleHeight + messageHeight + padding * 2 + 8;

  const usableHeight =
    getContentBottom(doc) - doc.page.margins.top;

  // Long notices use normal flowing text.
  if (height > usableHeight) {
    drawSectionHeading(doc, safeTitle);
    drawParagraph(doc, safeMessage);
    return;
  }

  ensureSpace(doc, height);

  const y = doc.y;

  doc
    .save()
    .roundedRect(x, y, width, height, 7)
    .fill(style.background)
    .restore();

  doc
    .font(fonts.bold)
    .fontSize(12)
    .fillColor(style.color)
    .text(safeTitle, x + padding, y + padding, {
      width: textWidth,
    });

  doc
    .font(fonts.regular)
    .fontSize(10)
    .fillColor(colors.text)
    .text(
      safeMessage,
      x + padding,
      y + padding + titleHeight + 8,
      {
        width: textWidth,
        lineGap: 3,
      }
    );

  doc.x = x;
  doc.y = y + height + 12;
};

// Bullet list
const drawBulletList = (doc, items = []) => {
  if (!Array.isArray(items)) return;

  items.forEach((item) => {
    ensureSpace(doc, 35);

    const x = doc.page.margins.left;
    const y = doc.y;

    doc
      .save()
      .circle(x + 4, y + 6, 2)
      .fill(colors.accent)
      .restore();

    doc
      .font(fonts.regular)
      .fontSize(fontSizes.body)
      .fillColor(colors.text)
      .text(safeText(item), x + 15, y, {
        width: getContentWidth(doc) - 15,
        lineGap: 3,
      });

    doc.moveDown(0.4);
    doc.x = x;
  });
};

// Page numbers and footer
const addPageNumbers = (doc, options = {}) => {
  const range = doc.bufferedPageRange();

  for (
    let index = range.start;
    index < range.start + range.count;
    index++
  ) {
    doc.switchToPage(index);

    const previousBottom = doc.page.margins.bottom;
    const previousX = doc.x;
    const previousY = doc.y;

    const isCover =
      options.darkCover === true &&
      index === range.start;

    const x = doc.page.margins.left;
    const width = getContentWidth(doc);
    const y = doc.page.height - 43;

    doc.page.margins.bottom = 0;

    try {
      doc
        .save()
        .lineWidth(0.7)
        .strokeColor(isCover ? "#334B73" : colors.border)
        .moveTo(x, y)
        .lineTo(x + width, y)
        .stroke()
        .restore();

      doc
        .font(fonts.regular)
        .fontSize(fontSizes.footer)
        .fillColor(isCover ? "#CBD5E1" : colors.muted)
        .text(
          `${config.brand.name} | Website Audit Report`,
          x,
          y + 10,
          {
            width: width / 2,
            lineBreak: false,
          }
        );

      doc.text(
        `Page ${index - range.start + 1} of ${range.count}`,
        x + width / 2,
        y + 10,
        {
          width: width / 2,
          align: "right",
          lineBreak: false,
        }
      );
    } finally {
      doc.page.margins.bottom = previousBottom;
      doc.x = previousX;
      doc.y = previousY;
    }
  }
};

module.exports = {
  safeText,
  isValidScore,
  formatScore,
  getScoreColor,
  formatDate,
  formatDuration,
  getContentWidth,
  getContentBottom,
  ensureSpace,
  drawDivider,
  drawPageHeading,
  drawSectionHeading,
  drawParagraph,
  drawInformationRow,
  drawBadge,
  drawScoreCard,
  drawScoreCardsGrid,
  drawProgressBar,
  drawNotice,
  drawBulletList,
  addPageNumbers,
};