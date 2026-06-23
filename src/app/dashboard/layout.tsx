import React from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import AppShell from "@/components/AppShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  await connectToDatabase();
  const dbUser = await User.findById(session.user.id).lean();

  if (!dbUser) {
    redirect("/login");
  }

  const userStats = {
    name: dbUser.name,
    email: dbUser.email,
    avatar: dbUser.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(dbUser.name)}`,
    storageUsed: dbUser.storageUsed || 0,
    storageLimit: dbUser.storageLimit || 5 * 1024 * 1024 * 1024,
    imageCount: dbUser.imageCount || 0,
  };

  return (
    <AppShell userStats={userStats}>
      {children}
    </AppShell>
  );
}
