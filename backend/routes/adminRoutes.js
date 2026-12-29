const express = require("express");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getAdminStats,
  getUsers,
  updateUserStatus,
} = require("../controllers/adminController");

const router = express.Router();

// Protect all admin endpoints
router.use(protect);
router.use(authorizeRoles("admin"));

// Admin statistics
router.get("/stats", getAdminStats);

// Get all users
router.get("/users", getUsers);

// Activate or deactivate user
router.patch(
  "/users/:id/status",
  updateUserStatus
);

module.exports = router;