const mongoose = require("mongoose");

const Audit = require("../models/Audit");

const {
  normalizeUrl,
} = require("../validators/urlValidator");

const {
  runWebsiteAudit,
} = require("../services/auditEngine");

// Background execution limits
const MAX_CONCURRENT_AUDITS = 2;

const activeAudits = new Set();
const activeUsers = new Set();

let reservedSlots = 0;

// Audit statuses
const AUDIT_STATUSES = [
  "pending",
  "running",
  "completed",
  "partial",
  "failed",
  "cancelled",
];

const FINISHED_STATUSES = [
  "completed",
  "partial",
  "failed",
  "cancelled",
];

// Fields returned in audit history
const HISTORY_FIELDS = [
  "url",
  "finalUrl",
  "domain",
  "websiteTitle",
  "status",
  "progress",
  "currentStep",
  "overallScore",
  "healthStatus",
  "issueSummary",
  "checkStatistics",
  "totalRecommendations",
  "duration",
  "createdAt",
  "completedAt",
].join(" ");

// Validate MongoDB ID
const isValidId = (id) => {
  return mongoose.isObjectIdOrHexString(id);
};

// Escape search input
const escapeRegex = (value) => {
  return value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );
};

// Return safe audit error
const getSafeAuditError = () => {
  return (
    "Website audit could not be completed. " +
    "Check the website URL and availability, " +
    "then try again."
  );
};

// ==========================================
// Execute background website audit
// ==========================================

