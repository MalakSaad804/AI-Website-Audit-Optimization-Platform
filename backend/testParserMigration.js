const assert = require("node:assert/strict");

const analyzers = [
  ["seoAnalyzer", "analyzeSEO", 12, 92],
  ["performanceAnalyzer", "analyzePerformance", 10, 83],
  ["accessibilityAnalyzer", "analyzeAccessibility", 12, 90],
  ["mobileAnalyzer", "analyzeMobile", 11, 100],
  ["securityAnalyzer", "analyzeSecurity", 13, 69],
  ["contentAnalyzer", "analyzeContent", 12, 100],
];

const website = {
  url: "https://example.com/",
  finalUrl: "https://example.com/",
  domain: "example.com",
  status: 200,
  statusCode: 200,
  responseTime: 250,
  responseTimeMs: 250,
  duration: 250,
  size: 2048,
  sizeBytes: 2048,
  contentLength: 2048,
  redirectCount: 0,
  redirects: [],

  headers: {
    "content-type": "text/html; charset=utf-8",
    "content-encoding": "gzip",
    "cache-control": "public, max-age=3600",
    "strict-transport-security": "max-age=31536000",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
  },

  html: `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <title>AuditAI Website Optimization Platform</title>
        <meta name="DESCRIPTION"
          content="A professional website audit platform.">
        <meta name="viewport"
          content="width=device-width, initial-scale=1">
        <meta name="robots" content="index, follow">
        <link rel="canonical"
          href="https://example.com/">
        <meta property="og:title" content="AuditAI">
        <meta property="og:description"
          content="Website optimization">
        <meta property="og:image" content="/image.png">
        <style>
          img { max-width: 100%; }
        </style>
        <script type="application/ld+json">
          {"@type":"Organization","name":"AuditAI"}
        </script>
      </head>
      <body>
        <header>
          <nav>
            <a href="/">Home</a>
            <a href="/about">About</a>
          </nav>
        </header>

        <main>
          <h1>Website Audit Platform</h1>
          <h2>Our Services</h2>

          <p>
            AuditAI helps businesses understand website
            performance, accessibility, security and SEO.
          </p>

          <p>
            Our platform provides practical recommendations
            for improving website quality.
          </p>

          <img src="/logo.png" alt="AuditAI Logo">
          <img src="/banner.png">

          <picture>
            <source srcset="/small.png">
            <img src="/large.png" alt="Responsive image">
          </picture>

          <a href="https://example.org/">
            External website
          </a>

          <a href="/contact">
            <img src="/contact.png" alt="Contact us">
          </a>

          <form action="/contact">
            <label for="email">Email</label>
            <input id="email" type="email">

            <label>
              Name
              <input type="text">
            </label>

            <button type="submit">Submit</button>
            <input type="submit" value="Send">
          </form>

          <button aria-label="Open menu">
            <span aria-hidden="true">+</span>
          </button>
        </main>

        <footer>Copyright AuditAI</footer>
        <script src="/app.js" defer></script>
      </body>
    </html>
  `,
};

async function runTests() {
  let passed = 0;
  let failed = 0;
  let totalChecks = 0;

  console.log("\n====================================");
  console.log(" AUDITAI PARSER REGRESSION TEST");
  console.log("====================================\n");

  for (const [
    name,
    functionName,
    expectedChecks,
    expectedScore,
  ] of analyzers) {
    try {
      const analyzer = require(`./services/${name}`);

      assert.equal(
        typeof analyzer[functionName],
        "function",
        "Analyzer function is missing"
      );

      const start = performance.now();

      const result = await analyzer[functionName](
        structuredClone(website)
      );

      const duration = Math.round(
        performance.now() - start
      );

      assert.ok(result);

      assert.ok(
        Array.isArray(result.checks),
        "Invalid audit checks"
      );

      assert.equal(
        result.checks.length,
        expectedChecks,
        "Unexpected audit check count"
      );

      assert.equal(
        result.score,
        expectedScore,
        "Baseline audit score changed"
      );

      for (const check of result.checks) {
        assert.equal(typeof check.name, "string");

        assert.ok(
          [
            "passed",
            "failed",
            "warning",
            "not_tested",
          ].includes(check.status),
          `Invalid status: ${check.name}`
        );

        assert.equal(typeof check.message, "string");
      }

      assert.doesNotThrow(() => {
        JSON.stringify(result);
      });

      totalChecks += result.checks.length;
      passed++;

      console.log(`PASS: ${name}`);
      console.log(`  Checks: ${result.checks.length}`);
      console.log(`  Score: ${result.score}`);
      console.log(`  Duration: ${duration}ms`);
      console.log("  Baseline score preserved\n");

    } catch (error) {
      failed++;

      console.error(`FAIL: ${name}`);
      console.error(error.message);
      console.error("");
    }
  }

  console.log("====================================");
  console.log(`Passed: ${passed}/${analyzers.length}`);
  console.log(`Failed: ${failed}`);
  console.log(`Verified audit checks: ${totalChecks}/70`);
  console.log("====================================");

  if (failed === 0 && totalChecks === 70) {
    console.log("\nALL PARSER REGRESSION TESTS PASSED!");
  } else {
    process.exitCode = 1;
  }
}

runTests().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});