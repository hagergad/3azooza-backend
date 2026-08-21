const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

const productRoutes = require("./routes/productRoutes");
const authRoutes = require("./routes/authRoutes");

const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// =========================
// CORS Configuration
// =========================

const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

console.log("CORS_ORIGIN:", process.env.CORS_ORIGIN);

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// =========================
// Body Parsers
// =========================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// =========================
// Logger
// =========================

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// =========================
// Health / Test Routes
// =========================

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "3AZOZA backend API is running",
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "OK",
  });
});

// =========================
// API Routes
// =========================

app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);

// =========================
// Error Handling
// =========================

app.use(notFound);
app.use(errorHandler);

module.exports = app;