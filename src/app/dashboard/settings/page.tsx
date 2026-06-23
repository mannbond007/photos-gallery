import React from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import UserSettings from "@/models/UserSettings";
import SettingsClient from "./SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  await connectToDatabase();

  const user = await User.findById(userId).lean();
  let settings = await UserSettings.findOne({ userId }).lean();

  if (!user) {
    redirect("/login");
  }

  // Create fallback settings if missing
  if (!settings) {
    settings = {
      userId: user._id,
      theme: "dark",
      galleryView: "grid",
      defaultSort: "newest",
    } as any;
  }

  const userPayload = {
    name: user.name,
    email: user.email,
    avatar: user.avatar || "",
    storageUsed: user.storageUsed || 0,
    storageLimit: user.storageLimit || 5 * 1024 * 1024 * 1024,
  };

  const settingsPayload = {
    galleryView: settings!.galleryView || "grid",
    defaultSort: settings!.defaultSort || "newest",
  };

  return <SettingsClient user={userPayload} settings={settingsPayload} />;
}
