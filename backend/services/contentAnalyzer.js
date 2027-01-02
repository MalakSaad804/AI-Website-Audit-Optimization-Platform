const htmlParser = require("./htmlParserService");

const {
  calculateScore,
} = require("./seoAnalyzer");

function createCheck(
  name,
  status,
  message,
  recommendation = "",
  severity = "info",
  value = null
) {
  return {
    name,
    status,
    message,
    recommendation,
    severity,
    value,
  };
}

// Normalize extracted text
function normalizeText(text = "") {
  return text
    .replace(/\s+/g, " ")
    .trim();
}

// Extract Unicode words
function getWords(text = "") {
  return (
    text.match(
      /[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu
    ) || []
  );
}

// Approximate English syllable count
function countSyllables(word) {
  word = word
    .toLowerCase()
    .replace(/[^a-z]/g, "");

  if (!word) return 0;

  if (word.length <= 3) return 1;

  word = word
    .replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "")
    .replace(/^y/, "");

  const groups = word.match(
    /[aeiouy]{1,2}/g
  );

  return Math.max(
    1,
    groups ? groups.length : 1
  );
}

// Common English stop words
const STOP_WORDS = new Set([
  "the", "and", "for", "are", "with",
  "this", "that", "from", "your",
  "you", "our", "have", "has",
  "was", "were", "will", "can",
  "not", "but", "all", "any",
  "about", "into", "more", "than",
  "their", "they", "them", "there",
  "what", "when", "where", "which",
  "who", "how", "been", "being",
  "also", "some", "such", "each",
  "these", "those", "would", "could",
  "should", "may", "might", "must",
  "other", "only", "very", "just",
  "its", "out", "over", "under",
]);

