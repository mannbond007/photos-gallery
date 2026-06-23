import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Image from "@/models/Image";
import { getSignedDownloadUrl } from "@/lib/cloudinary";
import { logger } from "@/lib/logger";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const { searchParams } = new URL(req.url);
    const imageId = searchParams.get("id");

    if (!imageId) {
      return NextResponse.json({ error: "Missing image ID" }, { status: 400 });
    }

    await connectToDatabase();

    const image = await Image.findById(imageId);
    if (!image) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    // Verify ownership
    if (image.userId.toString() !== userId) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 });
    }

    // Update download counter
    image.downloads = (image.downloads || 0) + 1;
    await image.save();

    logger.info(`Redirecting image download for ID: ${imageId}`);

    // Get the signed download URL from Cloudinary (with attachment flags)
    const downloadUrl = getSignedDownloadUrl(image.publicId, image.version);

    // Redirect user to the secure download URL
    return NextResponse.redirect(downloadUrl);
  } catch (error) {
    logger.error("Failed to process download redirection", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
