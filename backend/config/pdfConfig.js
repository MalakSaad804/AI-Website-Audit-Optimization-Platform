const PDF_CONFIG = {
  brand: {
    name: "AuditAI",
    tagline: "Intelligence Platform",
    reportTitle: "Website Audit & Optimization Report",
    version: "1.0",
    author: "AuditAI Intelligence Platform",
  },

  page: {
    size: "A4",
    margins: {
      top: 55,
      bottom: 65,
      left: 45,
      right: 45,
    },
  },

  colors: {
    primary: "#071B49",
    secondary: "#0B1427",
    accent: "#2563EB",
    lightBlue: "#60A5FA",
    cyan: "#06B6D4",

    white: "#FFFFFF",
    background: "#F8FAFC",
    card: "#EFF6FF",
    border: "#E2E8F0",

    text: "#0F172A",
    muted: "#64748B",

    success: "#16A34A",
    successLight: "#DCFCE7",

    warning: "#D97706",
    warningLight: "#FEF3C7",

    danger: "#DC2626",
    dangerLight: "#FEE2E2",

    critical: "#991B1B",
    criticalLight: "#FECACA",

    neutral: "#475569",
    neutralLight: "#F1F5F9",
  },

  fonts: {
    regular: "Helvetica",
    bold: "Helvetica-Bold",
    italic: "Helvetica-Oblique",
  },

  fontSizes: {
    coverTitle: 32,
    coverScore: 52,
    pageTitle: 24,
    sectionTitle: 18,
    subheading: 13,
    body: 10,
    small: 9,
    footer: 8,
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 20,
    xl: 30,
  },

  categories: [
    {
      key: "seo",
      label: "SEO",
      weight: 25,
      color: "#2563EB",
    },
    {
      key: "performance",
      label: "Performance",
      weight: 25,
      color: "#0891B2",
    },
    {
      key: "accessibility",
      label: "Accessibility",
      weight: 15,
      color: "#7C3AED",
    },
    {
      key: "mobile",
      label: "Mobile Responsiveness",
      weight: 15,
      color: "#059669",
    },
    {
      key: "security",
      label: "Security",
      weight: 15,
      color: "#D97706",
    },
    {
      key: "content",
      label: "Content Quality",
      weight: 5,
      color: "#DB2777",
    },
  ],

  priorities: {
    critical: {
      label: "Critical",
      color: "#991B1B",
      background: "#FECACA",
      rank: 1,
    },

    high: {
      label: "High",
      color: "#DC2626",
      background: "#FEE2E2",
      rank: 2,
    },

    medium: {
      label: "Medium",
      color: "#D97706",
      background: "#FEF3C7",
      rank: 3,
    },

    low: {
      label: "Low",
      color: "#2563EB",
      background: "#DBEAFE",
      rank: 4,
    },
  },

  checkStatuses: {
    passed: {
      label: "Passed",
      color: "#16A34A",
      background: "#DCFCE7",
    },

    failed: {
      label: "Failed",
      color: "#DC2626",
      background: "#FEE2E2",
    },

    warning: {
      label: "Warning",
      color: "#D97706",
      background: "#FEF3C7",
    },

    not_tested: {
      label: "Not Tested",
      color: "#64748B",
      background: "#F1F5F9",
    },
  },

  limits: {
    maxTextLength: 4000,
    maxTitleLength: 300,
    maxRecommendations: 100,
    maxChecksPerCategory: 100,
    maxRoadmapTasks: 150,
  },

  disclaimers: {
    general:
      "This report reflects the available automated website audit findings at the time of analysis.",

    partial:
      "This is a partial audit. Some checks were not evaluated. Results should not be treated as a complete website assessment.",

    coverage:
      "Audit coverage represents the percentage of defined audit checks evaluated, not the percentage of website pages inspected.",

    ai:
      "AI-generated advice is supplementary and requires human review before implementation.",

    security:
      "Passive security checks do not replace penetration testing or a comprehensive security assessment.",

    improvement:
      "Recommendations do not guarantee improvements in rankings, revenue, performance or audit scores.",
  },
};

module.exports = PDF_CONFIG;