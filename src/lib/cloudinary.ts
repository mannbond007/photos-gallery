import { v2 as cloudinary } from "cloudinary";
import { env } from "./env";

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

export default cloudinary;

export interface SignedUrlOptions {
  width?: number;
  height?: number;
  crop?: string;
  quality?: string | number;
  fetchFormat?: string;
}

/**
 * Generates a signed, optimized, private Cloudinary image URL.
 */
export function getSignedImageUrl(publicId: string, version?: string, options?: SignedUrlOptions) {
  const transformOpts: Record<string, unknown> = {
    type: "authenticated",
    sign_url: true,
    secure: true,
    fetch_format: options?.fetchFormat || "auto",
    quality: options?.quality || "auto",
  };

  if (version) {
    transformOpts.version = version;
  }

  if (options?.width) {
    transformOpts.width = options.width;
  }
  if (options?.height) {
    transformOpts.height = options.height;
  }
  if (options?.crop) {
    transformOpts.crop = options.crop;
  }

  return cloudinary.url(publicId, transformOpts);
}

/**
 * Generates a signed url that forces a file download (as an attachment).
 */
export function getSignedDownloadUrl(publicId: string, version?: string) {
  return cloudinary.url(publicId, {
    type: "authenticated",
    sign_url: true,
    secure: true,
    version,
    flags: "attachment",
  });
}

/**
 * Generates a signature for client-side signed uploads.
 */
export function generateUploadSignature(params: Record<string, unknown>) {
  const apiSecret = env.CLOUDINARY_API_SECRET;
  if (!apiSecret) {
    throw new Error("CLOUDINARY_API_SECRET is missing");
  }
  return cloudinary.utils.api_sign_request(params, apiSecret);
}

/**
 * Deletes an asset from Cloudinary using its public ID.
 */
export async function deleteCloudinaryAsset(publicId: string) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.destroy(
      publicId,
      { type: "authenticated", invalidate: true },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    );
  });
}
