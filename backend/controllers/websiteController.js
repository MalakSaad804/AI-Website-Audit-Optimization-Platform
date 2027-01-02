const mongoose = require("mongoose");

const Audit = require("../models/Audit");

// ==========================================
// Configuration
// ==========================================

const EVALUATED_STATUSES = [
  "completed",
  "partial",
];

// ==========================================
// Escape Search Input
// ==========================================

const escapeRegex = (value) => {
  return value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );
};

// ==========================================
// GET /api/websites
// Get unique audited websites
// ==========================================

const getWebsites = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(
      String(req.user._id)
    );

    // Pagination

    const page = Math.min(
      10000,
      Math.max(
        1,
        parseInt(req.query.page, 10) || 1
      )
    );

    const limit = Math.min(
      50,
      Math.max(
        1,
        parseInt(req.query.limit, 10) || 12
      )
    );

    const skip = (page - 1) * limit;

    // Search

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().slice(0, 100)
        : "";

    // Score filter

    const health =
      req.query.health || "all";

    const allowedHealth = [
      "all",
      "healthy",
      "needs_improvement",
      "poor",
    ];

    if (!allowedHealth.includes(health)) {
      return res.status(400).json({
        success: false,
        message: "Invalid website health filter.",
      });
    }

    // ========================================
    // Base Aggregation Pipeline
    // ========================================

    const basePipeline = [

      // Only current user's evaluated audits

      {
        $match: {
          user: userId,

          status: {
            $in: EVALUATED_STATUSES,
          },

          domain: {
            $type: "string",
            $ne: "",
          },

          overallScore: {
            $type: "number",
            $gte: 0,
            $lte: 100,
          },
        },
      },

      // Latest audit first

      {
        $sort: {
          createdAt: -1,
          _id: -1,
        },
      },

      // Group audits by domain

      {
        $group: {
          _id: {
            $toLower: "$domain",
          },

          domain: {
            $first: "$domain",
          },

          websiteTitle: {
            $first: "$websiteTitle",
          },

          url: {
            $first: "$url",
          },

          finalUrl: {
            $first: "$finalUrl",
          },

          latestAuditId: {
            $first: "$_id",
          },

          latestScore: {
            $first: "$overallScore",
          },

          latestStatus: {
            $first: "$status",
          },

          latestAuditDate: {
            $first: "$createdAt",
          },

          coverage: {
            $first: "$checkStatistics.coverage",
          },

          issueSummary: {
            $first: "$issueSummary",
          },

          totalRecommendations: {
            $first: "$totalRecommendations",
          },

          totalAudits: {
            $sum: 1,
          },

          averageScore: {
            $avg: "$overallScore",
          },

          firstAuditDate: {
            $min: "$createdAt",
          },
        },
      },

      // Calculate website score classification

      {
        $addFields: {
          averageScore: {
            $round: ["$averageScore", 0],
          },

          healthStatus: {
            $switch: {
              branches: [
                {
                  case: {
                    $gte: ["$latestScore", 80],
                  },
                  then: "healthy",
                },
                {
                  case: {
                    $gte: ["$latestScore", 50],
                  },
                  then: "needs_improvement",
                },
              ],

              default: "poor",
            },
          },
        },
      },
    ];

    // ========================================
    // Search and Health Filters
    // ========================================

    const filter = {};

    if (search) {
      const regex = new RegExp(
        escapeRegex(search),
        "i"
      );

      filter.$or = [
        { domain: regex },
        { websiteTitle: regex },
        { url: regex },
      ];
    }

    if (health !== "all") {
      filter.healthStatus = health;
    }

    // ========================================
    // Website Statistics and Pagination
    // ========================================

    const result = await Audit.aggregate([
      ...basePipeline,

      {
        $facet: {

          // Global website statistics

          statistics: [
            {
              $group: {
                _id: null,

                totalWebsites: {
                  $sum: 1,
                },

                totalAudits: {
                  $sum: "$totalAudits",
                },

                averageScore: {
                  $avg: "$latestScore",
                },

                healthyWebsites: {
                  $sum: {
                    $cond: [
                      {
                        $eq: [
                          "$healthStatus",
                          "healthy",
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },

                needsImprovement: {
                  $sum: {
                    $cond: [
                      {
                        $eq: [
                          "$healthStatus",
                          "needs_improvement",
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },

                poorWebsites: {
                  $sum: {
                    $cond: [
                      {
                        $eq: [
                          "$healthStatus",
                          "poor",
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],

          // Filtered website list

          websites: [
            {
              $match: filter,
            },

            {
              $sort: {
                latestAuditDate: -1,
                _id: 1,
              },
            },

            {
              $skip: skip,
            },

            {
              $limit: limit,
            },
          ],

          // Accurate filtered count

          metadata: [
            {
              $match: filter,
            },

            {
              $count: "total",
            },
          ],
        },
      },
    ])
      .allowDiskUse(true)
      .option({
        maxTimeMS: 10000,
      });

    const data = result[0] || {};

    const stats = data.statistics?.[0] || {};

    const websites = data.websites || [];

    const total =
      data.metadata?.[0]?.total || 0;

    // ========================================
    // API Response
    // ========================================

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,

      message: "Websites retrieved successfully.",

      statistics: {
        totalWebsites:
          stats.totalWebsites || 0,

        totalAudits:
          stats.totalAudits || 0,

        healthyWebsites:
          stats.healthyWebsites || 0,

        needsImprovement:
          stats.needsImprovement || 0,

        poorWebsites:
          stats.poorWebsites || 0,

        averageScore:
          stats.averageScore == null
            ? null
            : Math.round(stats.averageScore),
      },

      websites,

      pagination: {
        page,
        limit,
        total,

        totalPages: Math.ceil(total / limit),

        hasNextPage:
          skip + limit < total,

        hasPreviousPage:
          page > 1,
      },
    });

  } catch (error) {
    return next(error);
  }
};

// ==========================================
// Export Controller
// ==========================================

module.exports = {
  getWebsites,
};