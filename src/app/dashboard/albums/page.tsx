import React from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Album from "@/models/Album";
import ImageModel from "@/models/Image";
import { getSignedImageUrl } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

export default async function AlbumsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  await connectToDatabase();

  const dbAlbums = await Album.find({ userId }).sort({ name: 1 }).lean();

  const albums = await Promise.all(
    dbAlbums.map(async (alb) => {
      // Fetch details of images inside this album that are NOT deleted
      const albumImages = await ImageModel.find({
        _id: { $in: alb.images },
        userId,
        isDeleted: false,
      }).lean();

      let coverUrl = "";
      if (alb.coverImageId) {
        const coverImg = await ImageModel.findById(alb.coverImageId).lean();
        if (coverImg) {
          coverUrl = getSignedImageUrl(coverImg.publicId, coverImg.version, {
            width: 300,
            height: 300,
            crop: "fill",
          });
        }
      } else if (albumImages.length > 0) {
        // Fallback: use first image in album as cover
        coverUrl = getSignedImageUrl(albumImages[0].publicId, albumImages[0].version, {
          width: 300,
          height: 300,
          crop: "fill",
        });
      }

      // Convert images to client payload format
      const formattedImages = albumImages.map((img) => ({
        id: img._id.toString(),
        _id: img._id.toString(),
        userId: img.userId.toString(),
        collectionId: img.collectionId ? img.collectionId.toString() : null,
        publicId: img.publicId,
        version: img.version,
        fileName: img.fileName,
        fileSize: img.fileSize,
        width: img.width,
        height: img.height,
        tags: img.tags || [],
        blurDataUrl: img.blurDataUrl,
        isDeleted: img.isDeleted || false,
        isFavorite: img.isFavorite || false,
        downloads: img.downloads || 0,
        imageUrl: getSignedImageUrl(img.publicId, img.version),
        thumbnailUrl: getSignedImageUrl(img.publicId, img.version, { width: 400, height: 400, crop: "fill" }),
        createdAt: img.createdAt.toISOString(),
      }));

      return {
        id: alb._id.toString(),
        name: alb.name,
        imageCount: formattedImages.length,
        coverUrl,
        images: formattedImages,
        createdAt: alb.createdAt.toISOString(),
      };
    })
  );

  return <AlbumsClientWrapper initialAlbums={albums} />;
}

// Simple client-side loader redirect wrapper to preserve compilation
import AlbumsClientWrapper from "./AlbumsClient";
