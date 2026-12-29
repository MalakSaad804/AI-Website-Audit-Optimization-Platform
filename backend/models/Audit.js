const mongoose = require("mongoose");

// Supported audit categories
const AUDIT_CATEGORIES = [
  "seo",
  "performance",
  "accessibility",
  "mobile",
  "security",
  "content",
];

const CATEGORY_STATUSES = [
  "pending",
  "completed",
  "partial",
  "failed",
  "skipped",
];

// Individual audit checks
const checkSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: [
        "passed",
        "failed",
        "warning",
        "not_tested",
      ],
      default: "not_tested",
    },

    message: {
      type: String,
      default: "",
    },

    recommendation: {
      type: String,
      default: "",
    },

    severity: {
      type: String,
      enum: [
        "info",
        "low",
        "medium",
        "high",
        "critical",
      ],
      default: "info",
    },

    value: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    _id: false,
  }
);

// Individual audit categories
const categorySchema = new mongoose.Schema(
  {
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },

    status: {
      type: String,
      enum: CATEGORY_STATUSES,
      default: "pending",
    },

    summary: {
      type: String,
      default: "",
    },

    checks: {
      type: [checkSchema],
      default: [],
    },

    metrics: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
    },
  },
  {
    _id: false,
  }
);

// Weighted category scores
const categoryScoreSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: AUDIT_CATEGORIES,
      required: true,
    },

    label: {
      type: String,
      required: true,
      trim: true,
    },

    score: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },

    weight: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },

    status: {
      type: String,
      enum: CATEGORY_STATUSES,
      default: "pending",
    },

    weightedContribution: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
  },
  {
    _id: false,
  }
);

// Audit check statistics
const checkStatisticsSchema = new mongoose.Schema(
  {
    totalChecks: {
      type: Number,
      min: 0,
      default: 0,
    },

    passedChecks: {
      type: Number,
      min: 0,
      default: 0,
    },

    failedChecks: {
      type: Number,
      min: 0,
      default: 0,
    },

    warningChecks: {
      type: Number,
      min: 0,
      default: 0,
    },

    notTestedChecks: {
      type: Number,
      min: 0,
      default: 0,
    },

    testedChecks: {
      type: Number,
      min: 0,
      default: 0,
    },

    coverage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
  },
  {
    _id: false,
  }
);

// Audit issue summary
const issueSummarySchema = new mongoose.Schema(
  {
    total: {
      type: Number,
      min: 0,
      default: 0,
    },

    critical: {
      type: Number,
      min: 0,
      default: 0,
    },

    high: {
      type: Number,
      min: 0,
      default: 0,
    },

    medium: {
      type: Number,
      min: 0,
      default: 0,
    },

    low: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  {
    _id: false,
  }
);

// Rule-based recommendations
const recommendationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      enum: AUDIT_CATEGORIES,
      required: true,
    },

    priority: {
      type: String,
      enum: [
        "low",
        "medium",
        "high",
        "critical",
      ],
      default: "medium",
    },
  }
);

// Main website audit model
const auditSchema = new mongoose.Schema(
  {
    // Audit owner
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Website information
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },

    finalUrl: {
      type: String,
      default: "",
    },

    domain: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    websiteTitle: {
      type: String,
      default: "",
    },

    // Audit lifecycle
    status: {
      type: String,
      enum: [
        "pending",
        "running",
        "completed",
        "partial",
        "failed",
        "cancelled",
      ],
      default: "pending",
    },

    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    currentStep: {
      type: String,
      default: "Waiting to start audit",
    },

    // Overall website health
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },

    healthStatus: {
      type: String,
      enum: [
        "Excellent",
        "Good",
        "Needs Improvement",
        "Poor",
        "Not Evaluated",
      ],
      default: "Not Evaluated",
    },

    availableWeight: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    categoryScores: {
      type: [categoryScoreSchema],
      default: [],
    },

    // SEO analysis
    seo: {
      type: categorySchema,
      default: () => ({}),
    },

    // Performance analysis
    performance: {
      type: categorySchema,
      default: () => ({}),
    },

    // Accessibility analysis
    accessibility: {
      type: categorySchema,
      default: () => ({}),
    },

    // Mobile responsiveness
    mobile: {
      type: categorySchema,
      default: () => ({}),
    },

    // Passive security analysis
    security: {
      type: categorySchema,
      default: () => ({}),
    },

    // Content quality analysis
    content: {
      type: categorySchema,
      default: () => ({}),
    },

    // Overall check statistics
    checkStatistics: {
      type: checkStatisticsSchema,
      default: () => ({}),
    },

    // Audit issue summary
    issueSummary: {
      type: issueSummarySchema,
      default: () => ({}),
    },

    // Improvement recommendations
    recommendations: {
      type: [recommendationSchema],
      default: [],
    },

    totalRecommendations: {
      type: Number,
      min: 0,
      default: 0,
    },

    // Overall audit summary
    summary: {
      type: String,
      default: "",
    },

    // Audit execution details
    startedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    // Duration in milliseconds
    duration: {
      type: Number,
      min: 0,
      default: null,
    },

    errorMessage: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Database indexes
auditSchema.index({
  user: 1,
  createdAt: -1,
});

auditSchema.index({
  user: 1,
  domain: 1,
  createdAt: -1,
});

auditSchema.index({
  status: 1,
  createdAt: -1,
});

// Clean JSON response
auditSchema.set("toJSON", {
  transform: function (doc, ret) {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model(
  "Audit",
  auditSchema
);