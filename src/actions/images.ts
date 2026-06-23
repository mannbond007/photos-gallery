"use server";

import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Image from "@/models/Image";
import User from "@/models/User";
import Album from "@/models/Album";
import Collection from "@/models/Collection";
import { auth } from "@/auth";
import { canAccessImage, canDeleteImage, canAccessCollection } from "@/lib/permissions";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { logger } from "@/lib/logger";
import { revalidatePath } from "next/cache";

/**
 * Toggle favorite status of an image.
 */
export async function toggleFavorite(imageId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  await connectToDatabase();

  const hasAccess = await canAccessImage(userId, imageId);
  if (!hasAccess) {
    return { success: false, error: "Permission denied" };
  }

  try {
    const image = await Image.findById(imageId);
    if (!image) return { success: false, error: "Image not found" };

    image.isFavorite = !image.isFavorite;
    await image.save();

    logger.info(`Toggled favorite for image ${imageId}: ${image.isFavorite}`);
    revalidatePath("/dashboard/images");
    revalidatePath("/dashboard/favorites");
    return { success: true, isFavorite: image.isFavorite };
  } catch (error) {
    logger.error("Failed to toggle favorite", error);
    return { success: false, error: "Failed to update image" };
  }
}

/**
 * Soft delete an image (Move to Trash).
 */
export async function moveToTrash(imageId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  await connectToDatabase();

  const hasAccess = await canAccessImage(userId, imageId);
  if (!hasAccess) {
    return { success: false, error: "Permission denied" };
  }

  try {
    const image = await Image.findByIdAndUpdate(
      imageId,
      { isDeleted: true, deletedAt: new Date() },
      { new: true }
    );
    logger.info(`Image moved to trash: ${imageId}`);
    revalidatePath("/dashboard/images");
    revalidatePath("/dashboard/trash");
    return { success: true, image: JSON.parse(JSON.stringify(image)) };
  } catch (error) {
    logger.error("Failed to move image to trash", error);
    return { success: false, error: "Failed to move image to trash" };
  }
}

/**
 * Bulk soft delete images.
 */
export async function bulkMoveToTrash(imageIds: string[]) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  if (!imageIds.length) {
    return { success: false, error: "No images selected" };
  }

  await connectToDatabase();

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    for (const imageId of imageIds) {
      const hasAccess = await canAccessImage(userId, imageId);
      if (!hasAccess) {
        throw new Error("Permission denied on one of the images");
      }
      await Image.findByIdAndUpdate(
        imageId,
        { isDeleted: true, deletedAt: new Date() },
        { session: mSession }
      );
    }

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Bulk moved ${imageIds.length} images to trash`);
    revalidatePath("/dashboard/images");
    revalidatePath("/dashboard/trash");
    return { success: true };
  } catch (error) {
    logger.error("Bulk trash operation failed", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: error instanceof Error ? error.message : "Failed to execute bulk operation" };
  }
}

/**
 * Restore an image from Trash.
 */
export async function restoreFromTrash(imageId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  await connectToDatabase();

  const hasAccess = await canAccessImage(userId, imageId);
  if (!hasAccess) {
    return { success: false, error: "Permission denied" };
  }

  try {
    const image = await Image.findByIdAndUpdate(
      imageId,
      { isDeleted: false, deletedAt: null },
      { new: true }
    );
    logger.info(`Image restored from trash: ${imageId}`);
    revalidatePath("/dashboard/images");
    revalidatePath("/dashboard/trash");
    return { success: true, image: JSON.parse(JSON.stringify(image)) };
  } catch (error) {
    logger.error("Failed to restore image from trash", error);
    return { success: false, error: "Failed to restore image" };
  }
}

/**
 * Bulk restore images from Trash.
 */
export async function bulkRestoreFromTrash(imageIds: string[]) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  if (!imageIds.length) {
    return { success: false, error: "No images selected" };
  }

  await connectToDatabase();

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    for (const imageId of imageIds) {
      const hasAccess = await canAccessImage(userId, imageId);
      if (!hasAccess) {
        throw new Error("Permission denied on one of the images");
      }
      await Image.findByIdAndUpdate(
        imageId,
        { isDeleted: false, deletedAt: null },
        { session: mSession }
      );
    }

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Bulk restored ${imageIds.length} images from trash`);
    revalidatePath("/dashboard/images");
    revalidatePath("/dashboard/trash");
    return { success: true };
  } catch (error) {
    logger.error("Bulk restore failed", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: error instanceof Error ? error.message : "Failed to execute bulk restore" };
  }
}

/**
 * Permanently delete an image (Removes from DB, Cloudinary, updates user storage).
 */