function analyzeContent(website) {
  const $ = htmlParser.load(website.html);

  try {

  const checks = [];

  const language = (
    $("html").attr("lang") || ""
  ).trim().toLowerCase();

  const isEnglish =
    /^en(?:-|$)/i.test(language);

  // Remove non-content elements
  $(
    "script, style, noscript, svg, " +
    "template, iframe, nav, footer, " +
    '[hidden], [aria-hidden="true"]'
  ).remove();

  // Prefer primary page content
  const mainContent = $(
    'main, [role="main"]'
  ).first();

  const contentRoot = mainContent.length
    ? mainContent
    : $("body");

  // Preserve boundaries between block elements
  const contentClone = contentRoot.clone();

  contentClone
    .find(
      "p, div, section, article, li, " +
      "h1, h2, h3, h4, h5, h6, br, td"
    )
    .each((_, element) => {
      $(element).append(" ");
    });

  const contentText = normalizeText(
    contentClone.text()
  );

  const words = getWords(contentText);

  const wordCount = words.length;

  const sentences = contentText
    .split(/[.!?。！？؟]+/u)
    .map(normalizeText)
    .filter(
      (sentence) =>
        getWords(sentence).length > 0
    );

  const sentenceCount = sentences.length;

  const paragraphs = contentRoot
    .find("p")
    .map((_, element) =>
      normalizeText($(element).text())
    )
    .get()
    .filter(Boolean);

  const paragraphCount = paragraphs.length;

  const headingElements = contentRoot.find(
    "h1,h2,h3,h4,h5,h6"
  );

  const headingCounts = {
    h1: 0,
    h2: 0,
    h3: 0,
    h4: 0,
    h5: 0,
    h6: 0,
  };

  headingElements.each((_, element) => {
    const tag = element.tagName.toLowerCase();

    if (tag in headingCounts) {
      headingCounts[tag]++;
    }
  });

  const emptyHeadings = headingElements.filter(
    (_, element) =>
      !normalizeText($(element).text())
  ).length;

  // Reading statistics
  const averageSentenceLength =
    sentenceCount > 0
      ? Number(
          (wordCount / sentenceCount)
            .toFixed(2)
        )
      : 0;

  const estimatedReadingTime =
    wordCount > 0
      ? Math.max(
          1,
          Math.ceil(wordCount / 200)
        )
      : 0;

  const longSentences = sentences.filter(
    (sentence) =>
      getWords(sentence).length > 30
  ).length;

  const longParagraphs = paragraphs.filter(
    (paragraph) =>
      getWords(paragraph).length > 150
  ).length;

  // Duplicate paragraph detection
  const paragraphFrequency = new Map();

  paragraphs.forEach((paragraph) => {
    if (getWords(paragraph).length < 10) {
      return;
    }

    const normalized =
      paragraph.toLowerCase();

    paragraphFrequency.set(
      normalized,
      (paragraphFrequency.get(normalized) || 0) + 1
    );
  });

  let duplicateParagraphs = 0;

  for (const count of paragraphFrequency.values()) {
    if (count > 1) {
      duplicateParagraphs += count - 1;
    }
  }

  // English readability approximation
  let readabilityScore = null;
  let readabilityLevel = null;

  if (
    isEnglish &&
    wordCount >= 100 &&
    sentenceCount >= 3
  ) {
    const syllableCount = words.reduce(
      (total, word) =>
        total + countSyllables(word),
      0
    );

    readabilityScore = Number(
      (
        206.835 -
        1.015 * (wordCount / sentenceCount) -
        84.6 * (syllableCount / wordCount)
      ).toFixed(2)
    );

    readabilityLevel =
      readabilityScore >= 80
        ? "Easy"
        : readabilityScore >= 60
          ? "Standard"
          : readabilityScore >= 40
            ? "Difficult"
            : "Very difficult";
  }

  // Keyword frequency
  const keywordFrequency = new Map();

  if (isEnglish) {
    words.forEach((word) => {
      const keyword = word.toLowerCase();

      if (
        keyword.length < 3 ||
        STOP_WORDS.has(keyword)
      ) {
        return;
      }

      keywordFrequency.set(
        keyword,
        (keywordFrequency.get(keyword) || 0) + 1
      );
    });
  }

  const topKeywords = Array.from(
    keywordFrequency.entries()
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([keyword, count]) => ({
      keyword,
      count,

      frequency: wordCount > 0
        ? Number(
            ((count / wordCount) * 100)
              .toFixed(2)
          )
        : 0,
    }));

  const htmlSize = Buffer.byteLength(
    website.html || "",
    "utf8"
  );

  const textSize = Buffer.byteLength(
    contentText,
    "utf8"
  );

  const textToHtmlRatio =
    htmlSize > 0
      ? Number(
          ((textSize / htmlSize) * 100)
            .toFixed(2)
        )
      : 0;

  // 1. Extractable text
  checks.push(
    createCheck(
      "Extractable Page Content",

      wordCount > 0
        ? "passed"
        : "warning",

      `Found ${wordCount} words in extracted page content.`,

      wordCount === 0
        ? "Verify whether important content requires JavaScript rendering."
        : "",

      wordCount === 0
        ? "medium"
        : "info",

      wordCount
    )
  );

  // 2. Content depth
  checks.push(
    createCheck(
      "Content Depth",

      "not_tested",

      `Extracted content contains ${wordCount} words. Appropriate content length depends on page purpose.`,

      "",

      "info",

      wordCount
    )
  );

  // 3. Paragraph structure
  checks.push(
    createCheck(
      "Paragraph Structure",

      wordCount < 100
        ? "not_tested"
        : paragraphCount > 0
          ? "passed"
          : "warning",

      `Found ${paragraphCount} non-empty paragraphs.`,

      wordCount >= 100 &&
      paragraphCount === 0
        ? "Consider semantic paragraphs for long-form content."
        : "",

      wordCount >= 100 &&
      paragraphCount === 0
        ? "low"
        : "info",

      paragraphCount
    )
  );

  // 4. Content readability
  checks.push(
    createCheck(
      "Content Readability",

      readabilityScore === null
        ? "not_tested"
        : readabilityScore >= 60
          ? "passed"
          : "warning",

      readabilityScore === null
        ? "English readability requires sufficient English text."
        : `Estimated Flesch Reading Ease: ${readabilityScore} (${readabilityLevel}).`,

      readabilityScore !== null &&
      readabilityScore < 60
        ? "Consider simpler language where appropriate for your target audience."
        : "",

      readabilityScore !== null &&
      readabilityScore < 60
        ? "medium"
        : "info",

      readabilityScore
    )
  );

  // 5. Long sentences
  checks.push(
    createCheck(
      "Sentence Length",

      !isEnglish || sentenceCount < 3
        ? "not_tested"
        : longSentences === 0
          ? "passed"
          : "warning",

      `Found ${longSentences} sentences longer than 30 words.`,

      isEnglish &&
      sentenceCount >= 3 &&
      longSentences > 0
        ? "Consider splitting unnecessarily long sentences."
        : "",

      isEnglish &&
      sentenceCount >= 3 &&
      longSentences > 0
        ? "low"
        : "info",

      {
        totalSentences: sentenceCount,
        longSentences,
        averageSentenceLength,
      }
    )
  );

  // 6. Long paragraphs
  checks.push(
    createCheck(
      "Paragraph Length",

      paragraphCount === 0
        ? "not_tested"
        : longParagraphs === 0
          ? "passed"
          : "warning",

      `Found ${longParagraphs} paragraphs longer than 150 words.`,

      longParagraphs > 0
        ? "Break lengthy paragraphs into smaller readable sections where appropriate."
        : "",

      longParagraphs > 0
        ? "low"
        : "info",

      longParagraphs
    )
  );

  // 7. Content heading organization
  checks.push(
    createCheck(
      "Content Headings",

      wordCount < 100
        ? "not_tested"
        : headingElements.length > 0
          ? "passed"
          : "warning",

      `Found ${headingElements.length} content headings.`,

      wordCount >= 100 &&
      headingElements.length === 0
        ? "Use descriptive headings to organize substantial content."
        : "",

      wordCount >= 100 &&
      headingElements.length === 0
        ? "medium"
        : "info",

      headingCounts
    )
  );

  // 8. Empty headings
  checks.push(
    createCheck(
      "Empty Headings",

      headingElements.length === 0
        ? "not_tested"
        : emptyHeadings === 0
          ? "passed"
          : "warning",

      `Found ${emptyHeadings} empty headings.`,

      emptyHeadings > 0
        ? "Remove empty headings or provide descriptive heading text."
        : "",

      emptyHeadings > 0
        ? "medium"
        : "info",

      emptyHeadings
    )
  );

  // 9. Repeated paragraphs
  checks.push(
    createCheck(
      "Duplicate Paragraphs",

      paragraphFrequency.size === 0 ||
      paragraphCount < 2
        ? "not_tested"
        : duplicateParagraphs === 0
          ? "passed"
          : "warning",

      `Found ${duplicateParagraphs} repeated paragraphs of at least 10 words.`,

      duplicateParagraphs > 0
        ? "Review repeated paragraphs and remove unnecessary duplication."
        : "",

      duplicateParagraphs > 0
        ? "medium"
        : "info",

      duplicateParagraphs
    )
  );

  // 10. Keyword frequency
  checks.push(
    createCheck(
      "Keyword Frequency",

      "not_tested",

      isEnglish
        ? `Identified ${topKeywords.length} common English content terms.`
        : "English keyword filtering is not applicable to the detected language.",

      "",

      "info",

      topKeywords
    )
  );

  // 11. Text-to-HTML ratio
  checks.push(
    createCheck(
      "Text to HTML Ratio",

      "not_tested",

      `Extracted text represents approximately ${textToHtmlRatio}% of decoded HTML size.`,

      "",

      "info",

      textToHtmlRatio
    )
  );

  // 12. Content originality
  checks.push(
    createCheck(
      "Content Originality",

      "not_tested",

      "External plagiarism and factual accuracy were not verified.",

      "",

      "info",

      null
    )
  );

  // Calculate content score
  const score = calculateScore(checks);

  const passedChecks = checks.filter(
    (check) => check.status === "passed"
  ).length;

  const failedChecks = checks.filter(
    (check) => check.status === "failed"
  ).length;

  const warningChecks = checks.filter(
    (check) => check.status === "warning"
  ).length;

  const notTestedChecks = checks.filter(
    (check) => check.status === "not_tested"
  ).length;

  return {
    score,

    status: "partial",

    summary:
      `Static content analysis completed. ` +
      `${passedChecks} passed, ` +
      `${failedChecks} failed, ` +
      `${warningChecks} warnings, ` +
      `${notTestedChecks} not tested.`,

    checks,

    metrics: {
      analysisType: "static",

      language: language || null,

      wordCount,

      sentenceCount,

      paragraphCount,

      totalHeadings:
        headingElements.length,

      headingCounts,

      emptyHeadings,

      averageSentenceLength,

      estimatedReadingTime,

      longSentences,

      longParagraphs,

      duplicateParagraphs,

      readabilityScore,

      readabilityLevel,

      topKeywords,

      textToHtmlRatio,

      originalityScore: null,

      factualAccuracy: null,

      aiContentQualityScore: null,

      passedChecks,

      failedChecks,

      warningChecks,

      notTestedChecks,

      totalChecks: checks.length,
    },
  };
  } finally {
    $.close();
  }
}

module.exports = {
  analyzeContent,
};
