"use server";

import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Album from "@/models/Album";
import Image from "@/models/Image";
import { auth } from "@/auth";
import { canAccessAlbum, canAccessImage } from "@/lib/permissions";
import { logger } from "@/lib/logger";
import { revalidatePath } from "next/cache";

/**
 * Create a new album.
 */
export async function createAlbum(name: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  const trimmedName = name.trim();
  if (!trimmedName) {
    return { success: false, error: "Album name cannot be empty" };
  }

  await connectToDatabase();

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    // Check duplicate
    const existing = await Album.findOne({ userId, name: { $regex: new RegExp(`^${trimmedName}$`, "i") } }).session(mSession);
    if (existing) {
      await mSession.abortTransaction();
      mSession.endSession();
      return { success: false, error: "An album with this name already exists" };
    }

    const newAlbum = new Album({
      userId,
      name: trimmedName,
      images: [],
    });

    await newAlbum.save({ session: mSession });

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Album created: ${trimmedName} for user: ${userId}`);
    revalidatePath("/dashboard/albums");
    return { success: true, album: JSON.parse(JSON.stringify(newAlbum)) };
  } catch (error) {
    logger.error("Failed to create album", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: "Failed to create album. Please try again." };
  }
}

/**
 * Rename an album.
 */
export async function renameAlbum(albumId: string, newName: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  const trimmedName = newName.trim();
  if (!trimmedName) {
    return { success: false, error: "Album name cannot be empty" };
  }

  await connectToDatabase();

  const hasAccess = await canAccessAlbum(userId, albumId);
  if (!hasAccess) {
    return { success: false, error: "Permission denied" };
  }

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    const existing = await Album.findOne({
      userId,
      name: { $regex: new RegExp(`^${trimmedName}$`, "i") },
      _id: { $ne: albumId },
    }).session(mSession);

    if (existing) {
      await mSession.abortTransaction();
      mSession.endSession();
      return { success: false, error: "An album with this name already exists" };
    }

    const album = await Album.findByIdAndUpdate(
      albumId,
      { name: trimmedName },
      { session: mSession, new: true }
    );

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Album renamed to ${trimmedName} (ID: ${albumId})`);
    revalidatePath("/dashboard/albums");
    return { success: true, album: JSON.parse(JSON.stringify(album)) };
  } catch (error) {
    logger.error("Failed to rename album", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: "Failed to rename album. Please try again." };
  }
}

/**
 * Delete an album.
 */
export async function deleteAlbum(albumId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  await connectToDatabase();

  const hasAccess = await canAccessAlbum(userId, albumId);
  if (!hasAccess) {
    return { success: false, error: "Permission denied" };
  }

  try {
    await Album.findByIdAndDelete(albumId);
    logger.info(`Album deleted (ID: ${albumId})`);
    revalidatePath("/dashboard/albums");
    return { success: true };
  } catch (error) {
    logger.error("Failed to delete album", error);
    return { success: false, error: "Failed to delete album. Please try again." };
  }
}

/**
 * Add images to an album.
 */
export async function addImagesToAlbum(albumId: string, imageIds: string[]) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  if (!imageIds.length) {
    return { success: false, error: "No images specified" };
  }

  await connectToDatabase();

  const hasAlbumAccess = await canAccessAlbum(userId, albumId);
  if (!hasAlbumAccess) {
    return { success: false, error: "Permission denied on album" };
  }

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    // Verify all images belong to the user
    for (const imageId of imageIds) {
      const hasImageAccess = await canAccessImage(userId, imageId);
      if (!hasImageAccess) {
        throw new Error(`Unauthorized access to image ID: ${imageId}`);
      }
    }

    const album = await Album.findById(albumId).session(mSession);
    if (!album) {
      throw new Error("Album not found");
    }

    // Add unique images
    const currentIds = album.images.map((id) => id.toString());
    const idsToAdd = imageIds.filter((id) => !currentIds.includes(id));

    if (idsToAdd.length > 0) {
      album.images.push(...idsToAdd.map((id) => new mongoose.Types.ObjectId(id)));
      
      // If cover image is not set, set the first added image as cover
      if (!album.coverImageId && album.images.length > 0) {
        album.coverImageId = album.images[0];
      }

      await album.save({ session: mSession });
    }

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Added ${idsToAdd.length} images to album ID: ${albumId}`);
    revalidatePath("/dashboard/albums");
    return { success: true, album: JSON.parse(JSON.stringify(album)) };
  } catch (error) {
    logger.error("Failed to add images to album", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: error instanceof Error ? error.message : "Failed to update album" };
  }
}

/**
 * Remove images from an album.
 */
export async function removeImagesFromAlbum(albumId: string, imageIds: string[]) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  if (!imageIds.length) {
    return { success: false, error: "No images specified" };
  }

  await connectToDatabase();

  const hasAlbumAccess = await canAccessAlbum(userId, albumId);
  if (!hasAlbumAccess) {
    return { success: false, error: "Permission denied" };
  }

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    const album = await Album.findById(albumId).session(mSession);
    if (!album) {
      throw new Error("Album not found");
    }

    const stringIds = imageIds.map(String);
    album.images = album.images.filter((imgId) => !stringIds.includes(imgId.toString()));

    // Reset cover image if deleted or now empty
    if (album.coverImageId && stringIds.includes(album.coverImageId.toString())) {
      album.coverImageId = album.images.length > 0 ? album.images[0] : null;
    }

    await album.save({ session: mSession });

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Removed ${imageIds.length} images from album ID: ${albumId}`);
    revalidatePath("/dashboard/albums");
    return { success: true, album: JSON.parse(JSON.stringify(album)) };
  } catch (error) {
    logger.error("Failed to remove images from album", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: "Failed to remove images from album" };
  }
}

/**
 * Update the cover image of an album.
 */
export async function setAlbumCover(albumId: string, imageId: string | null) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  await connectToDatabase();

  const hasAlbumAccess = await canAccessAlbum(userId, albumId);
  if (!hasAlbumAccess) {
    return { success: false, error: "Permission denied" };
  }

  if (imageId) {
    const hasImageAccess = await canAccessImage(userId, imageId);
    if (!hasImageAccess) {
      return { success: false, error: "Permission denied on image" };
    }
  }

  try {
    const album = await Album.findByIdAndUpdate(
      albumId,
      { coverImageId: imageId ? new mongoose.Types.ObjectId(imageId) : null },
      { new: true }
    );
    revalidatePath("/dashboard/albums");
    return { success: true, album: JSON.parse(JSON.stringify(album)) };
  } catch (error) {
    logger.error("Failed to set album cover", error);
    return { success: false, error: "Failed to set cover image" };
  }
}
