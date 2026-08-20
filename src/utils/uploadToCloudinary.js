const streamifier = require("streamifier");
const cloudinary = require("../config/cloudinary");

/**
 * Uploads a single in-memory file buffer (from multer) to Cloudinary and
 * resolves with its secure URL. Used so the admin dashboard never has to
 * talk to Cloudinary directly — it just sends the file to our API.
 */
function uploadBufferToCloudinary(buffer, folder = "3azoza/products") {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
}

/**
 * Uploads every file in a multer `req.files` array and returns the list
 * of resulting secure URLs, in the same order.
 */
async function uploadFilesToCloudinary(files = []) {
  return Promise.all(files.map((file) => uploadBufferToCloudinary(file.buffer)));
}

module.exports = { uploadBufferToCloudinary, uploadFilesToCloudinary };
