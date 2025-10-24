// ============================================================================
// CLOUDINARY SERVICE
// ============================================================================

import { v2 as cloudinary, UploadApiResponse } from "cloudinary";

export class CloudinaryService {
  constructor() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  }

  async uploadImage(
    fileBuffer: Buffer,
    folder: string = "driver-documents",
    publicId?: string
  ): Promise<UploadApiResponse> {
    return new Promise((resolve, reject) => {
      const uploadOptions = {
        folder,
        public_id: publicId,
        resource_type: "image" as const,
        transformation: [
          { width: 1000, height: 1000, crop: "limit" },
          { quality: "auto" },
          { fetch_format: "auto" },
        ],
      };

      cloudinary.uploader
        .upload_stream(uploadOptions, (error, result) => {
          if (error) {
            reject(error);
          } else if (result) {
            resolve(result);
          } else {
            reject(new Error("Upload failed - no result"));
          }
        })
        .end(fileBuffer);
    });
  }

  async deleteImage(publicId: string): Promise<any> {
    return new Promise((resolve, reject) => {
      cloudinary.uploader.destroy(publicId, (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      });
    });
  }

  extractPublicIdFromUrl(url: string): string | null {
    try {
      const urlParts = url.split("/");
      const fileNameWithExtension = urlParts[urlParts.length - 1];
      const publicIdWithExtension = fileNameWithExtension.split(".")[0];
      const folderIndex = urlParts.findIndex(
        (part) => part === "driver-documents"
      );

      if (folderIndex !== -1) {
        const publicId = urlParts.slice(folderIndex).join("/").split(".")[0];
        return publicId;
      }

      return null;
    } catch (error) {
      console.error("Error extracting public ID from URL:", error);
      return null;
    }
  }
}

export default CloudinaryService;
