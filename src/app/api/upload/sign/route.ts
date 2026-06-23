import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { generateUploadSignature } from "@/lib/cloudinary";
import { logger } from "@/lib/logger";
import { env } from "@/lib/env";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id;
    const timestamp = Math.round(new Date().getTime() / 1000);
    const folder = `photos_saas/user_${userId}`;

    // Cloudinary requires these exact parameters to match the signature
    const paramsToSign = {
      timestamp,
      folder,
      type: "authenticated",
    };

    const signature = generateUploadSignature(paramsToSign);

    return NextResponse.json({
      success: true,
      signature,
      timestamp,
      folder,
      apiKey: env.CLOUDINARY_API_KEY,
      cloudName: env.CLOUDINARY_CLOUD_NAME,
      type: "authenticated",
    });
  } catch (error) {
    logger.error("Failed to generate upload signature", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
