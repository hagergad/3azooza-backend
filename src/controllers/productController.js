const asyncHandler = require("../middleware/asyncHandler");
const Product = require("../models/Product");
const { uploadFilesToCloudinary } = require("../utils/uploadToCloudinary");

/**
 * @desc    Get all products (optionally filtered/sorted/paginated)
 * @route   GET /api/products
 * @access  Public
 * Query params supported:
 *   category      — exact category match, e.g. ?category=Teddy Bears
 *   isBestSeller  — "true" | "false"
 *   isNew         — "true" | "false"
 *   search        — case-insensitive match on name
 *   sort          — "price_asc" | "price_desc" | "rating" | "newest" (default: newest)
 *   page, limit   — pagination (default page=1, limit=20)
 */
const getProducts = asyncHandler(async (req, res) => {
  const { category, isBestSeller, isNew, search, sort } = req.query;

  const filter = {};
  if (category) filter.category = category;
  if (isBestSeller !== undefined) filter.isBestSeller = isBestSeller === "true";
  if (isNew !== undefined) filter.isNew = isNew === "true";
  if (search) filter.name = { $regex: search, $options: "i" };

  const sortMap = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { rating: -1 },
    newest: { createdAt: -1 },
  };
  const sortBy = sortMap[sort] || sortMap.newest;

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortBy).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    count: products.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    data: products,
  });
});

/**
 * @desc    Get a single product by its MongoDB _id
 * @route   GET /api/products/:id
 * @access  Public
 */
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  res.status(200).json({ success: true, data: product });
});

/**
 * @desc    Create a new product
 * @route   POST /api/products
 * @access  Private (admin)
 */
const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    category,
    price,
    description,
    material,
    weight,
    rating,
    stock,
    isBestSeller,
    isNew,
    images,
  } = req.body;

  // If the admin uploaded image files (multipart/form-data, field
  // "images"), send them to Cloudinary and use the resulting URLs.
  // Otherwise fall back to a plain `images` array/string in the body,
  // same as before (e.g. from the seed script or a JSON request).
  const uploadedImages = req.files?.length
    ? await uploadFilesToCloudinary(req.files)
    : images;

  const product = await Product.create({
    name,
    category,
    price,
    description,
    material,
    weight,
    rating,
    stock,
    isBestSeller,
    isNew,
    images: uploadedImages,
  });

  res.status(201).json({ success: true, data: product });
});

/**
 * @desc    Update an existing product
 * @route   PUT /api/products/:id
 * @access  Private (admin)
 */
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  const updatableFields = [
    "name",
    "category",
    "price",
    "description",
    "material",
    "weight",
    "rating",
    "stock",
    "isBestSeller",
    "isNew",
    "images",
  ];

  updatableFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      product[field] = req.body[field];
    }
  });

  // If new image files were uploaded, they replace the product's existing
  // images entirely (this is what "replacing the existing image" in the
  // admin dashboard means). A request with no files leaves images as-is,
  // unless the body explicitly sent a plain `images` field (handled above).
  if (req.files?.length) {
    product.images = await uploadFilesToCloudinary(req.files);
  }

  // If the name changed and no explicit slug was sent, let the
  // pre-validate hook regenerate the slug from the new name.
  if (req.body.name && !req.body.slug) {
    product.slug = undefined;
  }

  const updated = await product.save();

  res.status(200).json({ success: true, data: updated });
});

/**
 * @desc    Delete a product
 * @route   DELETE /api/products/:id
 * @access  Private (admin)
 */
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  await product.deleteOne();

  res.status(200).json({ success: true, data: { _id: req.params.id } });
});

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
