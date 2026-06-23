"use client";

import React from "react";
import Image from "next/image";
import { useStore, ImageItem } from "@/hooks/useStore";
import { getFormatSize } from "@/utils/format";
import { ImageIcon } from "lucide-react";

interface DashboardClientProps {
  images: any[];
}

export default function DashboardClient({ images }: DashboardClientProps) {
  const { setPreviewImage } = useStore();

  if (images.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center text-slate-500">
        <ImageIcon className="w-8 h-8 text-slate-600 mb-2" />
        <p className="text-xs font-semibold">No uploads recorded yet.</p>
        <p className="text-[10px] text-slate-600">Your uploaded photos will appear here.</p>
      </div>
    );
  }

  const handleImageClick = (img: any) => {
    // Convert to ImageItem format expected by useStore
    const storeItem: ImageItem = {
      id: img.id,
      _id: img._id,
      userId: img.userId,
      collectionId: img.collectionId,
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
      imageUrl: img.imageUrl,
      createdAt: img.createdAt,
    };
    setPreviewImage(storeItem, images as unknown as ImageItem[]);
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {images.map((img) => (
        <div
          key={img.id}
          onClick={() => handleImageClick(img)}
          className="relative aspect-square rounded-2xl overflow-hidden border border-white/5 bg-white/2 hover:border-white/20 hover:scale-[1.02] cursor-pointer transition-all duration-300 group"
        >
          <Image
            src={img.imageUrl}
            alt={img.fileName}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            placeholder={img.blurDataUrl ? "blur" : "empty"}
            blurDataURL={img.blurDataUrl}
            sizes="(max-width: 768px) 30vw, 15vw"
          />
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-2.5">
            <p className="text-[10px] font-bold text-white truncate">{img.fileName}</p>
            <p className="text-[9px] text-slate-400 mt-0.5">{getFormatSize(img.fileSize)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
