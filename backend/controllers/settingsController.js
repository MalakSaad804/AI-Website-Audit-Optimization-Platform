const User = require("../models/User");
const bcrypt = require("bcryptjs");

// ==========================================
// Get Account Settings
// ==========================================

const getSettings = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user || !user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account is unavailable.",
      });
    }

    return res.status(200).json({
      success: true,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// Update Profile
// ==========================================

const updateProfile = async (req, res, next) => {
  try {
    const { name } = req.body || {};

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name must contain between 2 and 100 characters.",
      });
    }

    const user = await User.findOneAndUpdate(
      {
        _id: req.user._id,
        isActive: true,
      },
      {
        $set: {
          name: name.trim(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "Account is unavailable.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully!",
      user: user.toJSON(),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Invalid profile information.",
      });
    }

    next(error);
  }
};

// ==========================================
// Change Password
// ==========================================

const changePassword = async (req, res, next) => {
  try {
    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = req.body || {};

    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      typeof confirmPassword !== "string" ||
      !currentPassword ||
      Buffer.byteLength(currentPassword, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid password fields are required.",
      });
    }

    if (
      newPassword.length < 8 ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 8 characters and at most 72 bytes.",
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New passwords do not match.",
      });
    }

    const user = await User.findOne({
      _id: req.user._id,
      isActive: true,
    }).select("+password");

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "Account is unavailable.",
      });
    }

    const passwordMatches =
      await user.comparePassword(currentPassword);

    if (!passwordMatches) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message:
          "New password must be different from the current password.",
      });
    }

    // Hash password securely
    const hashedPassword = await bcrypt.hash(
      newPassword,
      12
    );

    // Atomic update prevents concurrent password
    // changes from overwriting each other.

    const result = await User.updateOne(
      {
        _id: user._id,
        isActive: true,
        password: user.password,
      },
      {
        $set: {
          password: hashedPassword,
        },
      },
      {
        runValidators: true,
      }
    );

    if (result.modifiedCount !== 1) {
      return res.status(409).json({
        success: false,
        message:
          "Account information changed. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Password changed successfully!",
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// Export Controller
// ==========================================

module.exports = {
  getSettings,
  updateProfile,
  changePassword,
};