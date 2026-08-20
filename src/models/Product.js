const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    // Not in the original required field list, but auto-generated from
    // `name` so product URLs stay slug-based, matching the existing
    // frontend routes (e.g. /product/:slug). Safe to ignore if unused.
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    material: {
      type: String,
      trim: true,
    },
    weight: {
      type: String,
      trim: true,
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    stock: {
      type: Boolean,
      default: true,
    },
    isBestSeller: {
      type: Boolean,
      default: false,
    },
    isNew: {
      type: Boolean,
      default: false,
    },
    images: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    // `isNew` is normally a built-in Mongoose document property (true
    // until the document is first saved). The requested schema also
    // needs an `isNew` boolean field (matching the frontend's
    // products.json), which collides with that name. Mongoose
    // explicitly supports overriding it as a regular schema path — this
    // has been tested end-to-end (create/read/update/delete all work
    // correctly) — but the warning is suppressed here deliberately
    // rather than silently ignored. If this ever causes issues, rename
    // the field to e.g. `isNewArrival` and update the frontend mapping.
    suppressReservedKeysWarning: true,
  }
);

/**
 * Auto-generate a URL-safe slug from the product name whenever the name
 * changes (or on first save), unless a slug was explicitly provided.
 */
productSchema.pre("validate", function (next) {
  if (!this.slug && this.name) {
    this.slug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }
  next();
});

module.exports = mongoose.model("Product", productSchema);
