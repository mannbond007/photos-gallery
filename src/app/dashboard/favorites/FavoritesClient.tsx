"use client";

import React, { useState } from "react";
import { Heart } from "lucide-react";
import VirtualGallery from "@/components/VirtualGallery";
import { ImageItem } from "@/hooks/useStore";

interface FavoritesClientProps {
  initialImages: ImageItem[];
}

export default function FavoritesClient({ initialImages }: FavoritesClientProps) {
  const [images] = useState<ImageItem[]>(initialImages);

  return (
    <div className="flex flex-col gap-6 min-h-full">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-white font-extrabold text-2xl md:text-3xl tracking-tight leading-tight flex items-center gap-2">
            <Heart className="w-6 h-6 text-rose-500 fill-rose-500 shrink-0" /> Favorites
          </h2>
          <p className="text-slate-400 text-xs md:text-sm">
            Quickly locate all your starred highlights and key images.
          </p>
        </div>
      </div>

      {/* Gallery */}
      <VirtualGallery
        images={images}
        isFavoriteView
      />
    </div>
  );
}
