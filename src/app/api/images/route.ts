import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Image from "@/models/Image";
import User from "@/models/User";
import Collection from "@/models/Collection";
import { getSignedImageUrl } from "@/lib/cloudinary";
import { logger } from "@/lib/logger";

/**
 * GET: Fetch images with search, filter, and pagination.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const { searchParams } = new URL(req.url);

    // Filters
    const isDeleted = searchParams.get("isDeleted") === "true";
    const isFavorite = searchParams.get("isFavorite") === "true";
    const collectionId = searchParams.get("collectionId");
    const searchQuery = searchParams.get("q") || "";

    // Pagination
    const limit = Math.min(parseInt(searchParams.get("limit") || "30"), 100);
    const cursor = searchParams.get("cursor"); // Uses createdAt timestamp as cursor for stable pagination

    await connectToDatabase();

    // Build DB query
    const query: Record<string, unknown> = {
      userId: new mongoose.Types.ObjectId(userId),
      isDeleted,
    };

    if (isFavorite) {
      query.isFavorite = true;
    }

    if (collectionId) {
      if (collectionId === "null") {
        query.collectionId = null;
      } else {
        query.collectionId = new mongoose.Types.ObjectId(collectionId);
      }
    }

    // Full text search or regex search fallback
    if (searchQuery) {
      query.$text = { $search: searchQuery };
    }

    // Cursor pagination logic (using createdAt for page boundary)
    if (cursor) {
      query.createdAt = { $lt: new Date(cursor) };
    }

    // Execute query with sorting and limit
    // We sort by newest first (createdAt: -1)
    const images = await Image.find(query)
      .sort({ createdAt: -1 })
      .limit(limit + 1) // Fetch limit + 1 to check if there is a next page
      .lean();

    const hasMore = images.length > limit;
    const paginatedImages = hasMore ? images.slice(0, limit) : images;
    const nextCursor = hasMore ? paginatedImages[paginatedImages.length - 1].createdAt.toISOString() : null;

    // Dynamically sign each image URL for secure display in the frontend
    const signedImages = paginatedImages.map((img) => {
      const displayUrl = getSignedImageUrl(img.publicId, img.version);
      const thumbnailUrl = getSignedImageUrl(img.publicId, img.version, {
        width: 400,
        height: 400,
        crop: "fill",
      });
      return {
        ...img,
        id: img._id.toString(),
        imageUrl: displayUrl,
        thumbnailUrl: thumbnailUrl,
      };
    });

    return NextResponse.json({
      images: signedImages,
      nextCursor,
      hasMore,
    });
  } catch (error) {
    logger.error("Failed to query images", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

/**
 * POST: Record newly uploaded image metadata and increment user storage consumption.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const body = await req.json();

    const {
      publicId,
      version,
      fileName,
      fileSize,
      width,
      height,
      tags = [],
      collectionId = null,
    } = body;

    if (!publicId || !version || !fileName || !fileSize || !width || !height) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    await connectToDatabase();

    const mSession = await mongoose.startSession();
    try {
      mSession.startTransaction();

      // 1. Verify user limits
      const user = await User.findById(userId).session(mSession);
      if (!user) {
        throw new Error("User not found");
      }

      if (user.storageUsed + fileSize > user.storageLimit) {
        await mSession.abortTransaction();
        mSession.endSession();
        return NextResponse.json({ error: "Storage limit reached" }, { status: 400 });
      }

      // 2. Fetch tiny blurred placeholder image from Cloudinary to create a base64 blurDataUrl
      let blurDataUrl = "";
      try {
        const blurUrl = getSignedImageUrl(publicId, version, { width: 10, quality: 20 });
        const response = await fetch(blurUrl);
        if (response.ok) {
          const arrayBuffer = await response.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          blurDataUrl = `data:image/jpeg;base64,${buffer.toString("base64")}`;
        }
      } catch (err) {
        logger.error("Could not compile blurDataUrl placeholder", err);
      }

      // 3. Compile Search Text
      let collectionName = "";
      if (collectionId) {
        const col = await Collection.findById(collectionId).session(mSession);
        if (col) {
          collectionName = col.name;
        }
      }

      const nameParts = fileName.split(".");
      const nameWithoutExt = nameParts.slice(0, -1).join(".");
      const cleanTags = tags.join(" ");
      const searchText = `${nameWithoutExt} ${cleanTags} ${collectionName}`.toLowerCase().trim();

      // 4. Create image document
      const newImage = new Image({
        userId,
        collectionId: collectionId ? new mongoose.Types.ObjectId(collectionId) : null,
        publicId,
        version,
        resourceType: "image",
        fileName,
        fileSize,
        width,
        height,
        tags,
        blurDataUrl,
        isDeleted: false,
        isFavorite: false,
        searchText,
      });

      await newImage.save({ session: mSession });

      // 5. Update user counts
      user.storageUsed += fileSize;
      user.imageCount += 1;
      await user.save({ session: mSession });

      await mSession.commitTransaction();
      mSession.endSession();

      logger.info(`Image metadata saved successfully: ${fileName} (${fileSize} bytes)`);

      const signedUrl = getSignedImageUrl(newImage.publicId, newImage.version);
      const thumbnailUrl = getSignedImageUrl(newImage.publicId, newImage.version, {
        width: 400,
        height: 400,
        crop: "fill",
      });

      return NextResponse.json({
        success: true,
        image: {
          ...newImage.toObject(),
          id: newImage._id.toString(),
          imageUrl: signedUrl,
          thumbnailUrl,
        },
      });
    } catch (txError) {
      logger.error("Failed to commit image registration transaction", txError);
      await mSession.abortTransaction();
      mSession.endSession();
      throw txError;
    }
  } catch (error) {
    logger.error("Failed to process image registration request", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
