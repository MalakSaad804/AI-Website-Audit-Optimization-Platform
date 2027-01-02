const express = require("express");

const {
  rateLimit,
} = require("express-rate-limit");

const protect = require(
  "../middleware/authMiddleware"
);

const {
  downloadAuditReport,
} = require("../controllers/reportController");

const router = express.Router();

// Disable report response caching
router.use((req, res, next) => {
  res.setHeader(
    "Cache-Control",
    "private, no-store"
  );

  next();
});

// Protect all report routes
router.use(protect);

// PDF download rate limiter
const reportDownloadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  keyGenerator: (req) => {
    return String(req.user._id);
  },

  handler: (req, res) => {
    return res.status(429).json({
      success: false,

      message:
        "Too many report download requests. Please try again later.",

      code: "REPORT_DOWNLOAD_RATE_LIMIT",
    });
  },
});

// Download professional PDF report
router.get(
  "/:auditId/download",

  reportDownloadLimiter,

  downloadAuditReport
);

module.exports = router;