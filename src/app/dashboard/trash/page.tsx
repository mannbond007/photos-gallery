import React from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import ImageModel from "@/models/Image";
import { getSignedImageUrl } from "@/lib/cloudinary";
import TrashClient from "./TrashClient";

export const dynamic = "force-dynamic";

export default async function TrashPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  await connectToDatabase();

  // Query soft-deleted images
  const dbImages = await ImageModel.find({
    userId,
    isDeleted: true,
  })
    .sort({ deletedAt: -1 })
    .lean();

  const images = dbImages.map((img) => ({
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

  return <TrashClient initialImages={images} />;
}
