const express = require("express");

const {
  rateLimit,
} = require("express-rate-limit");

const protect = require("../middleware/authMiddleware");

const {
  getWebsites,
} = require("../controllers/websiteController");

const router = express.Router();

// ==========================================
// Disable Response Caching
// ==========================================

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// ==========================================
// Authentication
// ==========================================

router.use(protect);

// ==========================================
// Website API Rate Limiting
// ==========================================

const websiteLimiter = rateLimit({
  windowMs: 60 * 1000,

  limit: 60,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  keyGenerator: (req) => {
    return String(req.user._id);
  },

  handler: (req, res) => {
    return res.status(429).json({
      success: false,

      message:
        "Too many website requests. Please try again later.",

      code: "WEBSITE_RATE_LIMIT",
    });
  },
});

// ==========================================
// Website Routes
// ==========================================

// GET /api/websites
router.get(
  "/",
  websiteLimiter,
  getWebsites
);

// ==========================================
// Export Router
// ==========================================

module.exports = router;