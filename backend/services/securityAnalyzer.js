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

function analyzeSecurity(website) {
  const $ = htmlParser.load(website.html);

  try {

  const checks = [];

  const headers = website.headers || {};

  function getHeader(name) {
    return String(
      headers[name.toLowerCase()] || ""
    ).trim();
  }

  const isHTTPS = website.isHTTPS === true;

  const hsts = getHeader(
    "strict-transport-security"
  );

  const csp = getHeader(
    "content-security-policy"
  );

  const frameOptions = getHeader(
    "x-frame-options"
  );

  const contentTypeOptions = getHeader(
    "x-content-type-options"
  );

  const referrerPolicy = getHeader(
    "referrer-policy"
  );

  const permissionsPolicy = getHeader(
    "permissions-policy"
  );

  const server = getHeader("server");

  const poweredBy = getHeader(
    "x-powered-by"
  );

  // 1. HTTPS connection
  checks.push(
    createCheck(
      "HTTPS Connection",

      isHTTPS ? "passed" : "failed",

      isHTTPS
        ? "Website uses an encrypted HTTPS connection."
        : "Website uses an unencrypted HTTP connection.",

      isHTTPS
        ? ""
        : "Enable HTTPS with a valid TLS certificate.",

      isHTTPS ? "info" : "high",

      isHTTPS
    )
  );

  // 2. HTTP Strict Transport Security
  const maxAgeMatch = hsts.match(
    /(?:^|;)\s*max-age\s*=\s*(\d+)/i
  );

  const hstsMaxAge = maxAgeMatch
    ? Number(maxAgeMatch[1])
    : 0;

  const validHSTS =
    isHTTPS && hstsMaxAge > 0;

  checks.push(
    createCheck(
      "HTTP Strict Transport Security",

      !isHTTPS
        ? "not_tested"
        : validHSTS
          ? "passed"
          : "warning",

      validHSTS
        ? "An active HSTS policy was detected."
        : "An active HSTS policy was not detected.",

      isHTTPS && !validHSTS
        ? "Configure HSTS after confirming HTTPS works reliably."
        : "",

      isHTTPS && !validHSTS
        ? "medium"
        : "info",

      hsts || null
    )
  );

  // 3. Content Security Policy
  checks.push(
    createCheck(
      "Content Security Policy",

      csp ? "passed" : "warning",

      csp
        ? "A Content-Security-Policy header was detected."
        : "No enforced CSP response header was detected.",

      csp
        ? ""
        : "Configure a restrictive Content Security Policy appropriate for the website.",

      csp ? "info" : "medium",

      csp || null
    )
  );

  // 4. Clickjacking protection
  const frameAncestors = csp.match(
    /(?:^|;)\s*frame-ancestors\s+([^;]+)/i
  );

  const frameSources = frameAncestors
    ? frameAncestors[1].trim()
    : "";

  const restrictiveFramePolicy =
    frameSources === "'none'" ||
    frameSources === "'self'";

  const validFrameOptions = [
    "deny",
    "sameorigin",
  ].includes(frameOptions.toLowerCase());

  const hasFrameProtection = frameAncestors
    ? restrictiveFramePolicy
    : validFrameOptions;

  checks.push(
    createCheck(
      "Clickjacking Protection",

      hasFrameProtection
        ? "passed"
        : "warning",

      hasFrameProtection
        ? "A restrictive framing policy was detected."
        : "Restrictive framing protection was not confirmed.",

      hasFrameProtection
        ? ""
        : "Review CSP frame-ancestors or X-Frame-Options settings.",

      hasFrameProtection
        ? "info"
        : "medium",

      {
        frameOptions: frameOptions || null,
        frameAncestors: frameSources || null,
      }
    )
  );

  // 5. MIME sniffing protection
  const hasNoSniff =
    contentTypeOptions.toLowerCase() ===
    "nosniff";

  checks.push(
    createCheck(
      "MIME Sniffing Protection",

      hasNoSniff ? "passed" : "warning",

      hasNoSniff
        ? "X-Content-Type-Options nosniff is enabled."
        : "The nosniff header was not detected.",

      hasNoSniff
        ? ""
        : "Set X-Content-Type-Options to nosniff.",

      hasNoSniff ? "info" : "medium",

      contentTypeOptions || null
    )
  );

  // 6. Referrer Policy
  const safeReferrerPolicies = [
    "no-referrer",
    "same-origin",
    "strict-origin",
    "strict-origin-when-cross-origin",
  ];

  const referrerValues = referrerPolicy
    .toLowerCase()
    .split(",")
    .map((value) => value.trim());

  const effectiveReferrerPolicy =
    referrerValues.at(-1);

  const hasSafeReferrerPolicy =
    safeReferrerPolicies.includes(
      effectiveReferrerPolicy
    );

  checks.push(
    createCheck(
      "Referrer Policy",

      hasSafeReferrerPolicy
        ? "passed"
        : "warning",

      hasSafeReferrerPolicy
        ? "A privacy-conscious referrer policy was detected."
        : "An explicit restrictive referrer policy was not confirmed.",

      hasSafeReferrerPolicy
        ? ""
        : "Consider strict-origin-when-cross-origin or a stricter suitable policy.",

      hasSafeReferrerPolicy
        ? "info"
        : "low",

      referrerPolicy || null
    )
  );

  // 7. Permissions Policy
  checks.push(
    createCheck(
      "Permissions Policy",

      permissionsPolicy
        ? "passed"
        : "warning",

      permissionsPolicy
        ? "A Permissions-Policy header was detected."
        : "No Permissions-Policy header was detected.",

      permissionsPolicy
        ? ""
        : "Restrict unnecessary browser features such as camera, microphone and geolocation.",

      permissionsPolicy
        ? "info"
        : "low",

      permissionsPolicy || null
    )
  );

  // Resolve relative URLs using the document base
  let documentBase = website.url;

  const baseHref = $("base[href]")
    .first()
    .attr("href");

  if (baseHref) {
    try {
      documentBase = new URL(
        baseHref,
        website.url
      ).href;
    } catch {
      // Ignore invalid base URLs
    }
  }

  // 8. Potential mixed content
  const mixedResources = [];

  const resourceSelectors = [
    ["script[src]", "src"],
    ["img[src]", "src"],
    ["iframe[src]", "src"],
    ["video[src]", "src"],
    ["audio[src]", "src"],
    ["source[src]", "src"],
    ['link[rel="stylesheet"][href]', "href"],
  ];

  if (isHTTPS) {
    for (const [selector, attribute] of resourceSelectors) {
      $(selector).each((_, element) => {
        const value = $(element).attr(attribute);

        if (!value) return;

        try {
          const resourceUrl = new URL(
            value,
            documentBase
          );

          if (resourceUrl.protocol === "http:") {
            mixedResources.push({
              tag: element.tagName.toLowerCase(),
              url: resourceUrl.origin +
                resourceUrl.pathname,
            });
          }
        } catch {
          // Ignore invalid resource URLs
        }
      });
    }
  }

  checks.push(
    createCheck(
      "Mixed Content",

      !isHTTPS
        ? "not_tested"
        : mixedResources.length > 0
          ? "warning"
          : "passed",

      isHTTPS
        ? `Found ${mixedResources.length} potential insecure resource references.`
        : "Mixed content checks require an HTTPS page.",

      mixedResources.length > 0
        ? "Replace insecure HTTP resource references with HTTPS URLs."
        : "",

      mixedResources.length > 0
        ? "high"
        : "info",

      mixedResources.slice(0, 50)
    )
  );

  // 9. Insecure form submissions
  const forms = $("form");

  let insecureForms = 0;

  forms.each((_, element) => {
    const form = $(element);

    const action = form.attr("action");

    try {
      const target = action?.trim()
        ? new URL(action, documentBase)
        : new URL(website.url);

      if (target.protocol === "http:") {
        insecureForms++;
      }
    } catch {
      // Ignore invalid form actions
    }
  });

  checks.push(
    createCheck(
      "Insecure Form Submissions",

      forms.length === 0
        ? "not_tested"
        : insecureForms > 0
          ? "failed"
          : "passed",

      `${insecureForms} of ${forms.length} forms target HTTP URLs.`,

      insecureForms > 0
        ? "Submit sensitive form data only through HTTPS."
        : "",

      insecureForms > 0
        ? "high"
        : "info",

      {
        totalForms: forms.length,
        insecureForms,
      }
    )
  );

  // 10. Server information disclosure
  const serverVersionExposed =
    /\d+\.\d+/.test(server);

  const technologyExposed =
    Boolean(poweredBy) ||
    serverVersionExposed;

  checks.push(
    createCheck(
      "Server Information Disclosure",

      technologyExposed
        ? "warning"
        : "passed",

      technologyExposed
        ? "Technology or version information is exposed in response headers."
        : "No obvious version or X-Powered-By disclosure was detected.",

      technologyExposed
        ? "Remove unnecessary technology and version disclosure headers."
        : "",

      technologyExposed
        ? "low"
        : "info",

      {
        server: server || null,
        poweredBy: poweredBy || null,
      }
    )
  );

  // 11. Cookie security
  const rawCookies = headers["set-cookie"];

  const cookies = Array.isArray(rawCookies)
    ? rawCookies
    : rawCookies
      ? [String(rawCookies)]
      : [];

  let missingSecure = 0;
  let missingHttpOnly = 0;
  let missingSameSite = 0;
  let unsafeSameSiteNone = 0;

  cookies.forEach((cookie) => {
    const attributes = String(cookie)
      .split(";")
      .slice(1)
      .map((attribute) =>
        attribute.trim().toLowerCase()
      );

    const secure =
      attributes.includes("secure");

    const httpOnly =
      attributes.includes("httponly");

    const sameSite = attributes.find(
      (attribute) =>
        /^samesite\s*=\s*(strict|lax|none)$/.test(
          attribute
        )
    );

    if (!secure) missingSecure++;

    if (!httpOnly) missingHttpOnly++;

    if (!sameSite) missingSameSite++;

    if (
      sameSite &&
      /none$/.test(sameSite) &&
      !secure
    ) {
      unsafeSameSiteNone++;
    }
  });

  const cookieWarnings =
    missingSecure > 0 ||
    missingHttpOnly > 0 ||
    missingSameSite > 0;

  checks.push(
    createCheck(
      "Cookie Security Attributes",

      cookies.length === 0
        ? "not_tested"
        : cookieWarnings
          ? "warning"
          : "passed",

      cookies.length === 0
        ? "No Set-Cookie headers were detected."
        : `Reviewed security attributes on ${cookies.length} cookies.`,

      cookieWarnings
        ? "Review cookie attributes. Use Secure, HttpOnly and an appropriate SameSite policy where applicable."
        : "",

      cookieWarnings
        ? "medium"
        : "info",

      {
        totalCookies: cookies.length,
        missingSecure,
        missingHttpOnly,
        missingSameSite,
        unsafeSameSiteNone,
      }
    )
  );

  // 12. TLS certificate verification
  checks.push(
    createCheck(
      "TLS Certificate Verification",

      isHTTPS
        ? "passed"
        : "not_tested",

      isHTTPS
        ? "HTTPS request succeeded with certificate verification enabled."
        : "TLS certificate verification is not applicable to HTTP.",

      "",

      "info",

      isHTTPS ? true : null
    )
  );

  // 13. Advanced vulnerability testing
  checks.push(
    createCheck(
      "Advanced Vulnerability Testing",

      "not_tested",

      "Active vulnerability testing is outside the scope of this passive audit.",

      "",

      "info",

      null
    )
  );

  // Calculate security score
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
      `Passive security analysis completed. ` +
      `${passedChecks} passed, ` +
      `${failedChecks} failed, ` +
      `${warningChecks} warnings, ` +
      `${notTestedChecks} not tested.`,

    checks,

    metrics: {
      analysisType: "passive",

      isHTTPS,

      hstsEnabled: validHSTS,

      hstsMaxAge,

      cspDetected: Boolean(csp),

      clickjackingProtection:
        hasFrameProtection,

      mimeSniffingProtection:
        hasNoSniff,

      referrerPolicy:
        referrerPolicy || null,

      permissionsPolicyDetected:
        Boolean(permissionsPolicy),

      mixedContentCount:
        mixedResources.length,

      totalForms: forms.length,

      insecureForms,

      technologyExposed,

      server: server || null,

      totalCookies: cookies.length,

      missingSecure,

      missingHttpOnly,

      missingSameSite,

      unsafeSameSiteNone,

      tlsCertificateVerified:
        isHTTPS ? true : null,

      certificateExpiry: null,

      tlsVersion: null,

      vulnerabilityScan: null,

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
  analyzeSecurity,
};
