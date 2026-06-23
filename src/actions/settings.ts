"use server";

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import UserSettings from "@/models/UserSettings";
import Image from "@/models/Image";
import Collection from "@/models/Collection";
import Album from "@/models/Album";
import { auth } from "@/auth";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { logger } from "@/lib/logger";
import { revalidatePath } from "next/cache";

/**
 * Update user profile details (Name & Avatar).
 */
export async function updateProfile(name: string, avatarUrl?: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  const trimmedName = name.trim();
  if (!trimmedName) {
    return { success: false, error: "Name cannot be empty" };
  }

  await connectToDatabase();

  try {
    const updateData: Record<string, string> = { name: trimmedName };
    if (avatarUrl !== undefined) {
      updateData.avatar = avatarUrl;
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true });
    if (!updatedUser) {
      return { success: false, error: "User not found" };
    }

    logger.info(`Profile updated for user ID: ${userId}`);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/settings");
    return {
      success: true,
      user: {
        name: updatedUser.name,
        avatar: updatedUser.avatar,
      },
    };
  } catch (error) {
    logger.error("Failed to update profile", error);
    return { success: false, error: "Failed to update profile" };
  }
}

/**
 * Update user sorting/view preferences.
 */
export async function updateGalleryPreferences(view: string, sort: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  await connectToDatabase();

  try {
    const updatedSettings = await UserSettings.findOneAndUpdate(
      { userId },
      { galleryView: view, defaultSort: sort },
      { new: true, upsert: true }
    );

    logger.info(`Gallery preferences updated for user ID: ${userId}`);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/images");
    return {
      success: true,
      settings: {
        galleryView: updatedSettings.galleryView,
        defaultSort: updatedSettings.defaultSort,
      },
    };
  } catch (error) {
    logger.error("Failed to update preferences", error);
    return { success: false, error: "Failed to save preferences" };
  }
}

/**
 * Change account password securely.
 */
export async function changePassword(currentPass: string, newPass: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  if (newPass.length < 6) {
    return { success: false, error: "New password must be at least 6 characters" };
  }

  await connectToDatabase();

  try {
    const user = await User.findById(userId);
    if (!user || !user.password) {
      return { success: false, error: "User or password record not found" };
    }

    const passwordsMatch = await bcrypt.compare(currentPass, user.password);
    if (!passwordsMatch) {
      return { success: false, error: "Current password is incorrect" };
    }

    const hashedNewPassword = await bcrypt.hash(newPass, 10);
    user.password = hashedNewPassword;
    await user.save();

    logger.info(`Password successfully changed for user ID: ${userId}`);
    return { success: true, message: "Password updated successfully" };
  } catch (error) {
    logger.error("Failed to change password", error);
    return { success: false, error: "Failed to change password" };
  }
}

/**
 * Delete User Account permanently, including all Mongoose entries and Cloudinary assets.
 */
export async function deleteAccount() {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Unauthorized" };
  }

  const userId = session.user.id;
  await connectToDatabase();

  const mSession = await mongoose.startSession();
  try {
    mSession.startTransaction();

    // 1. Fetch all user images to purge from Cloudinary
    const images = await Image.find({ userId }).session(mSession);
    for (const img of images) {
      try {
        await deleteCloudinaryAsset(img.publicId);
      } catch (cErr) {
        logger.error(`Cloudinary cleanup failed during account deletion for ID: ${img.publicId}`, cErr);
      }
    }

    // 2. Clear Database models
    await Album.deleteMany({ userId }).session(mSession);
    await Collection.deleteMany({ userId }).session(mSession);
    await Image.deleteMany({ userId }).session(mSession);
    await UserSettings.deleteMany({ userId }).session(mSession);
    await User.findByIdAndDelete(userId).session(mSession);

    await mSession.commitTransaction();
    mSession.endSession();
    logger.info(`Account deleted permanently: ${userId}`);
    return { success: true };
  } catch (error) {
    logger.error("Account deletion transaction failed", error);
    await mSession.abortTransaction();
    mSession.endSession();
    return { success: false, error: "Failed to delete account. Please contact support." };
  }
}
