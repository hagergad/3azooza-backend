/**
 * Imports the existing frontend `products.json` into MongoDB.
 *
 * Usage:
 *   npm run seed           -> inserts products (skips if the collection
 *                              already has documents, unless --force is passed)
 *   npm run seed:destroy   -> deletes ALL products in the collection
 *
 * Flags:
 *   --force    re-seed even if products already exist (wipes first)
 *   --destroy  delete all products and exit (same as npm run seed:destroy)
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Product = require("../models/Product");

const rawData = JSON.parse(
  fs.readFileSync(path.join(__dirname, "data", "products.json"), "utf-8")
);

/**
 * Maps a frontend product object to the backend Product schema shape.
 * Fields not present in the schema (id, colors, reviews, isFeatured)
 * are intentionally dropped — see src/models/Product.js for the schema.
 */
function mapProduct(p) {
  return {
    name: p.name,
    slug: p.slug, // reused as-is so it keeps matching existing frontend routes
    category: p.category,
    price: p.price,
    description: p.description,
    material: p.material,
    weight: p.weight,
    rating: p.rating,
    stock: p.stock,
    isBestSeller: p.isBestSeller,
    isNew: p.isNew,
    // NOTE: these are still the frontend's local paths (e.g. "/images/products/5.jfif").
    // They'll need to become full URLs once Cloudinary (or another host) is wired up.
    images: p.images || [],
  };
}

async function run() {
  await connectDB();

  const destroyOnly = process.argv.includes("--destroy");
  const force = process.argv.includes("--force");

  if (destroyOnly) {
    const { deletedCount } = await Product.deleteMany({});
    console.log(`Deleted ${deletedCount} product(s).`);
    await mongoose.disconnect();
    process.exit(0);
  }

  const existingCount = await Product.countDocuments();
  if (existingCount > 0 && !force) {
    console.log(
      `Products collection already has ${existingCount} document(s). ` +
        `Run "npm run seed -- --force" to wipe and re-seed, or "npm run seed:destroy" to clear it.`
    );
    await mongoose.disconnect();
    process.exit(0);
  }

  if (existingCount > 0 && force) {
    await Product.deleteMany({});
    console.log("Existing products cleared (--force).");
  }

  const mapped = rawData.map(mapProduct);
  const inserted = await Product.insertMany(mapped);
  console.log(`Seeded ${inserted.length} products into the "3azoza" database.`);

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
