import mongoose from "mongoose";
import Image from "@/models/Image";
import Collection from "@/models/Collection";
import Album from "@/models/Album";
import { logger } from "./logger";

/**
 * Validates if the authenticated userId has permission to access the image.
 */
export async function canAccessImage(userId: string, imageId: string | mongoose.Types.ObjectId): Promise<boolean> {
  try {
    const image = await Image.findById(imageId).lean();
    if (!image) return false;
    return image.userId.toString() === userId;
  } catch (error) {
    logger.error(`Permission check failed: canAccessImage`, error, { userId, imageId });
    return false;
  }
}

/**
 * Validates if the authenticated userId has permission to access the collection.
 */
export async function canAccessCollection(userId: string, collectionId: string | mongoose.Types.ObjectId): Promise<boolean> {
  try {
    const collection = await Collection.findById(collectionId).lean();
    if (!collection) return false;
    return collection.userId.toString() === userId;
  } catch (error) {
    logger.error(`Permission check failed: canAccessCollection`, error, { userId, collectionId });
    return false;
  }
}

/**
 * Validates if the authenticated userId has permission to access the album.
 */
export async function canAccessAlbum(userId: string, albumId: string | mongoose.Types.ObjectId): Promise<boolean> {
  try {
    const album = await Album.findById(albumId).lean();
    if (!album) return false;
    return album.userId.toString() === userId;
  } catch (error) {
    logger.error(`Permission check failed: canAccessAlbum`, error, { userId, albumId });
    return false;
  }
}

/**
 * Validates if the authenticated userId has permission to delete the image.
 */
export async function canDeleteImage(userId: string, imageId: string | mongoose.Types.ObjectId): Promise<boolean> {
  // For our core system, deletion permission is identical to access permission (ownership)
  return canAccessImage(userId, imageId);
}