const executeAudit = async (auditId, userId, url) => {
  const auditKey = String(auditId);
  const userKey = String(userId);

  activeAudits.add(auditKey);

  const startedAt = new Date();

  try {
    const audit = await Audit.findOneAndUpdate(
      {
        _id: auditId,
        user: userId,
        status: "pending",
      },
      {
        $set: {
          status: "running",
          progress: 0,
          currentStep: "Starting website audit",
          startedAt,
          errorMessage: "",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!audit) {
      return;
    }

    // Execute all six analysis engines
    const result = await runWebsiteAudit(
      url,
      async (update) => {
        // Keep progress below 100 until
        // the final result has been saved.
        const progress = Math.min(
          99,
          Math.max(0, update.progress)
        );

        await Audit.updateOne(
          {
            _id: auditId,
            user: userId,
            status: "running",
          },
          {
            $set: {
              progress,
              currentStep:
                progress === 99
                  ? "Saving audit results"
                  : update.currentStep,
            },
          },
          {
            runValidators: true,
          }
        );
      }
    );

    // Save complete audit results
    const finalAudit = await Audit.findOneAndUpdate(
      {
        _id: auditId,
        user: userId,
        status: "running",
      },
      {
        $set: {
          finalUrl: result.finalUrl,
          domain: result.domain,
          websiteTitle: result.websiteTitle,

          status: result.status,
          progress: 100,
          currentStep: result.currentStep,

          overallScore: result.overallScore,
          healthStatus: result.healthStatus,
          availableWeight: result.availableWeight,
          categoryScores: result.categoryScores,

          seo: result.seo,
          performance: result.performance,
          accessibility: result.accessibility,
          mobile: result.mobile,
          security: result.security,
          content: result.content,

          checkStatistics: result.checkStatistics,
          issueSummary: result.issueSummary,

          recommendations: result.recommendations,
          totalRecommendations:
            result.totalRecommendations,

          summary: result.summary,

          startedAt,
          completedAt: new Date(),

          duration: Date.now() - startedAt.getTime(),

          errorMessage:
            result.status === "failed"
              ? getSafeAuditError()
              : "",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (finalAudit) {
      console.log(
        `[Audit ${auditKey}] Finished: ${finalAudit.status}`
      );

      console.log(
        `[Audit ${auditKey}] Score: ${finalAudit.overallScore}`
      );
    }
  } catch (error) {
    console.error(
      `[Audit ${auditKey}] Failed:`,
      error.message
    );

    try {
      await Audit.updateOne(
        {
          _id: auditId,
          user: userId,
          status: {
            $in: ["pending", "running"],
          },
        },
        {
          $set: {
            status: "failed",
            currentStep: "Website audit failed",
            completedAt: new Date(),
            duration: Date.now() - startedAt.getTime(),
            errorMessage: getSafeAuditError(),
          },
        },
        {
          runValidators: true,
        }
      );
    } catch (databaseError) {
      console.error(
        `[Audit ${auditKey}] Failed to save error:`,
        databaseError.message
      );
    }
  } finally {
    activeAudits.delete(auditKey);
    activeUsers.delete(userKey);

    reservedSlots = Math.max(
      0,
      reservedSlots - 1
    );
  }
};

// ==========================================
// POST /api/audits
// Create new website audit
// ==========================================

const createAudit = async (req, res, next) => {
  let slotReserved = false;
  let handedToWorker = false;

  const userId = req.user._id;
  const userKey = String(userId);

  try {
    const { url } = req.body || {};

    if (
      typeof url !== "string" ||
      !url.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Website URL is required.",
      });
    }

    // Normalize and validate URL format
    let normalizedUrl;
    let domain;

    try {
      const normalized = normalizeUrl(url);

      const parsedUrl = new URL(normalized);

      normalizedUrl = parsedUrl.href;
      domain = parsedUrl.hostname
        .replace(/^\[|\]$/g, "")
        .replace(/\.$/, "")
        .toLowerCase();
    } catch {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid HTTP or HTTPS website URL.",
      });
    }

    // Only one active audit per user
    if (activeUsers.has(userKey)) {
      return res.status(409).json({
        success: false,
        message:
          "You already have an audit in progress.",
      });
    }

    // Limit total background audits
    if (reservedSlots >= MAX_CONCURRENT_AUDITS) {
      res.set("Retry-After", "10");

      return res.status(429).json({
        success: false,
        message:
          "Audit engine is busy. Please try again shortly.",
      });
    }

    // Reserve before asynchronous database operations
    activeUsers.add(userKey);
    reservedSlots += 1;
    slotReserved = true;

    // Check existing active audit
    const existingAudit = await Audit.findOne({
      user: userId,
      status: {
        $in: ["pending", "running"],
      },
    }).select("_id status progress");

    if (existingAudit) {
      return res.status(409).json({
        success: false,
        message:
          "You already have an unfinished audit.",
        auditId: existingAudit._id,
      });
    }

    // Create pending audit document
    const audit = await Audit.create({
      user: userId,
      url: normalizedUrl,
      domain,
      status: "pending",
      progress: 0,
      currentStep: "Waiting to start audit",
    });

    // Start background execution
    setImmediate(() => {
      executeAudit(
        audit._id,
        userId,
        normalizedUrl
      ).catch((error) => {
        console.error(
          "Unexpected audit execution error:",
          error.message
        );
      });
    });

    handedToWorker = true;

    // Respond without waiting for audit completion
    return res.status(202).json({
      success: true,
      message: "Website audit started successfully.",
      auditId: audit._id,
      audit: {
        _id: audit._id,
        url: audit.url,
        domain: audit.domain,
        status: audit.status,
        progress: audit.progress,
        currentStep: audit.currentStep,
        createdAt: audit.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  } finally {
    if (slotReserved && !handedToWorker) {
      activeUsers.delete(userKey);

      reservedSlots = Math.max(
        0,
        reservedSlots - 1
      );
    }
  }
};

// ==========================================
// GET /api/audits
// Get user's audit history
// ==========================================

const getAudits = async (req, res, next) => {
  try {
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
        parseInt(req.query.limit, 10) || 10
      )
    );

    const skip = (page - 1) * limit;

    const filter = {
      user: req.user._id,
    };

    // Filter by audit status
    if (
      req.query.status &&
      req.query.status !== "all"
    ) {
      if (
        !AUDIT_STATUSES.includes(req.query.status)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid audit status.",
        });
      }

      filter.status = req.query.status;
    }

    // Search website URL, domain or title
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().slice(0, 100)
        : "";

    if (search) {
      const searchRegex = new RegExp(
        escapeRegex(search),
        "i"
      );

      filter.$or = [
        { domain: searchRegex },
        { url: searchRegex },
        { websiteTitle: searchRegex },
      ];
    }

    const [audits, total] = await Promise.all([
      Audit.find(filter)
        .select(HISTORY_FIELDS)
        .sort({
          createdAt: -1,
          _id: -1,
        })
        .skip(skip)
        .limit(limit)
        .lean(),

      Audit.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      audits,

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: skip + limit < total,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// ==========================================
// GET /api/audits/:id
// Get complete audit results
// ==========================================

const getAuditById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid audit ID.",
      });
    }

    const audit = await Audit.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!audit) {
      return res.status(404).json({
        success: false,
        message: "Audit not found.",
      });
    }

    return res.status(200).json({
      success: true,
      audit,
    });
  } catch (error) {
    return next(error);
  }
};

