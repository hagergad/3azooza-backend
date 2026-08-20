const jwt = require("jsonwebtoken");

/**
 * Signs a JWT for a given admin id. Expiry is configurable via
 * JWT_EXPIRES_IN (defaults to 7 days if not set).
 */
function generateToken(adminId) {
  return jwt.sign({ id: adminId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

module.exports = generateToken;
