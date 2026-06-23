import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Image from "@/models/Image";
import User from "@/models/User";
import Album from "@/models/Album";
import Collection from "@/models/Collection";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    // Optional basic token protection
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Find all images soft-deleted more than 30 days ago
    const expiredImages = await Image.find({
      isDeleted: true,
      deletedAt: { $lte: thirtyDaysAgo },
    });

    if (expiredImages.length === 0) {
      return NextResponse.json({ success: true, message: "No expired images to clean up" });
    }

    logger.info(`Starting daily cleanup job for ${expiredImages.length} expired images`);

    let purgedCount = 0;
    const userUpdates: Record<string, { size: number; count: number }> = {};

    for (const image of expiredImages) {
      const userIdStr = image.userId.toString();
      
      const mSession = await mongoose.startSession();
      try {
        mSession.startTransaction();

        // 1. Delete from Cloudinary
        try {
          await deleteCloudinaryAsset(image.publicId);
        } catch (cErr) {
          logger.error(`Cloudinary purge failed during cron for: ${image.publicId}. Proceeding with DB purge.`, cErr);
        }

        // 2. Remove from Albums and covers
        await Album.updateMany(
          { userId: image.userId, images: image._id },
          { $pull: { images: image._id } }
        ).session(mSession);
        
        await Album.updateMany({ userId: image.userId, coverImageId: image._id }, { coverImageId: null }).session(mSession);
        await Collection.updateMany({ userId: image.userId, coverImageId: image._id }, { coverImageId: null }).session(mSession);

        // 3. Delete DB record
        await Image.findByIdAndDelete(image._id).session(mSession);

        // Track user storage adjustments
        if (!userUpdates[userIdStr]) {
          userUpdates[userIdStr] = { size: 0, count: 0 };
        }
        userUpdates[userIdStr].size += image.fileSize;
        userUpdates[userIdStr].count += 1;

        await mSession.commitTransaction();
        purgedCount++;
      } catch (txErr) {
        logger.error(`Failed to purge expired image ID: ${image._id}`, txErr);
        await mSession.abortTransaction();
      } finally {
        mSession.endSession();
      }
    }

    // Apply storage updates to user models
    for (const [userId, stats] of Object.entries(userUpdates)) {
      try {
        await User.findByIdAndUpdate(userId, {
          $inc: {
            storageUsed: -stats.size,
            imageCount: -stats.count,
          },
        });
        logger.info(`Reclaimed ${stats.size} bytes and ${stats.count} images for user: ${userId}`);
      } catch (userErr) {
        logger.error(`Failed to update user quota post-cleanup for userId: ${userId}`, userErr);
      }
    }

    logger.info(`Cleanup cron finished. Purged ${purgedCount} of ${expiredImages.length} images.`);

    return NextResponse.json({
      success: true,
      message: `Successfully cleaned up ${purgedCount} expired images`,
    });
  } catch (error) {
    logger.error("Failed to run cleanup cron", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
