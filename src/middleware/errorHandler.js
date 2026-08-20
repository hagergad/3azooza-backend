/**
 * Central error handler. Normalizes common Mongoose/JWT error types
 * into sensible HTTP status codes, and always returns JSON in the
 * shape { success: false, message, ...(stack in dev) }.
 */
function errorHandler(err, req, res, next) {
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || "Server error";

  // Mongoose bad ObjectId (e.g. GET /products/not-a-valid-id)
  if (err.name === "CastError" && err.kind === "ObjectId") {
    statusCode = 404;
    message = "Resource not found";
  }

  // Mongoose validation error
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(", ");
  }

  // Multer upload error (e.g. file too large, wrong field, bad file type)
  if (err.name === "MulterError" || err.message === "Only image files are allowed") {
    statusCode = 400;
    message = err.message;
  }

  // Mongoose duplicate key error (e.g. unique email or slug)
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0] || "field";
    message = `Duplicate value for '${field}' — it must be unique`;
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
  });
}

module.exports = errorHandler;
