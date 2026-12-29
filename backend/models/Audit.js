const mongoose = require("mongoose");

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
      enum: ["passed", "failed", "warning", "not_tested"],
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
      enum: ["info", "low", "medium", "high", "critical"],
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
      enum: [
        "pending",
        "completed",
        "partial",
        "failed",
        "skipped",
      ],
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

// Website audit model
const auditSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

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

    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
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

    // Basic security analysis
    security: {
      type: categorySchema,
      default: () => ({}),
    },

    // Content quality analysis
    content: {
      type: categorySchema,
      default: () => ({}),
    },

    // Audit issue summary
    issueSummary: {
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

    // AI recommendations
    recommendations: [
      {
        title: {
          type: String,
          required: true,
        },

        description: {
          type: String,
          required: true,
        },

        category: {
          type: String,
          enum: [
            "seo",
            "performance",
            "accessibility",
            "mobile",
            "security",
            "content",
          ],
          required: true,
        },

        priority: {
          type: String,
          enum: ["low", "medium", "high", "critical"],
          default: "medium",
        },
      },
    ],

    // Audit execution details
    startedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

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

module.exports = mongoose.model("Audit", auditSchema);