const mongoose = require("mongoose");

// ==========================================
// AI ANALYSIS SCHEMA
// ==========================================

const aiAnalysisSchema = new mongoose.Schema(
  {
    // Audit owner

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    // Original website audit

    audit: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Audit",
      required: true,
      immutable: true,
    },

    // Analysis version

    version: {
      type: String,
      required: true,
      default: "1.0",
    },

    // Audit data fingerprint

    auditFingerprint: {
      type: String,
      required: true,
      match: /^[a-f0-9]{64}$/,
    },

    // AI generation source

    source: {
      type: String,
      enum: [
        "generative_ai",
        "rule_based",
      ],
      required: true,
    },

    provider: {
      type: String,
      enum: ["gemini", "local"],
      required: true,
    },

    model: {
      type: String,
      default: null,
    },

    // Fallback information

    fallbackUsed: {
      type: Boolean,
      default: false,
    },

    fallbackReason: {
      type: String,
      default: null,
      maxlength: 200,
    },

    // Original audit scores

    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    coverage: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },

    auditStatus: {
      type: String,
      enum: ["completed", "partial"],
      required: true,
    },

    // Complete recommendation analysis

    analysis: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },

    // Intelligent audit insights

    insights: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },

    // Optimization strategy

    strategy: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },

    // Recommendation statistics

    totalRecommendations: {
      type: Number,
      min: 0,
      default: 0,
    },

    aiEnhancedRecommendations: {
      type: Number,
      min: 0,
      default: 0,
    },

    totalStrategyTasks: {
      type: Number,
      min: 0,
      default: 0,
    },

    // AI usage statistics

    usage: {
      inputTokens: {
        type: Number,
        min: 0,
        default: null,
      },

      outputTokens: {
        type: Number,
        min: 0,
        default: null,
      },

      totalTokens: {
        type: Number,
        min: 0,
        default: null,
      },
    },

    // Generation metadata

    generationDuration: {
      type: Number,
      min: 0,
      default: 0,
    },

    generatedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },

    // Cache expiration

    expiresAt: {
      type: Date,
      required: true,
    },
  },

  {
    timestamps: true,

    versionKey: false,

    collection: "ai_analyses",
  }
);

// ==========================================
// DATABASE INDEXES
// ==========================================

// One cached analysis per user and audit.

aiAnalysisSchema.index(
  {
    user: 1,
    audit: 1,
  },

  {
    unique: true,
  }
);

// Retrieve recent user analyses.

aiAnalysisSchema.index({
  user: 1,
  generatedAt: -1,
});

// Automatically remove expired cache records.

aiAnalysisSchema.index(
  {
    expiresAt: 1,
  },

  {
    expireAfterSeconds: 0,
  }
);

// ==========================================
// CACHE VALIDITY METHOD
// ==========================================

aiAnalysisSchema.methods.isCacheValid =
  function (fingerprint, version = "1.0") {
    return (
      this.auditFingerprint === fingerprint &&
      this.version === version &&
      this.expiresAt instanceof Date &&
      this.expiresAt.getTime() > Date.now()
    );
  };

// ==========================================
// MODEL EXPORT
// ==========================================

module.exports = mongoose.model(
  "AIAnalysis",
  aiAnalysisSchema
);