const express = require("express");

const {
  rateLimit,
} = require("express-rate-limit");

const protect = require(
  "../middleware/authMiddleware"
);

const {
  getAIStatus,
  generateAIAnalysis,
  getAIAnalysis,
  getAIInsights,
  getAIStrategy,
} = require("../controllers/aiController");

// ==========================================
// INITIALIZE ROUTER
// ==========================================

const router = express.Router();

// ==========================================
// PRIVATE RESPONSE MIDDLEWARE
// ==========================================

const disableResponseCaching = (
  req,
  res,
  next
) => {
  res.setHeader(
    "Cache-Control",
    "no-store"
  );

  next();
};

// ==========================================
// PROTECT ALL AI ROUTES
// ==========================================

router.use(disableResponseCaching);

router.use(protect);

// ==========================================
// AI GENERATION RATE LIMITER
// ==========================================

const aiGenerationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 5,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  keyGenerator: (req) =>
    String(req.user._id),

  handler: (req, res) => {
    return res.status(429).json({
      success: false,

      message:
        "AI generation request limit reached. Please try again later.",

      code: "AI_GENERATION_RATE_LIMIT",
    });
  },
});

// ==========================================
// AI READ RATE LIMITER
// ==========================================

const aiReadLimiter = rateLimit({
  windowMs: 60 * 1000,

  limit: 60,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  keyGenerator: (req) =>
    String(req.user._id),

  handler: (req, res) => {
    return res.status(429).json({
      success: false,

      message:
        "Too many AI read requests. Please try again shortly.",

      code: "AI_READ_RATE_LIMIT",
    });
  },
});

// ==========================================
// AI PROVIDER STATUS
// GET /api/ai/status
// ==========================================

router.get(
  "/status",

  aiReadLimiter,

  getAIStatus
);

// ==========================================
// GENERATE AI ANALYSIS
// POST /api/ai/:auditId/generate
// ==========================================

router.post(
  "/:auditId/generate",

  aiGenerationLimiter,

  generateAIAnalysis
);

// ==========================================
// GET SAVED AI ANALYSIS
// GET /api/ai/:auditId/analysis
// ==========================================

router.get(
  "/:auditId/analysis",

  aiReadLimiter,

  getAIAnalysis
);

// ==========================================
// GET INTELLIGENT INSIGHTS
// GET /api/ai/:auditId/insights
// ==========================================

router.get(
  "/:auditId/insights",

  aiReadLimiter,

  getAIInsights
);

// ==========================================
// GET OPTIMIZATION STRATEGY
// GET /api/ai/:auditId/strategy
// ==========================================

router.get(
  "/:auditId/strategy",

  aiReadLimiter,

  getAIStrategy
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;