export async function deletePermanently(imageId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  await connectToDatabase();

  const hasAccess = await canDeleteImage(userId, imageId);
  if (!hasAccess) {
    return { success: false, error: "Permission denied" };
  }

  const image = await Image.findById(imageId);
  if (!image) {
    return { success: false, error: "Image not found" };
  }

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    // 1. Remove from Cloudinary (out of transactional session, but handled in rollback)
    try {
      await deleteCloudinaryAsset(image.publicId);
    } catch (cErr) {
      logger.error(`Cloudinary deletion failed for publicId: ${image.publicId}. Proceeding with DB cleanup.`, cErr);
    }

    // 2. Remove from any albums containing this image
    await Album.updateMany(
      { userId, images: imageId },
      { $pull: { images: imageId } }
    ).session(mSession);

    // 3. Reset album cover if this image was the cover
    await Album.updateMany(
      { userId, coverImageId: imageId },
      { coverImageId: null }
    ).session(mSession);

    // 4. Reset collection cover if this image was the cover
    await Collection.updateMany(
      { userId, coverImageId: imageId },
      { coverImageId: null }
    ).session(mSession);

    // 5. Delete the Image record
    await Image.findByIdAndDelete(imageId).session(mSession);

    // 6. Update user storage quotas
    const user = await User.findById(userId).session(mSession);
    if (user) {
      user.storageUsed = Math.max(0, user.storageUsed - image.fileSize);
      user.imageCount = Math.max(0, user.imageCount - 1);
      await user.save({ session: mSession });
    }

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Permanently deleted image ID: ${imageId}`);
    revalidatePath("/dashboard/images");
    revalidatePath("/dashboard/trash");
    return { success: true };
  } catch (error) {
    logger.error("Permanent deletion failed", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: "Failed to delete image permanently" };
  }
}

/**
 * Bulk permanently delete images.
 */
export async function bulkDeletePermanently(imageIds: string[]) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  if (!imageIds.length) {
    return { success: false, error: "No images selected" };
  }

  await connectToDatabase();

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    let totalSizeReclaimed = 0;
    let totalCountRemoved = 0;

    for (const imageId of imageIds) {
      const hasAccess = await canDeleteImage(userId, imageId);
      if (!hasAccess) {
        throw new Error("Permission denied on one of the images");
      }

      const image = await Image.findById(imageId).session(mSession);
      if (!image) continue;

      // 1. Cloudinary delete
      try {
        await deleteCloudinaryAsset(image.publicId);
      } catch (cErr) {
        logger.error(`Cloudinary deletion failed for bulk item: ${image.publicId}`, cErr);
      }

      // 2. Remove from album lists
      await Album.updateMany(
        { userId, images: imageId },
        { $pull: { images: imageId } }
      ).session(mSession);

      // 3. Reset album/collection covers
      await Album.updateMany({ userId, coverImageId: imageId }, { coverImageId: null }).session(mSession);
      await Collection.updateMany({ userId, coverImageId: imageId }, { coverImageId: null }).session(mSession);

      // 4. Delete the Image
      await Image.findByIdAndDelete(imageId).session(mSession);

      totalSizeReclaimed += image.fileSize;
      totalCountRemoved += 1;
    }

    // 5. Update user storage once at the end
    const user = await User.findById(userId).session(mSession);
    if (user) {
      user.storageUsed = Math.max(0, user.storageUsed - totalSizeReclaimed);
      user.imageCount = Math.max(0, user.imageCount - totalCountRemoved);
      await user.save({ session: mSession });
    }

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Bulk permanently deleted ${totalCountRemoved} images`);
    revalidatePath("/dashboard/images");
    revalidatePath("/dashboard/trash");
    return { success: true };
  } catch (error) {
    logger.error("Bulk permanent deletion failed", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: error instanceof Error ? error.message : "Failed to execute bulk deletion" };
  }
}

/**
 * Move an image to a collection (or remove it by passing collectionId = null).
 */
export async function moveImageToCollection(imageId: string, collectionId: string | null) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  await connectToDatabase();

  const hasImageAccess = await canAccessImage(userId, imageId);
  if (!hasImageAccess) {
    return { success: false, error: "Permission denied on image" };
  }

  let collectionName = "";
  if (collectionId) {
    const hasCollectionAccess = await canAccessCollection(userId, collectionId);
    if (!hasCollectionAccess) {
      return { success: false, error: "Permission denied on collection" };
    }
    const collection = await Collection.findById(collectionId);
    if (collection) {
      collectionName = collection.name;
    }
  }

  try {
    const image = await Image.findById(imageId);
    if (!image) return { success: false, error: "Image not found" };

    image.collectionId = collectionId ? new mongoose.Types.ObjectId(collectionId) : null;

    // Update searchText compilation
    const cleanTags = image.tags.join(" ");
    const nameParts = image.fileName.split(".");
    const nameWithoutExt = nameParts.slice(0, -1).join(".");
    image.searchText = `${nameWithoutExt} ${cleanTags} ${collectionName}`.toLowerCase().trim();

    await image.save();
    logger.info(`Moved image ${imageId} to collection ${collectionId || "root"}`);
    revalidatePath("/dashboard/images");
    return { success: true, image: JSON.parse(JSON.stringify(image)) };
  } catch (error) {
    logger.error("Failed to move image to collection", error);
    return { success: false, error: "Failed to move image" };
  }
}

/**
 * Increment the download count analytics of an image.
 */
export async function incrementDownloads(imageId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  await connectToDatabase();

  // Validate ownership
  const hasAccess = await canAccessImage(userId, imageId);
  if (!hasAccess) return { success: false, error: "Unauthorized" };

  try {
    await Image.findByIdAndUpdate(imageId, { $inc: { downloads: 1 } });
    return { success: true };
  } catch (error) {
    logger.error("Failed to increment downloads", error);
    return { success: false };
  }
}
