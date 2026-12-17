import { v2 as cloudinary } from "cloudinary";
import "dotenv/config";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

// Upload an in-memory image buffer (from multer) and return its URL + public id.
export function uploadLogo(buffer) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: "namibia-job-hub/logos",
          resource_type: "image",
          transformation: [{ width: 400, height: 400, crop: "limit" }, { quality: "auto", fetch_format: "auto" }],
        },
        (err, result) => (err ? reject(err) : resolve({ url: result.secure_url, publicId: result.public_id }))
      )
      .end(buffer);
  });
}

export const deleteLogo = (publicId) =>
  publicId ? cloudinary.uploader.destroy(publicId).catch(() => {}) : Promise.resolve();
