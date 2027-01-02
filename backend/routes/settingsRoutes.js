const express = require("express");
const { rateLimit } = require("express-rate-limit");

const protect = require("../middleware/authMiddleware");

const {
  getSettings,
  updateProfile,
  changePassword,
} = require("../controllers/settingsController");

const router = express.Router();

// Disable caching
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// Require authentication
router.use(protect);

// ==========================================
// General Settings Rate Limiter
// ==========================================

const settingsLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  keyGenerator: (req) => String(req.user._id),

  message: {
    success: false,
    message:
      "Too many settings requests. Please try again later.",
  },
});

// ==========================================
// Password Change Rate Limiter
// ==========================================

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  keyGenerator: (req) => String(req.user._id),

  message: {
    success: false,
    message:
      "Too many password change attempts. Try again after 15 minutes.",
  },
});

// ==========================================
// Settings Routes
// ==========================================

router.get(
  "/",
  settingsLimiter,
  getSettings
);

router.patch(
  "/profile",
  settingsLimiter,
  updateProfile
);

router.patch(
  "/password",
  passwordLimiter,
  changePassword
);

module.exports = router;