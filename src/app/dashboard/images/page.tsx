import React from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Collection from "@/models/Collection";
import Album from "@/models/Album";
import ImagesClient from "./ImagesClient";

export const dynamic = "force-dynamic";

export default async function ImagesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  await connectToDatabase();

  const collections = await Collection.find({ userId }).sort({ name: 1 }).lean();
  const albums = await Album.find({ userId }).sort({ name: 1 }).lean();

  const formattedCollections = collections.map((col) => ({
    id: col._id.toString(),
    name: col.name,
  }));

  const formattedAlbums = albums.map((alb) => ({
    id: alb._id.toString(),
    name: alb.name,
  }));

  // Read initial query params if any
  const resolvedParams = await searchParams;
  const initialCollectionId = (resolvedParams.collectionId as string) || null;
  const initialUploadOpen = resolvedParams.upload === "true";

  return (
    <ImagesClient
      collections={formattedCollections}
      albums={formattedAlbums}
      initialCollectionId={initialCollectionId}
      initialUploadOpen={initialUploadOpen}
    />
  );
}
