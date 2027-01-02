require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const { rateLimit } = require("express-rate-limit");

const connectDB = require("./config/db");

const Audit = require("./models/Audit");

// Import API routes
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const auditRoutes = require("./routes/auditRoutes");
const aiRoutes = require("./routes/aiRoutes");
const reportRoutes = require("./routes/reportRoutes");
const websiteRoutes = require("./routes/websiteRoutes");
const settingsRoutes = require("./routes/settingsRoutes");

const app = express();

const PORT = Number(process.env.PORT) || 5001;

// ==========================================
// Security middleware
// ==========================================

app.use(helmet());

app.use(
  cors({
    origin:
      process.env.CLIENT_URL ||
      "http://localhost:5174",

    credentials: true,

    exposedHeaders: [
      "Content-Disposition",
      "Content-Length",
      "X-Report-AI-Included",
      "Retry-After",
    ],
  })
);

// ==========================================
// Body parser
// ==========================================

app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  })
);

// ==========================================
// Global API rate limiting
// ==========================================

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 300,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests! Please try again later.",
  },
});

app.use("/api", limiter);

// ==========================================
// Home route
// ==========================================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,

    message:
      "AI Website Audit Backend is Running!",
  });
});

// ==========================================
// Health check
// ==========================================

app.get("/api/health", (req, res) => {
  const databaseConnected =
    mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,

    message: databaseConnected
      ? "Server is Healthy!"
      : "Database is unavailable!",

    project:
      "AI Website Audit & Optimization Platform",

    version: "1.0.0",

    database: databaseConnected
      ? "Connected"
      : "Disconnected",

    auditEngine: "Available",

    pdfReportEngine: "Available",

    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// Authentication routes
// ==========================================

app.use("/api/auth", authRoutes);

// ==========================================
// Admin routes
// ==========================================

app.use("/api/admin", adminRoutes);

// ==========================================
// Website audit routes
// ==========================================

app.use("/api/audits", auditRoutes);

// ==========================================
// AI Assistant routes
// ==========================================

app.use("/api/ai", aiRoutes);

// ==========================================
// Professional PDF Report routes
// ==========================================

app.use("/api/reports", reportRoutes);

// ==========================================
// My Websites routes
// ==========================================

app.use("/api/websites", websiteRoutes);
app.use("/api/settings", settingsRoutes);

// ==========================================
// Not found middleware
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found!",
  });
});

// ==========================================
// Global error middleware
// ==========================================

app.use((err, req, res, next) => {
  console.error(err.message);

  if (res.headersSent) {
    return next(err);
  }

  res.status(err.status || 500).json({
    success: false,
    message: "Request could not be completed!",
  });
});

// ==========================================
// Recover interrupted audits
// Single-server deployment only
// ==========================================

const recoverInterruptedAudits = async () => {
  const result = await Audit.updateMany(
    {
      status: {
        $in: ["pending", "running"],
      },
    },
    {
      $set: {
        status: "failed",

        currentStep: "Audit interrupted",

        completedAt: new Date(),

        errorMessage:
          "The server restarted during this audit. Please start a new audit.",
      },
    },
    {
      runValidators: true,
    }
  );

  console.log(
    `Interrupted audits recovered: ${result.modifiedCount}`
  );
};

// ==========================================
// Start server
// ==========================================

const startServer = async () => {
  try {
    if (
      !process.env.JWT_SECRET ||
      process.env.JWT_SECRET.length < 64
    ) {
      throw new Error(
        "Configure a secure JWT_SECRET in .env"
      );
    }

    // Connect MongoDB
    await connectDB();

    // Complete recovery before accepting requests
    console.log(
      "Recovering interrupted audits..."
    );

    await recoverInterruptedAudits();

    // Start HTTP server
    const server = app.listen(PORT, () => {
      console.log(
        "===================================="
      );

      console.log(
        "AI Website Audit & Optimization"
      );

      console.log(
        `Server running on port ${PORT}`
      );

      console.log(
        `URL: http://localhost:${PORT}`
      );

      console.log(
        "Authentication API: /api/auth"
      );

      console.log(
        "Admin API: /api/admin"
      );

      console.log(
        "Website Audit API: /api/audits"
      );

      console.log(
        "AI Assistant API: /api/ai"
      );

      console.log(
        "PDF Report API: /api/reports"
      );

      console.log(
        "My Websites API: /api/websites"
      );

      console.log(
        "Settings API: /api/settings"
      );

      console.log(
        "Audit Engine: Available"
      );

      console.log(
        "PDF Report Engine: Available"
      );

      console.log(
        "===================================="
      );
    });

    server.on("error", (error) => {
      if (error.code === "EADDRINUSE") {
        console.error(
          `Port ${PORT} is already in use!`
        );
      } else {
        console.error(error.message);
      }

      process.exit(1);
    });
  } catch (error) {
    console.error(
      "Server startup failed:",
      error.message
    );

    process.exit(1);
  }
};

startServer();
