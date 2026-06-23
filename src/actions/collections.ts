"use server";

import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Collection from "@/models/Collection";
import Image from "@/models/Image";
import { auth } from "@/auth";
import { canAccessCollection } from "@/lib/permissions";
import { logger } from "@/lib/logger";
import { revalidatePath } from "next/cache";

/**
 * Create a new collection.
 */
export async function createCollection(name: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  const trimmedName = name.trim();
  if (!trimmedName) {
    return { success: false, error: "Collection name cannot be empty" };
  }

  await connectToDatabase();

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    // Check duplicate
    const existing = await Collection.findOne({ userId, name: { $regex: new RegExp(`^${trimmedName}$`, "i") } }).session(mSession);
    if (existing) {
      await mSession.abortTransaction();
      mSession.endSession();
      return { success: false, error: "A collection with this name already exists" };
    }

    const newCollection = new Collection({
      userId,
      name: trimmedName,
    });

    await newCollection.save({ session: mSession });

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Collection created: ${trimmedName} for user: ${userId}`);
    revalidatePath("/dashboard/collections");
    return { success: true, collection: JSON.parse(JSON.stringify(newCollection)) };
  } catch (error) {
    logger.error("Failed to create collection", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: "Failed to create collection. Please try again." };
  }
}

/**
 * Rename an existing collection.
 */
export async function renameCollection(collectionId: string, newName: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  const trimmedName = newName.trim();
  if (!trimmedName) {
    return { success: false, error: "Collection name cannot be empty" };
  }

  await connectToDatabase();

  const hasAccess = await canAccessCollection(userId, collectionId);
  if (!hasAccess) {
    return { success: false, error: "Permission denied" };
  }

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    // Check duplicate (excluding self)
    const existing = await Collection.findOne({
      userId,
      name: { $regex: new RegExp(`^${trimmedName}$`, "i") },
      _id: { $ne: collectionId },
    }).session(mSession);

    if (existing) {
      await mSession.abortTransaction();
      mSession.endSession();
      return { success: false, error: "A collection with this name already exists" };
    }

    const collection = await Collection.findByIdAndUpdate(
      collectionId,
      { name: trimmedName },
      { session: mSession, new: true }
    );

    // UpdatesearchText for all images in this collection
    const images = await Image.find({ userId, collectionId }).session(mSession);
    for (const image of images) {
      const cleanTags = image.tags.join(" ");
      const nameParts = image.fileName.split(".");
      const nameWithoutExt = nameParts.slice(0, -1).join(".");
      image.searchText = `${nameWithoutExt} ${cleanTags} ${trimmedName}`.toLowerCase().trim();
      await image.save({ session: mSession });
    }

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Collection renamed to ${trimmedName} (ID: ${collectionId})`);
    revalidatePath("/dashboard/collections");
    revalidatePath("/dashboard/images");
    return { success: true, collection: JSON.parse(JSON.stringify(collection)) };
  } catch (error) {
    logger.error("Failed to rename collection", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: "Failed to rename collection. Please try again." };
  }
}

/**
 * Delete a collection.
 * The images in this collection are NOT deleted, their collectionId is set to null.
 */
export async function deleteCollection(collectionId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  await connectToDatabase();

  const hasAccess = await canAccessCollection(userId, collectionId);
  if (!hasAccess) {
    return { success: false, error: "Permission denied" };
  }

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    // Delete the collection
    await Collection.findByIdAndDelete(collectionId, { session: mSession });

    // Update images in this collection to null collectionId
    const images = await Image.find({ userId, collectionId }).session(mSession);
    for (const image of images) {
      image.collectionId = null;
      // Recompile search text without collection name
      const cleanTags = image.tags.join(" ");
      const nameParts = image.fileName.split(".");
      const nameWithoutExt = nameParts.slice(0, -1).join(".");
      image.searchText = `${nameWithoutExt} ${cleanTags}`.toLowerCase().trim();
      await image.save({ session: mSession });
    }

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Collection deleted (ID: ${collectionId})`);
    revalidatePath("/dashboard/collections");
    revalidatePath("/dashboard/images");
    return { success: true };
  } catch (error) {
    logger.error("Failed to delete collection", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: "Failed to delete collection. Please try again." };
  }
}
