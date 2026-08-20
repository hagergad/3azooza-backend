/**
 * One-time migration: uploads the local product images that were seeded
 * with local paths (e.g. "/images/products/5.jfif", served from the
 * storefront frontend's public/images/products folder) to Cloudinary, and
 * updates each product's `images` array with the resulting URLs.
 *
 * Products that already have full http(s) URLs (e.g. previously migrated,
 * or added through the admin dashboard) are left untouched.
 *
 * Usage:
 *   node src/seed/migrateImagesToCloudinary.js --images-dir "/path/to/handmade-stor/public/images/products"
 *
 * Requires CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET
 * and MONGO_URI to already be set in .env.
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Product = require("../models/Product");
const { uploadBufferToCloudinary } = require("../utils/uploadToCloudinary");

function getArgValue(flag) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 ? process.argv[idx + 1] : undefined;
}

// Default: assumes the storefront frontend sits next to this backend repo,
// e.g. ../handmade-stor relative to this backend's parent folder. Override
// with --images-dir if your layout is different.
const imagesDir =
  getArgValue("--images-dir") ||
  path.join(__dirname, "../../../handmade-stor/public/images/products");

function isLocalImagePath(src) {
  return typeof src === "string" && src.startsWith("/images/");
}

async function run() {
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    console.error(
      "Missing Cloudinary credentials. Set CLOUDINARY_CLOUD_NAME, " +
        "CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in .env first."
    );
    process.exit(1);
  }

  if (!fs.existsSync(imagesDir)) {
    console.error(
      `Images folder not found: ${imagesDir}\n` +
        `Pass the correct path with --images-dir "/full/path/to/public/images/products"`
    );
    process.exit(1);
  }

  await connectDB();

  const products = await Product.find({});
  let migratedProducts = 0;
  let migratedImages = 0;
  let skippedMissingFiles = 0;

  for (const product of products) {
    if (!product.images || product.images.length === 0) continue;

    const needsMigration = product.images.some(isLocalImagePath);
    if (!needsMigration) continue;

    const newImages = [];
    for (const src of product.images) {
      if (!isLocalImagePath(src)) {
        newImages.push(src); // already a full URL — leave as-is
        continue;
      }

      const filename = path.basename(src);
      const filePath = path.join(imagesDir, filename);

      if (!fs.existsSync(filePath)) {
        console.warn(`  ! Missing file for "${product.name}": ${filePath} — kept old path.`);
        newImages.push(src);
        skippedMissingFiles++;
        continue;
      }

      const buffer = fs.readFileSync(filePath);
      const url = await uploadBufferToCloudinary(buffer);
      newImages.push(url);
      migratedImages++;
    }

    product.images = newImages;
    await product.save();
    migratedProducts++;
    console.log(`✓ ${product.name} (${newImages.length} image(s))`);
  }

  console.log(
    `\nDone. Migrated ${migratedImages} image(s) across ${migratedProducts} product(s).` +
      (skippedMissingFiles > 0
        ? ` ${skippedMissingFiles} file(s) were missing locally and left unchanged.`
        : "")
  );

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((error) => {
  console.error("Migration failed:", error);
  process.exit(1);
});