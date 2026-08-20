const multer = require("multer");

// Keep uploaded files in memory (as Buffers) instead of writing to disk —
// they're streamed straight to Cloudinary in the controller and never
// need to touch the filesystem.
const storage = multer.memoryStorage();

function imageFileFilter(req, file, cb) {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"), false);
  }
}

const upload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB per file
});

module.exports = upload;
