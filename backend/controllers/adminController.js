const mongoose = require("mongoose");
const User = require("../models/User");

// GET /api/admin/stats
const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      activeUsers,
      inactiveUsers,
      totalAdmins,
      regularUsers,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: false }),
      User.countDocuments({ role: "admin" }),
      User.countDocuments({ role: "user" }),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        totalAdmins,
        regularUsers,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/users
const getUsers = async (req, res, next) => {
  try {
    const page = Math.max(
      1,
      Math.min(
        100000,
        parseInt(req.query.page, 10) || 1
      )
    );

    const limit = Math.min(
      100,
      Math.max(
        1,
        parseInt(req.query.limit, 10) || 10
      )
    );

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().slice(0, 100)
        : "";

    const role = req.query.role;
    const status = req.query.status;

    const filter = {};

    // Search by name or email
    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        {
          name: {
            $regex: escapedSearch,
            $options: "i",
          },
        },
        {
          email: {
            $regex: escapedSearch,
            $options: "i",
          },
        },
      ];
    }

    // Filter by role
    if (["admin", "user"].includes(role)) {
      filter.role = role;
    }

    // Filter by account status
    if (status === "active") {
      filter.isActive = true;
    }

    if (status === "inactive") {
      filter.isActive = false;
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find(filter)
        .select(
          "_id name email role isActive lastLogin createdAt updatedAt"
        )
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/users/:id/status
const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body || {};

    // Validate MongoDB ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID!",
      });
    }

    // Validate status
    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false!",
      });
    }

    // Prevent self-deactivation
    if (String(req.user._id) === String(id)) {
      return res.status(403).json({
        success: false,
        message: "You cannot modify your own account status!",
      });
    }

    // Update regular users only
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: id,
        role: "user",
      },
      {
        $set: { isActive },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select(
      "_id name email role isActive lastLogin createdAt updatedAt"
    );

    if (!updatedUser) {
      const existingUser = await User.exists({
        _id: id,
      });

      if (!existingUser) {
        return res.status(404).json({
          success: false,
          message: "User not found!",
        });
      }

      return res.status(403).json({
        success: false,
        message: "Administrator accounts are protected!",
      });
    }

    res.status(200).json({
      success: true,
      message: isActive
        ? "User activated successfully!"
        : "User deactivated successfully!",
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
  getUsers,
  updateUserStatus,
};