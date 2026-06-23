import React from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Collection from "@/models/Collection";
import ImageModel from "@/models/Image";
import { getSignedImageUrl } from "@/lib/cloudinary";
import CollectionsClient from "./CollectionsClient";

export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  await connectToDatabase();

  const dbCollections = await Collection.find({ userId }).sort({ name: 1 }).lean();

  const collections = await Promise.all(
    dbCollections.map(async (col) => {
      const imgCount = await ImageModel.countDocuments({
        userId,
        collectionId: col._id,
        isDeleted: false,
      });

      let coverUrl = "";
      if (col.coverImageId) {
        const coverImg = await ImageModel.findById(col.coverImageId).lean();
        if (coverImg) {
          coverUrl = getSignedImageUrl(coverImg.publicId, coverImg.version, {
            width: 300,
            height: 300,
            crop: "fill",
          });
        }
      } else {
        // Fallback: use first image in this collection as cover if available
        const firstImg = await ImageModel.findOne({
          userId,
          collectionId: col._id,
          isDeleted: false,
        }).lean();
        if (firstImg) {
          coverUrl = getSignedImageUrl(firstImg.publicId, firstImg.version, {
            width: 300,
            height: 300,
            crop: "fill",
          });
        }
      }

      return {
        id: col._id.toString(),
        name: col.name,
        imageCount: imgCount,
        coverUrl,
        createdAt: col.createdAt.toISOString(),
      };
    })
  );

  return <CollectionsClient initialCollections={collections} />;
}
