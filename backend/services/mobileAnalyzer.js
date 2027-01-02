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

function analyzeMobile(website) {
  const $ = htmlParser.load(website.html);

  try {

  const checks = [];

  // Extract viewport metadata
  const viewport = $('meta[name="viewport" i]')
    .first()
    .attr("content")
    ?.trim() || "";

  const viewportSettings = {};

  viewport.split(",").forEach((part) => {
    const [key, value] = part.split("=");

    if (key && value) {
      viewportSettings[
        key.trim().toLowerCase()
      ] = value.trim().toLowerCase();
    }
  });

  const hasDeviceWidth =
    viewportSettings.width === "device-width";

  const initialScale =
    viewportSettings["initial-scale"] || "";

  const maximumScale =
    viewportSettings["maximum-scale"];

  const zoomRestricted =
    ["no", "0"].includes(
      viewportSettings["user-scalable"]
    ) ||
    (
      maximumScale !== undefined &&
      Number(maximumScale) < 2
    );

  // Extract inline CSS
  const inlineCSS = $("style")
    .map((_, element) => $(element).text())
    .get()
    .join("\n");

  const externalStylesheets = $(
    'link[rel="stylesheet"][href]'
  ).length;

  const mediaQueries =
    inlineCSS.match(/@media\b/gi) || [];

  const responsiveMediaQueries =
    inlineCSS.match(
      /@media[^{]*(?:min-width|max-width|width\s*[<>=]|[<>=]\s*width)[^{]*\{/gi
    ) || [];

  const images = $("img");

  const responsiveImages = images.filter(
    (_, element) => {
      const image = $(element);

      return Boolean(
        image.attr("srcset")?.trim() ||
        image.parents("picture")
          .find("source[srcset]").length
      );
    }
  ).length;

  // Detect potential fixed-width elements
  const fixedWidthElements = [];

  $("[style], [width]").each((_, element) => {
    const item = $(element);

    const style = item.attr("style") || "";

    const widthAttribute =
      item.attr("width") || "";

    const inlineWidth = style.match(
      /(?:^|;)\s*width\s*:\s*(\d+(?:\.\d+)?)px\b/i
    );

    let width = null;

    if (inlineWidth) {
      width = Number(inlineWidth[1]);
    } else if (
      /^\d+(?:\.\d+)?(?:px)?$/i.test(
        widthAttribute.trim()
      )
    ) {
      width = parseFloat(widthAttribute);
    }

    if (width !== null && width > 480) {
      fixedWidthElements.push({
        tag: element.tagName.toLowerCase(),
        width,
      });
    }
  });

  // 1. Viewport meta tag
  checks.push(
    createCheck(
      "Viewport Meta Tag",

      viewport ? "passed" : "failed",

      viewport
        ? "Viewport meta tag is present."
        : "Viewport meta tag is missing.",

      viewport
        ? ""
        : 'Add a viewport meta tag with width=device-width and initial-scale=1.',

      viewport ? "info" : "high",

      viewport
    )
  );

  // 2. Device width configuration
  checks.push(
    createCheck(
      "Responsive Device Width",

      !viewport
        ? "not_tested"
        : hasDeviceWidth
          ? "passed"
          : "warning",

      hasDeviceWidth
        ? "Viewport uses device-width."
        : "Responsive device width was not detected.",

      viewport && !hasDeviceWidth
        ? "Configure width=device-width in the viewport meta tag."
        : "",

      viewport && !hasDeviceWidth
        ? "high"
        : "info",

      viewportSettings.width || null
    )
  );

  // 3. Initial viewport scale
  checks.push(
    createCheck(
      "Initial Viewport Scale",

      !viewport
        ? "not_tested"
        : Number(initialScale) === 1
          ? "passed"
          : "warning",

      initialScale
        ? `Initial scale: ${initialScale}`
        : "Initial scale is not explicitly configured.",

      viewport && Number(initialScale) !== 1
        ? "Consider initial-scale=1 for predictable mobile scaling."
        : "",

      viewport && Number(initialScale) !== 1
        ? "low"
        : "info",

      initialScale || null
    )
  );

  // 4. Mobile zoom accessibility
  checks.push(
    createCheck(
      "Mobile Zoom Accessibility",

      zoomRestricted
        ? "failed"
        : "passed",

      zoomRestricted
        ? "Potential zoom restrictions were detected."
        : "No explicit viewport zoom restrictions were detected.",

      zoomRestricted
        ? "Remove restrictive user-scalable and maximum-scale settings."
        : "",

      zoomRestricted ? "high" : "info",

      {
        userScalable:
          viewportSettings["user-scalable"] || null,

        maximumScale:
          maximumScale || null,
      }
    )
  );

  // 5. Responsive media queries
  checks.push(
    createCheck(
      "Responsive Media Queries",

      responsiveMediaQueries.length > 0
        ? "passed"
        : "not_tested",

      `Found ${responsiveMediaQueries.length} responsive width-based media queries in inline CSS.`,

      "",

      "info",

      {
        inlineMediaQueries: mediaQueries.length,

        responsiveMediaQueries:
          responsiveMediaQueries.length,

        externalStylesheets,
      }
    )
  );

  // 6. Potential fixed-width elements
  checks.push(
    createCheck(
      "Fixed Width Elements",

      fixedWidthElements.length > 0
        ? "warning"
        : "not_tested",

      `Found ${fixedWidthElements.length} elements with explicit widths greater than 480px.`,

      fixedWidthElements.length > 0
        ? "Review wide elements and use responsive sizing or max-width where appropriate."
        : "",

      fixedWidthElements.length > 0
        ? "medium"
        : "info",

      fixedWidthElements.slice(0, 50)
    )
  );

  // 7. Responsive image signals
  checks.push(
    createCheck(
      "Responsive Images",

      responsiveImages > 0
        ? "passed"
        : "not_tested",

      `${responsiveImages} of ${images.length} images have responsive image source signals.`,

      "",

      "info",

      {
        totalImages: images.length,
        responsiveImages,
      }
    )
  );

  // 8. Horizontal overflow
  checks.push(
    createCheck(
      "Horizontal Overflow",
      "not_tested",
      "Horizontal overflow requires rendered mobile viewport testing.",
      "",
      "info",
      null
    )
  );

  // 9. Touch target sizes
  checks.push(
    createCheck(
      "Touch Target Sizes",
      "not_tested",
      "Touch target dimensions require browser layout measurements.",
      "",
      "info",
      null
    )
  );

  // 10. Mobile text readability
  checks.push(
    createCheck(
      "Mobile Text Readability",
      "not_tested",
      "Mobile font sizes require rendered browser analysis.",
      "",
      "info",
      null
    )
  );

  // 11. Responsive layout testing
  checks.push(
    createCheck(
      "Responsive Layout",
      "not_tested",
      "Layout adaptation requires testing at multiple viewport sizes.",
      "",
      "info",
      null
    )
  );

  // Calculate mobile score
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
      `Static mobile analysis completed. ` +
      `${passedChecks} passed, ` +
      `${failedChecks} failed, ` +
      `${warningChecks} warnings, ` +
      `${notTestedChecks} not tested.`,

    checks,

    metrics: {
      analysisType: "static",

      viewport,

      hasViewport: Boolean(viewport),

      hasDeviceWidth,

      initialScale: initialScale || null,

      zoomRestricted,

      inlineMediaQueries: mediaQueries.length,

      responsiveMediaQueries:
        responsiveMediaQueries.length,

      externalStylesheets,

      fixedWidthElements:
        fixedWidthElements.length,

      totalImages: images.length,

      responsiveImages,

      // Browser-based metrics
      isMobileFriendly: null,

      horizontalOverflow: null,

      smallTouchTargets: null,

      smallTextElements: null,

      mobileScreenshot: null,

      testedViewports: [],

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
  analyzeMobile,
};