// ==========================================
// GET /api/audits/:id/progress
// Get real-time audit progress
// ==========================================

const getAuditProgress = async (
  req,
  res,
  next
) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid audit ID.",
      });
    }

    const audit = await Audit.findOne({
      _id: id,
      user: req.user._id,
    })
      .select(
        "_id domain status progress currentStep " +
        "overallScore healthStatus startedAt " +
        "completedAt duration errorMessage"
      )
      .lean();

    if (!audit) {
      return res.status(404).json({
        success: false,
        message: "Audit not found.",
      });
    }

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,

      audit: {
        ...audit,

        isFinished: FINISHED_STATUSES.includes(
          audit.status
        ),
      },
    });
  } catch (error) {
    return next(error);
  }
};

// ==========================================
// GET /api/audits/stats
// Dashboard statistics
// ==========================================

const getAuditStats = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(
      String(req.user._id)
    );

    const evaluatedStatuses = [
      "completed",
      "partial",
    ];

    const [statistics, websites, recentAudits] =
      await Promise.all([
        Audit.aggregate([
          {
            $match: {
              user: userId,
            },
          },

          {
            $group: {
              _id: null,

              totalAudits: {
                $sum: 1,
              },

              completedAudits: {
                $sum: {
                  $cond: [
                    {
                      $eq: [
                        "$status",
                        "completed",
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },

              partialAudits: {
                $sum: {
                  $cond: [
                    {
                      $eq: [
                        "$status",
                        "partial",
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },

              failedAudits: {
                $sum: {
                  $cond: [
                    {
                      $eq: [
                        "$status",
                        "failed",
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },

              activeAudits: {
                $sum: {
                  $cond: [
                    {
                      $in: [
                        "$status",
                        ["pending", "running"],
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },

              averageScore: {
                $avg: {
                  $cond: [
                    {
                      $in: [
                        "$status",
                        evaluatedStatuses,
                      ],
                    },
                    "$overallScore",
                    null,
                  ],
                },
              },

              totalIssues: {
                $sum: {
                  $ifNull: [
                    "$issueSummary.total",
                    0,
                  ],
                },
              },

              criticalIssues: {
                $sum: {
                  $ifNull: [
                    "$issueSummary.critical",
                    0,
                  ],
                },
              },

              totalRecommendations: {
                $sum: {
                  $ifNull: [
                    "$totalRecommendations",
                    0,
                  ],
                },
              },
            },
          },
        ]),

        Audit.distinct("domain", {
          user: userId,
          status: {
            $in: evaluatedStatuses,
          },
        }),

        Audit.find({
          user: userId,
        })
          .select(HISTORY_FIELDS)
          .sort({
            createdAt: -1,
            _id: -1,
          })
          .limit(5)
          .lean(),
      ]);

    const stats = statistics[0] || {};

    return res.status(200).json({
      success: true,

      stats: {
        totalAudits: stats.totalAudits || 0,

        completedAudits:
          stats.completedAudits || 0,

        partialAudits:
          stats.partialAudits || 0,

        failedAudits:
          stats.failedAudits || 0,

        activeAudits:
          stats.activeAudits || 0,

        totalWebsites: websites.length,

        averageScore:
          stats.averageScore == null
            ? null
            : Math.round(stats.averageScore),

        totalIssues:
          stats.totalIssues || 0,

        criticalIssues:
          stats.criticalIssues || 0,

        totalRecommendations:
          stats.totalRecommendations || 0,
      },

      recentAudits,
    });
  } catch (error) {
    return next(error);
  }
};

// ==========================================
// DELETE /api/audits/:id
// Delete finished audit
// ==========================================

const deleteAudit = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid audit ID.",
      });
    }

    const deletedAudit =
      await Audit.findOneAndDelete({
        _id: id,
        user: req.user._id,
        status: {
          $in: FINISHED_STATUSES,
        },
      });

    if (!deletedAudit) {
      const existingAudit = await Audit.findOne({
        _id: id,
        user: req.user._id,
      }).select("status");

      if (!existingAudit) {
        return res.status(404).json({
          success: false,
          message: "Audit not found.",
        });
      }

      return res.status(409).json({
        success: false,
        message:
          "An active audit cannot be deleted.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Audit deleted successfully.",
    });
  } catch (error) {
    return next(error);
  }
};

// Export controller functions
module.exports = {
  createAudit,
  getAudits,
  getAuditById,
  getAuditProgress,
  getAuditStats,
  deleteAudit,
};