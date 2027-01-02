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

function analyzeAccessibility(website) {
  const $ = htmlParser.load(website.html);

  try {

  const checks = [];

  const images = $("img");

  const language =
    $("html").attr("lang")?.trim() || "";

  const title =
    $("title").first().text().trim();

  // Resolve IDs without building unsafe selectors
  const idMap = new Map();

  $("[id]").each((_, element) => {
    const id = $(element).attr("id");

    if (!id) return;

    if (!idMap.has(id)) {
      idMap.set(id, []);
    }

    idMap.get(id).push(element);
  });

  // Basic accessible name approximation
  function getAccessibleName(element) {
    const item = $(element);

    const labelledBy =
      item.attr("aria-labelledby")?.trim();

    if (labelledBy) {
      const referencedText = labelledBy
        .split(/\s+/)
        .map((id) => {
          const elements = idMap.get(id);

          return elements?.length
            ? $(elements[0]).text().trim()
            : "";
        })
        .join(" ")
        .trim();

      if (referencedText) {
        return referencedText;
      }
    }

    const ariaLabel =
      item.attr("aria-label")?.trim();

    if (ariaLabel) return ariaLabel;

    const clone = item.clone();

    clone
      .find('[aria-hidden="true"], script, style')
      .remove();

    clone.find("img[alt]").each((_, image) => {
      $(image).replaceWith(
        $("<span>").text(
          $(image).attr("alt") || ""
        )
      );
    });

    return (
      clone.text().trim() ||
      item.attr("title")?.trim() ||
      ""
    );
  }

  // 1. Image alternative text
  const missingAlt = images.filter(
    (_, element) =>
      $(element).attr("alt") === undefined
  ).length;

  checks.push(
    createCheck(
      "Image Alternative Text",

      images.length === 0
        ? "not_tested"
        : missingAlt === 0
          ? "passed"
          : "failed",

      `${missingAlt} of ${images.length} images are missing alt attributes.`,

      missingAlt > 0
        ? "Provide meaningful alt text for informative images and empty alt attributes for decorative images."
        : "",

      missingAlt > 0 ? "high" : "info",

      {
        totalImages: images.length,
        missingAlt,
      }
    )
  );

  // 2. HTML language
  checks.push(
    createCheck(
      "Document Language",

      language ? "passed" : "failed",

      language
        ? `Document language: ${language}`
        : "Document language is missing.",

      language
        ? ""
        : "Set an appropriate lang attribute on the HTML element.",

      language ? "info" : "high",

      language
    )
  );

  // 3. Form field labels
  const formFields = $(
    "input, select, textarea"
  ).filter((_, element) => {
    const type = (
      $(element).attr("type") || ""
    ).toLowerCase();

    return ![
      "hidden",
      "submit",
      "reset",
      "button",
      "image",
    ].includes(type);
  });

  let unlabeledFields = 0;

  formFields.each((_, element) => {
    const field = $(element);

    const id = field.attr("id");

    const explicitLabel = id
      ? $("label").filter(
          (_, label) =>
            $(label).attr("for") === id &&
            getAccessibleName(label)
        ).length > 0
      : false;

    const implicitLabel =
      field.parents("label").filter(
        (_, label) =>
          Boolean(getAccessibleName(label))
      ).length > 0;

    const ariaLabel = Boolean(
      field.attr("aria-label")?.trim()
    );

    const labelledBy =
      field.attr("aria-labelledby") || "";

    const validLabelledBy = labelledBy
      .trim()
      .split(/\s+/)
      .some((reference) => {
        const elements = idMap.get(reference);

        return Boolean(
          elements?.length &&
          $(elements[0]).text().trim()
        );
      });

    if (
      !explicitLabel &&
      !implicitLabel &&
      !ariaLabel &&
      !validLabelledBy
    ) {
      unlabeledFields++;
    }
  });

  checks.push(
    createCheck(
      "Form Field Labels",

      formFields.length === 0
        ? "not_tested"
        : unlabeledFields === 0
          ? "passed"
          : "failed",

      `${unlabeledFields} of ${formFields.length} form fields have no detected label.`,

      unlabeledFields > 0
        ? "Associate form fields with descriptive labels or valid ARIA naming attributes."
        : "",

      unlabeledFields > 0 ? "high" : "info",

      {
        totalFields: formFields.length,
        unlabeledFields,
      }
    )
  );

  // 4. Accessible button names
  const buttons = $(
    'button, [role="button"], input[type="button"], input[type="submit"], input[type="reset"], input[type="image"]'
  );

  let unnamedButtons = 0;

  buttons.each((_, element) => {
    const button = $(element);

    const type = (
      button.attr("type") || ""
    ).toLowerCase();

    let name = getAccessibleName(element);

    if (element.tagName.toLowerCase() === "input") {
      if (type === "image") {
        name =
          name ||
          button.attr("alt")?.trim() ||
          "";
      } else {
        name =
          name ||
          button.attr("value")?.trim() ||
          (
            type === "submit" ||
            type === "reset"
              ? type
              : ""
          );
      }
    }

    if (!name) unnamedButtons++;
  });

  checks.push(
    createCheck(
      "Accessible Button Names",

      buttons.length === 0
        ? "not_tested"
        : unnamedButtons === 0
          ? "passed"
          : "failed",

      `${unnamedButtons} of ${buttons.length} buttons have no detected accessible name.`,

      unnamedButtons > 0
        ? "Add descriptive button text or an appropriate aria-label."
        : "",

      unnamedButtons > 0 ? "high" : "info",

      {
        totalButtons: buttons.length,
        unnamedButtons,
      }
    )
  );

  // 5. Accessible link names
  const links = $("a[href]");

  const unnamedLinks = links.filter(
    (_, element) =>
      !getAccessibleName(element)
  ).length;

  checks.push(
    createCheck(
      "Accessible Link Names",

      links.length === 0
        ? "not_tested"
        : unnamedLinks === 0
          ? "passed"
          : "failed",

      `${unnamedLinks} of ${links.length} links have no detected accessible name.`,

      unnamedLinks > 0
        ? "Provide descriptive text or accessible names for links."
        : "",

      unnamedLinks > 0 ? "high" : "info",

      {
        totalLinks: links.length,
        unnamedLinks,
      }
    )
  );

  // 6. Main content landmark
  const mainLandmarks = $(
    'main, [role="main"]'
  ).length;

  checks.push(
    createCheck(
      "Main Content Landmark",

      mainLandmarks === 1
        ? "passed"
        : "warning",

      `Found ${mainLandmarks} main content landmarks.`,

      mainLandmarks !== 1
        ? "Provide one primary main content landmark where appropriate."
        : "",

      mainLandmarks !== 1
        ? "medium"
        : "info",

      mainLandmarks
    )
  );

  // 7. Document title
  checks.push(
    createCheck(
      "Accessible Page Title",

      title ? "passed" : "failed",

      title
        ? `Page title: ${title}`
        : "Page title is missing.",

      title
        ? ""
        : "Provide a meaningful document title.",

      title ? "info" : "high",

      title
    )
  );

  // 8. Heading structure
  const headings = $("h1,h2,h3,h4,h5,h6");

  let previousLevel = 0;

  let headingJumps = 0;

  headings.each((_, element) => {
    const level = Number(
      element.tagName.toLowerCase().slice(1)
    );

    if (level > previousLevel + 1) {
      headingJumps++;
    }

    previousLevel = level;
  });

  checks.push(
    createCheck(
      "Accessible Heading Structure",

      headings.length === 0 ||
      headingJumps > 0
        ? "warning"
        : "passed",

      `Found ${headings.length} headings and ${headingJumps} heading level jumps.`,

      headings.length === 0 ||
      headingJumps > 0
        ? "Organize page content using descriptive headings in a logical hierarchy."
        : "",

      headings.length === 0 ||
      headingJumps > 0
        ? "medium"
        : "info",

      {
        totalHeadings: headings.length,
        headingJumps,
      }
    )
  );

  // 9. Duplicate HTML IDs
  const duplicateIds = [];

  for (const [id, elements] of idMap) {
    if (elements.length > 1) {
      duplicateIds.push(id);
    }
  }

  checks.push(
    createCheck(
      "Duplicate HTML IDs",

      duplicateIds.length === 0
        ? "passed"
        : "warning",

      `Found ${duplicateIds.length} duplicated ID values.`,

      duplicateIds.length > 0
        ? "Use unique IDs to prevent ambiguous label and ARIA references."
        : "",

      duplicateIds.length > 0
        ? "medium"
        : "info",

      duplicateIds.slice(0, 50)
    )
  );

  // 10. Positive tabindex values
  const positiveTabIndexes = $(
    "[tabindex]"
  ).filter(
    (_, element) =>
      Number($(element).attr("tabindex")) > 0
  ).length;

  checks.push(
    createCheck(
      "Keyboard Tab Order",

      positiveTabIndexes === 0
        ? "passed"
        : "warning",

      `Found ${positiveTabIndexes} elements with positive tabindex values.`,

      positiveTabIndexes > 0
        ? "Avoid positive tabindex values and use a logical document order."
        : "",

      positiveTabIndexes > 0
        ? "medium"
        : "info",

      positiveTabIndexes
    )
  );

  // 11. Color contrast
  checks.push(
    createCheck(
      "Color Contrast",
      "not_tested",
      "Color contrast requires rendered browser analysis.",
      "",
      "info",
      null
    )
  );

  // 12. Keyboard navigation
  checks.push(
    createCheck(
      "Keyboard Navigation",
      "not_tested",
      "Full keyboard navigation requires interactive browser testing.",
      "",
      "info",
      null
    )
  );

  // Calculate accessibility score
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
      `Static accessibility analysis completed. ` +
      `${passedChecks} passed, ` +
      `${failedChecks} failed, ` +
      `${warningChecks} warnings, ` +
      `${notTestedChecks} not tested.`,

    checks,

    metrics: {
      analysisType: "static",

      language,

      totalImages: images.length,

      missingAlt,

      totalFormFields: formFields.length,

      unlabeledFields,

      totalButtons: buttons.length,

      unnamedButtons,

      totalLinks: links.length,

      unnamedLinks,

      mainLandmarks,

      totalHeadings: headings.length,

      headingJumps,

      duplicateIds: duplicateIds.length,

      positiveTabIndexes,

      colorContrast: null,

      keyboardNavigation: null,

      axeViolations: null,

      lighthouseAccessibilityScore: null,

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
  analyzeAccessibility,
};
