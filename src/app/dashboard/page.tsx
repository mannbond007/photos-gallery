import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import ImageModel from "@/models/Image";
import Collection from "@/models/Collection";
import Album from "@/models/Album";
import { getSignedImageUrl } from "@/lib/cloudinary";
import { getFormatSize } from "@/utils/format";
import {
  Image as ImageIcon,
  FolderOpen,
  Library,
  Heart,
  HardDrive,
  Plus,
  ArrowRight,
  TrendingUp,
  Clock,
  CloudLightning,
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  await connectToDatabase();

  const user = await User.findById(userId).lean();
  if (!user) {
    redirect("/login");
  }

  // Fetch count statistics
  const totalCollections = await Collection.countDocuments({ userId });
  const totalAlbums = await Album.countDocuments({ userId });
  const totalFavorites = await ImageModel.countDocuments({ userId, isFavorite: true, isDeleted: false });

  // Fetch recent uploads (latest 6)
  const recentDbImages = await ImageModel.find({ userId, isDeleted: false })
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();

  const recentImages = recentDbImages.map((img) => ({
    ...img,
    id: img._id.toString(),
    _id: img._id.toString(),
    userId: img.userId.toString(),
    collectionId: img.collectionId ? img.collectionId.toString() : null,
    imageUrl: getSignedImageUrl(img.publicId, img.version, { width: 300, height: 300, crop: "fill" }),
    createdAt: img.createdAt.toISOString(),
  }));

  // Fetch Top Collections (latest 3)
  const topDbCollections = await Collection.find({ userId })
    .sort({ createdAt: -1 })
    .limit(3)
    .lean();

  const topCollections = await Promise.all(
    topDbCollections.map(async (col) => {
      const imgCount = await ImageModel.countDocuments({ userId, collectionId: col._id, isDeleted: false });
      let coverUrl = "";
      
      if (col.coverImageId) {
        const coverImg = await ImageModel.findById(col.coverImageId).lean();
        if (coverImg) {
          coverUrl = getSignedImageUrl(coverImg.publicId, coverImg.version, { width: 120, height: 120, crop: "fill" });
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

  const storageUsed = user.storageUsed || 0;
  const storageLimit = user.storageLimit || 5 * 1024 * 1024 * 1024;
  const storageUsedPercent = Math.min(Math.round((storageUsed / storageLimit) * 100), 100);
  const storageRemaining = Math.max(0, storageLimit - storageUsed);

  // Compute mock stats for storage graphs
  const stats = {
    totalImages: user.imageCount || 0,
    totalCollections,
    totalAlbums,
    totalFavorites,
    storageUsedStr: getFormatSize(storageUsed),
    storageRemainingStr: getFormatSize(storageRemaining),
    storageUsedPercent,
    recentImages,
    topCollections,
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-white font-extrabold text-2xl md:text-3xl tracking-tight leading-tight">
            Dashboard Overview
          </h2>
          <p className="text-slate-400 text-xs md:text-sm">
            Monitor storage allocations, recent activities, and organizational files.
          </p>
        </div>
        <Link href="/dashboard/images?upload=true">
          <GradientButton className="cursor-pointer">
            <Plus className="w-4 h-4 mr-1.5" /> Upload Photos
          </GradientButton>
        </Link>
      </div>

      {/* Analytics Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Photos", val: stats.totalImages, icon: ImageIcon, color: "text-blue-500 bg-blue-500/10" },
          { label: "Collections", val: stats.totalCollections, icon: FolderOpen, color: "text-violet-500 bg-violet-500/10" },
          { label: "Albums", val: stats.totalAlbums, icon: Library, color: "text-emerald-500 bg-emerald-500/10" },
          { label: "Favorites", val: stats.totalFavorites, icon: Heart, color: "text-rose-500 bg-rose-500/10" },
        ].map((c, i) => {
          const Icon = c.icon;
          return (
            <GlassCard key={i} className="p-5 flex items-center justify-between border border-white/5 bg-background-950/20">
              <div className="leading-tight">
                <span className="text-[10px] md:text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">
                  {c.label}
                </span>
                <span className="text-white font-extrabold text-xl md:text-3xl tracking-tight">
                  {c.val}
                </span>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.color} shrink-0`}>
                <Icon className="w-5 h-5" />
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* Main Panel Widgets */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Side: Storage Widget */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <GlassCard className="p-6 border border-white/5 bg-background-950/20 h-full flex flex-col">
            <h3 className="text-white font-bold text-sm tracking-wide flex items-center gap-2 mb-6">
              <HardDrive className="w-4 h-4 text-primary" /> Storage Usage
            </h3>
            
            {/* Storage Progress Ring Chart */}
            <div className="flex-1 flex flex-col items-center justify-center my-4">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="72"
                    cy="72"
                    r="62"
                    className="stroke-white/5 fill-transparent"
                    strokeWidth="8"
                  />
                  <circle
                    cx="72"
                    cy="72"
                    r="62"
                    className="stroke-primary fill-transparent transition-all duration-1000"
                    strokeWidth="8"
                    strokeDasharray={2 * Math.PI * 62}
                    strokeDashoffset={2 * Math.PI * 62 * (1 - stats.storageUsedPercent / 100)}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute flex flex-col items-center justify-center leading-none">
                  <span className="text-white font-black text-2xl">{stats.storageUsedPercent}%</span>
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mt-1">Used</span>
                </div>
              </div>
              
              <div className="text-center mt-6">
                <p className="text-slate-300 font-bold text-base">{stats.storageUsedStr}</p>
                <p className="text-xs text-slate-500 mt-0.5">Used out of {getFormatSize(storageLimit)}</p>
              </div>
            </div>

            <div className="border-t border-white/5 pt-4 mt-auto flex items-center justify-between text-xs font-semibold text-slate-400">
              <span>Remaining Capacity</span>
              <span className="text-white">{stats.storageRemainingStr}</span>
            </div>
          </GlassCard>
        </div>

        {/* Right Side: Recent Activity & Top Collections */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Top Collections List */}
          <GlassCard className="p-6 border border-white/5 bg-background-950/20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-bold text-sm tracking-wide flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-violet-500" /> Recent Collections
              </h3>
              <Link
                href="/dashboard/collections"
                className="text-xs font-semibold text-primary hover:text-blue-400 flex items-center gap-0.5 transition-colors"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid gap-3">
              {stats.topCollections.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500 font-medium">
                  No collections created yet.
                </div>
              ) : (
                stats.topCollections.map((col) => (
                  <Link
                    key={col.id}
                    href={`/dashboard/images?collectionId=${col.id}`}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-white/2 hover:bg-white/4 border border-white/5 hover:border-white/10 transition-all duration-200 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-white/5 overflow-hidden flex items-center justify-center shrink-0 border border-white/5">
                        {col.coverUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={col.coverUrl} alt="Cover" className="w-full h-full object-cover" />
                        ) : (
                          <FolderOpen className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <div className="leading-tight">
                        <p className="text-xs font-bold text-slate-200 group-hover:text-white transition-colors">
                          {col.name}
                        </p>
                        <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                          Created {new Date(col.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-1 rounded bg-white/5 border border-white/5 text-slate-300">
                      {col.imageCount} files
                    </span>
                  </Link>
                ))
              )}
            </div>
          </GlassCard>

          {/* Activity/Upload Trend Widget */}
          <GlassCard className="p-6 border border-white/5 bg-background-950/20">
            <h3 className="text-white font-bold text-sm tracking-wide flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-emerald-500" /> Storage Capacity Trends
            </h3>
            <div className="h-28 flex items-end justify-between gap-1.5 px-2 relative">
              {/* Custom SVG line representing metrics or bars */}
              <div className="absolute inset-0 flex items-center justify-center opacity-10">
                <CloudLightning className="w-16 h-16 text-primary" />
              </div>
              <div className="flex-1 text-center text-xs text-slate-500 flex flex-col justify-center h-full gap-1">
                <span className="text-slate-300 font-bold">5.0 GB Allowed</span>
                <span>Each upload calculates toward your free personal allocation cache.</span>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Recent Uploads Grid */}
      <GlassCard className="p-6 border border-white/5 bg-background-950/20">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-white font-bold text-sm tracking-wide flex items-center gap-2">
            <Clock className="w-4 h-4 text-accent" /> Recent Uploads
          </h3>
          <Link
            href="/dashboard/images"
            className="text-xs font-semibold text-primary hover:text-blue-400 flex items-center gap-0.5 transition-colors"
          >
            View all photos <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Client component to allow clicks and handle lightbox */}
        <DashboardClient images={stats.recentImages} />
      </GlassCard>
    </div>
  );
}
