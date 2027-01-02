const htmlParser = require("./htmlParserService");

// Calculate category score
function calculateScore(checks) {
  const testedChecks = checks.filter(
    (check) => check.status !== "not_tested"
  );

  if (!testedChecks.length) return null;

  const weights = {
    passed: 1,
    warning: 0.5,
    failed: 0,
  };

  const total = testedChecks.reduce(
    (sum, check) =>
      sum + (weights[check.status] ?? 0),
    0
  );

  return Math.round(
    (total / testedChecks.length) * 100
  );
}

// Create reusable SEO check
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

// Analyze website SEO
function analyzeSEO(website) {
  const $ = htmlParser.load(website.html);

  try {

  const checks = [];

  // Extract SEO information
  const title = $("title").first().text().trim();

  const description =
    $('meta[name="description" i]')
      .first()
      .attr("content")
      ?.trim() || "";

  const h1Tags = $("h1");

  const canonical =
    $('link[rel="canonical" i]')
      .first()
      .attr("href")
      ?.trim() || "";

  const language =
    $("html").attr("lang")?.trim() || "";

  const robots =
    $('meta[name="robots" i]')
      .first()
      .attr("content")
      ?.trim() || "";

  const images = $("img");

  const imagesWithoutAlt = images.filter(
    (_, element) =>
      $(element).attr("alt") === undefined
  ).length;

  const ogTitle =
    $('meta[property="og:title"]')
      .first()
      .attr("content")
      ?.trim() || "";

  const ogDescription =
    $('meta[property="og:description"]')
      .first()
      .attr("content")
      ?.trim() || "";

  const ogImage =
    $('meta[property="og:image"]')
      .first()
      .attr("content")
      ?.trim() || "";

  const structuredData = $(
    'script[type="application/ld+json"]'
  );

  const internalLinks = new Set();
  const externalLinks = new Set();

  // Analyze links
  $("a[href]").each((_, element) => {
    const href = $(element).attr("href");

    if (!href || href.startsWith("#")) return;

    try {
      const link = new URL(href, website.url);

      if (
        !["http:", "https:"].includes(
          link.protocol
        )
      ) {
        return;
      }

      link.hash = "";

      if (
        link.origin ===
        new URL(website.url).origin
      ) {
        internalLinks.add(link.href);
      } else {
        externalLinks.add(link.href);
      }
    } catch {
      // Ignore invalid links
    }
  });

  // 1. Page title
  checks.push(
    createCheck(
      "Page Title",
      title ? "passed" : "failed",
      title
        ? "Page title is present."
        : "Page title is missing.",
      title
        ? ""
        : "Add a unique and descriptive page title.",
      title ? "info" : "high",
      title
    )
  );

  // 2. Title length
  const goodTitleLength =
    title.length >= 30 &&
    title.length <= 60;

  checks.push(
    createCheck(
      "Title Length",
      !title
        ? "not_tested"
        : goodTitleLength
          ? "passed"
          : "warning",
      `Title contains ${title.length} characters.`,
      title && !goodTitleLength
        ? "Aim for a descriptive title around 30–60 characters."
        : "",
      title && !goodTitleLength
        ? "medium"
        : "info",
      title.length
    )
  );

  // 3. Meta description
  checks.push(
    createCheck(
      "Meta Description",
      description ? "passed" : "failed",
      description
        ? "Meta description is present."
        : "Meta description is missing.",
      description
        ? ""
        : "Add a unique description summarizing the page.",
      description ? "info" : "high",
      description
    )
  );

  // 4. Description length
  const goodDescriptionLength =
    description.length >= 120 &&
    description.length <= 160;

  checks.push(
    createCheck(
      "Meta Description Length",
      !description
        ? "not_tested"
        : goodDescriptionLength
          ? "passed"
          : "warning",
      `Description contains ${description.length} characters.`,
      description && !goodDescriptionLength
        ? "Aim for a useful description around 120–160 characters."
        : "",
      description && !goodDescriptionLength
        ? "medium"
        : "info",
      description.length
    )
  );

  // 5. H1 heading
  const h1Count = h1Tags.length;

  checks.push(
    createCheck(
      "H1 Heading",
      h1Count === 1
        ? "passed"
        : h1Count === 0
          ? "failed"
          : "warning",
      `Found ${h1Count} H1 headings.`,
      h1Count !== 1
        ? "Use a clear primary heading describing the page."
        : "",
      h1Count === 0
        ? "high"
        : h1Count > 1
          ? "low"
          : "info",
      h1Count
    )
  );

  // 6. Canonical URL
  let validCanonical = false;

  if (canonical) {
    try {
      const canonicalUrl = new URL(
        canonical,
        website.url
      );

      validCanonical = [
        "http:",
        "https:",
      ].includes(canonicalUrl.protocol);
    } catch {
      validCanonical = false;
    }
  }

  checks.push(
    createCheck(
      "Canonical URL",
      validCanonical ? "passed" : "warning",
      validCanonical
        ? "Canonical URL is present."
        : "Canonical URL is missing or invalid.",
      validCanonical
        ? ""
        : "Add a valid canonical URL where appropriate.",
      validCanonical ? "info" : "medium",
      canonical
    )
  );

  // 7. Image alt attributes
  checks.push(
    createCheck(
      "Image Alt Attributes",
      images.length === 0
        ? "not_tested"
        : imagesWithoutAlt === 0
          ? "passed"
          : "warning",
      `${imagesWithoutAlt} of ${images.length} images are missing alt attributes.`,
      imagesWithoutAlt > 0
        ? "Add descriptive alt text to meaningful images and empty alt attributes to decorative images."
        : "",
      imagesWithoutAlt > 0
        ? "medium"
        : "info",
      imagesWithoutAlt
    )
  );

  // 8. Robots indexing directives
  const robotsDirectives = [
    robots,
    $('meta[name="googlebot" i]')
      .first()
      .attr("content") || "",
    website.headers?.["x-robots-tag"] || "",
  ].join(",");

  const noIndex =
    /\b(noindex|none)\b/i.test(
      robotsDirectives
    );

  checks.push(
    createCheck(
      "Indexing Directives",
      noIndex ? "warning" : "passed",
      noIndex
        ? "A noindex directive was detected."
        : "No noindex directive was detected.",
      noIndex
        ? "Verify that excluding this page from search engines is intentional."
        : "",
      noIndex ? "high" : "info",
      robotsDirectives
    )
  );

  // 9. Open Graph
  const hasOpenGraph = Boolean(
    ogTitle && ogDescription && ogImage
  );

  checks.push(
    createCheck(
      "Open Graph Metadata",
      hasOpenGraph ? "passed" : "warning",
      hasOpenGraph
        ? "Core Open Graph tags are present."
        : "Open Graph metadata is incomplete.",
      hasOpenGraph
        ? ""
        : "Add og:title, og:description and og:image for social previews.",
      hasOpenGraph ? "info" : "low",
      {
        title: ogTitle,
        description: ogDescription,
        image: ogImage,
      }
    )
  );

  // 10. Structured data
  let validStructuredData = 0;

  structuredData.each((_, element) => {
    try {
      const parsed = JSON.parse(
        $(element).text()
      );

      if (
        parsed &&
        typeof parsed === "object"
      ) {
        validStructuredData++;
      }
    } catch {
      // Invalid JSON-LD
    }
  });

  checks.push(
    createCheck(
      "Structured Data",
      validStructuredData > 0
        ? "passed"
        : "warning",
      `Found ${validStructuredData} parseable JSON-LD blocks.`,
      validStructuredData === 0
  ? "Consider adding relevant Schema.org structured data."
  : "",
      validStructuredData > 0
        ? "info"
        : "low",
      validStructuredData
    )
  );

  // 11. HTML language
  checks.push(
    createCheck(
      "HTML Language",
      language ? "passed" : "warning",
      language
        ? `Page language: ${language}`
        : "HTML language is missing.",
      language
        ? ""
        : "Add an appropriate lang attribute to the HTML element.",
      language ? "info" : "medium",
      language
    )
  );

  // 12. Heading structure
  const headingCounts = {
    h1: $("h1").length,
    h2: $("h2").length,
    h3: $("h3").length,
    h4: $("h4").length,
    h5: $("h5").length,
    h6: $("h6").length,
  };

  let previousLevel = 0;
  let skippedLevels = 0;

  $("h1,h2,h3,h4,h5,h6").each(
    (_, element) => {
      const level = Number(
        element.tagName.toLowerCase().slice(1)
      );

      if (level > previousLevel + 1) {
        skippedLevels++;
      }

      previousLevel = level;
    }
  );

  checks.push(
    createCheck(
      "Heading Structure",
      skippedLevels === 0 && h1Count > 0
        ? "passed"
        : "warning",
      `Found ${skippedLevels} heading level jumps.`,
      skippedLevels > 0 || h1Count === 0
        ? "Organize content using a logical heading hierarchy."
        : "",
      skippedLevels > 0 || h1Count === 0
        ? "medium"
        : "info",
      headingCounts
    )
  );

  // Calculate final SEO score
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

    status: "completed",

    summary:
      `SEO analysis completed. ` +
      `${passedChecks} passed, ` +
      `${failedChecks} failed, ` +
      `${warningChecks} warnings, ` +
      `${notTestedChecks} not tested.`,

    checks,

    metrics: {
      title,
      titleLength: title.length,

      description,
      descriptionLength: description.length,

      canonical,
      language,
      robots,

      headingCounts,

      totalImages: images.length,
      imagesWithoutAlt,

      internalLinks: internalLinks.size,
      externalLinks: externalLinks.size,

      structuredDataCount: validStructuredData,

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
  analyzeSEO,
  calculateScore,
};
