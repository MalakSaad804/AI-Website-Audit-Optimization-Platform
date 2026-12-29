const express = require("express");
const { rateLimit } = require("express-rate-limit");

const {
  createAudit,
  getAudits,
  getAuditById,
  getAuditProgress,
  getAuditStats,
  deleteAudit,
} = require("../controllers/auditController");

// Correct authentication middleware import
const protect = require("../middleware/authMiddleware");

const router = express.Router();

// Protect all audit routes
router.use(protect);

// Prevent caching of private audit data
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Limit new audit requests per user
const createAuditLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 10,

  standardHeaders: true,

  legacyHeaders: false,

  keyGenerator: (req) => {
    return String(req.user._id);
  },

  handler: (req, res) => {
    return res.status(429).json({
      success: false,
      message:
        "Too many audit requests. Please try again after 15 minutes.",
    });
  },
});

// ==========================================
// Dashboard statistics
// GET /api/audits/stats
// ==========================================

router.get("/stats", getAuditStats);

// ==========================================
// Create audit
// POST /api/audits
// ==========================================

router.post(
  "/",
  createAuditLimiter,
  createAudit
);

// ==========================================
// Get audit history
// GET /api/audits
// ==========================================

router.get("/", getAudits);

// ==========================================
// Get audit progress
// GET /api/audits/:id/progress
// ==========================================

router.get(
  "/:id/progress",
  getAuditProgress
);

// ==========================================
// Get complete audit results
// GET /api/audits/:id
// ==========================================

router.get("/:id", getAuditById);

// ==========================================
// Delete finished audit
// DELETE /api/audits/:id
// ==========================================

router.delete("/:id", deleteAudit);

module.exports = router;
