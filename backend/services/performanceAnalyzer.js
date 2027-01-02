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

function analyzePerformance(website) {
  const $ = htmlParser.load(website.html);

  try {

  const checks = [];

  const headers = website.headers || {};

  const responseTime = website.responseTime;

  const pageSize = website.pageSize;

  const pageSizeKB = Number(
    (pageSize / 1024).toFixed(2)
  );

  const scripts = $("script[src]");

  const stylesheets = $(
    'link[rel="stylesheet"][href]'
  );

  const images = $("img");

  const lazyImages = images.filter(
    (_, element) =>
      $(element).attr("loading") === "lazy"
  ).length;

  const blockingScripts = $(
    "head script[src]"
  ).filter((_, element) => {
    const script = $(element);

    const type = (
      script.attr("type") || ""
    ).trim().toLowerCase();

    const isClassicScript =
      !type ||
      type === "text/javascript" ||
      type === "application/javascript";

    return (
      isClassicScript &&
      script.attr("async") === undefined &&
      script.attr("defer") === undefined
    );
  }).length;

  const encoding = String(
    headers["content-encoding"] || ""
  ).toLowerCase();

  const cacheControl = String(
    headers["cache-control"] || ""
  ).toLowerCase();

  const redirectCount =
    website.redirects?.length || 0;

  const preloadCount = $(
    'link[rel="preload"]'
  ).length;

  const preconnectCount = $(
    'link[rel="preconnect"]'
  ).length;

  const dnsPrefetchCount = $(
    'link[rel="dns-prefetch"]'
  ).length;

  // 1. HTML response time
  checks.push(
    createCheck(
      "HTML Response Time",
      responseTime <= 500
        ? "passed"
        : responseTime <= 1500
          ? "warning"
          : "failed",

      `HTML response completed in ${responseTime} ms.`,

      responseTime > 500
        ? "Optimize server response time, caching and hosting performance."
        : "",

      responseTime > 1500
        ? "high"
        : responseTime > 500
          ? "medium"
          : "info",

      responseTime
    )
  );

  // 2. HTML page size
  checks.push(
    createCheck(
      "HTML Page Size",

      pageSizeKB <= 100
        ? "passed"
        : pageSizeKB <= 300
          ? "warning"
          : "failed",

      `Decoded HTML size is ${pageSizeKB} KB.`,

      pageSizeKB > 100
        ? "Reduce unnecessary HTML markup and inline content."
        : "",

      pageSizeKB > 300
        ? "high"
        : pageSizeKB > 100
          ? "medium"
          : "info",

      pageSizeKB
    )
  );

  // 3. JavaScript resources
  checks.push(
    createCheck(
      "JavaScript Resources",

      scripts.length <= 10
        ? "passed"
        : "warning",

      `Found ${scripts.length} external script elements.`,

      scripts.length > 10
        ? "Review unnecessary scripts and consider code splitting or bundling."
        : "",

      scripts.length > 10
        ? "medium"
        : "info",

      scripts.length
    )
  );

  // 4. CSS resources
  checks.push(
    createCheck(
      "CSS Resources",

      stylesheets.length <= 5
        ? "passed"
        : "warning",

      `Found ${stylesheets.length} external stylesheets.`,

      stylesheets.length > 5
        ? "Review unused CSS and stylesheet loading strategies."
        : "",

      stylesheets.length > 5
        ? "medium"
        : "info",

      stylesheets.length
    )
  );

  // 5. Potential render-blocking scripts
  checks.push(
    createCheck(
      "Render Blocking Scripts",

      blockingScripts === 0
        ? "passed"
        : "warning",

      `Found ${blockingScripts} potentially blocking scripts in the document head.`,

      blockingScripts > 0
        ? "Use async or defer for non-critical scripts where appropriate."
        : "",

      blockingScripts > 0
        ? "high"
        : "info",

      blockingScripts
    )
  );

  // 6. Image lazy loading
  checks.push(
    createCheck(
      "Image Lazy Loading",

      images.length <= 1
        ? "not_tested"
        : lazyImages > 0
          ? "passed"
          : "warning",

      `${lazyImages} of ${images.length} images use native lazy loading.`,

      images.length > 1 && lazyImages === 0
        ? "Consider lazy loading below-the-fold images. Avoid lazy loading critical hero images."
        : "",

      images.length > 1 && lazyImages === 0
        ? "medium"
        : "info",

      {
        totalImages: images.length,
        lazyImages,
      }
    )
  );

  // 7. HTTP compression
  // Axios may remove content-encoding after decompression.
  const compressed =
    /gzip|br|deflate|zstd/.test(encoding);

  checks.push(
    createCheck(
      "HTTP Compression",

      compressed
        ? "passed"
        : "not_tested",

      compressed
        ? `Compression detected: ${encoding}`
        : "Original transfer compression could not be verified.",

      compressed
        ? ""
        : "Verify compression using raw HTTP response headers.",

      "info",

      encoding || null
    )
  );

  // 8. Cache control
  const hasCachePolicy =
    Boolean(cacheControl);

  checks.push(
    createCheck(
      "Cache Control",

      hasCachePolicy
        ? "passed"
        : "warning",

      hasCachePolicy
        ? `Cache policy: ${cacheControl}`
        : "No Cache-Control header was detected.",

      hasCachePolicy
        ? ""
        : "Configure an appropriate caching policy for public content.",

      hasCachePolicy
        ? "info"
        : "low",

      cacheControl
    )
  );

  // 9. Redirect overhead
  checks.push(
    createCheck(
      "Redirect Overhead",

      redirectCount <= 1
        ? "passed"
        : redirectCount <= 3
          ? "warning"
          : "failed",

      `Found ${redirectCount} HTTP redirects.`,

      redirectCount > 1
        ? "Reduce unnecessary redirect chains."
        : "",

      redirectCount > 3
        ? "high"
        : redirectCount > 1
          ? "medium"
          : "info",

      redirectCount
    )
  );

  // 10. Resource hints
  const totalResourceHints =
    preloadCount +
    preconnectCount +
    dnsPrefetchCount;

  checks.push(
    createCheck(
      "Resource Hints",

      "not_tested",

      `Found ${totalResourceHints} resource hints. Their effectiveness requires browser testing.`,

      "",

      "info",

      {
        preload: preloadCount,
        preconnect: preconnectCount,
        dnsPrefetch: dnsPrefetchCount,
      }
    )
  );

  // Calculate final performance score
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
      `Static performance analysis completed. ` +
      `${passedChecks} passed, ` +
      `${failedChecks} failed, ` +
      `${warningChecks} warnings, ` +
      `${notTestedChecks} not tested.`,

    checks,

    metrics: {
      analysisType: "static",

      responseTime,

      totalResponseTime: website.totalTime,

      pageSize,

      pageSizeKB,

      totalScripts: scripts.length,

      totalStylesheets: stylesheets.length,

      blockingScripts,

      totalImages: images.length,

      lazyImages,

      compression: compressed
        ? encoding
        : null,

      cacheControl,

      redirectCount,

      preloadCount,

      preconnectCount,

      dnsPrefetchCount,

      // Browser metrics not yet measured
      firstContentfulPaint: null,

      largestContentfulPaint: null,

      cumulativeLayoutShift: null,

      totalBlockingTime: null,

      speedIndex: null,

      lighthouseScore: null,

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
  analyzePerformance,
};
