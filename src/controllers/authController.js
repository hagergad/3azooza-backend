const asyncHandler = require("../middleware/asyncHandler");
const Admin = require("../models/Admin");
const generateToken = require("../utils/generateToken");

/**
 * @desc    Log in an admin with email + password
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  // .select("+password") because the schema excludes it by default
  const admin = await Admin.findOne({ email: email.toLowerCase() }).select("+password");

  if (!admin || !(await admin.comparePassword(password))) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  res.status(200).json({
    success: true,
    data: {
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      token: generateToken(admin._id),
    },
  });
});

/**
 * @desc    Get the currently authenticated admin's profile
 * @route   GET /api/auth/me
 * @access  Private (admin)
 */
const getAdminProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      _id: req.admin._id,
      name: req.admin.name,
      email: req.admin.email,
    },
  });
});

module.exports = { loginAdmin, getAdminProfile };
