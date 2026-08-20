const jwt = require("jsonwebtoken");
const asyncHandler = require("./asyncHandler");
const Admin = require("../models/Admin");

/**
 * Protects a route: requires a valid `Authorization: Bearer <token>`
 * header signed with JWT_SECRET. Attaches the authenticated admin
 * (without the password hash) to req.admin.
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  }

  if (!token) {
    res.status(401);
    throw new Error("Not authorized — no token provided");
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const admin = await Admin.findById(decoded.id);

    if (!admin) {
      res.status(401);
      throw new Error("Not authorized — admin no longer exists");
    }

    req.admin = admin;
    next();
  } catch (error) {
    res.status(401);
    throw new Error("Not authorized — invalid or expired token");
  }
});

module.exports = { protect };
