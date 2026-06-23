"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useStore, ImageItem } from "@/hooks/useStore";
import { Heart, HeartOff, Trash, Download, RotateCcw, Check } from "lucide-react";
import { getFormatSize } from "@/utils/format";


interface VirtualGalleryProps {
  images: ImageItem[];
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoading?: boolean;
  isTrashView?: boolean;
  isFavoriteView?: boolean;
}

export default function VirtualGallery({
  images,
  onLoadMore,
  hasMore = false,
  isLoading = false,
  isTrashView = false,
}: VirtualGalleryProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [columnsCount, setColumnsCount] = useState(4);

  const {
    selectedImageIds,
    isSelectionMode,
    toggleSelectImage,
    setPreviewImage,
  } = useStore();

  // Dynamic columns detection based on screen resize
  useEffect(() => {
    const updateColumns = () => {
      if (!parentRef.current) return;
      const width = parentRef.current.clientWidth;
      if (width < 640) {
        setColumnsCount(2); // Mobile
      } else if (width < 1024) {
        setColumnsCount(3); // Tablet
      } else {
        setColumnsCount(4); // Desktop
      }
    };

    updateColumns();
    window.addEventListener("resize", updateColumns);
    return () => window.removeEventListener("resize", updateColumns);
  }, []);

  // Chunk images into rows based on column count
  const rows = React.useMemo(() => {
    const chunked: ImageItem[][] = [];
    for (let i = 0; i < images.length; i += columnsCount) {
      chunked.push(images.slice(i, i + columnsCount));
    }
    return chunked;
  }, [images, columnsCount]);

  // Virtualizer row hook
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 280, // estimated height of each row in pixels
    overscan: 5,
  });

  // Infinite Scroll Trigger
  useEffect(() => {
    const container = parentRef.current;
    if (!container || !onLoadMore || !hasMore || isLoading) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      if (scrollHeight - scrollTop - clientHeight < 200) {
        onLoadMore();
      }
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [onLoadMore, hasMore, isLoading]);

  const handleImageClick = (img: ImageItem, e: React.MouseEvent) => {
    if (isSelectionMode) {
      e.preventDefault();
      toggleSelectImage(img.id);
    } else {
      setPreviewImage(img, images);
    }
  };

  const handleCheckboxClick = (img: ImageItem, e: React.MouseEvent) => {
    e.stopPropagation();
    toggleSelectImage(img.id);
  };

  return (
    <div
      ref={parentRef}
      className="w-full h-[calc(100vh-14rem)] overflow-y-auto pr-2 relative scroll-smooth"
    >
      {images.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-80 text-center">
          <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-slate-400">
            <ImageIcon className="w-8 h-8" />
          </div>
          <h4 className="text-white font-semibold text-base mb-1">No photos found</h4>
          <p className="text-slate-400 text-sm max-w-xs">
            {isTrashView ? "Trash is clean." : "Upload some photos to build your cloud collection."}
          </p>
        </div>
      ) : (
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            width: "100%",
            position: "relative",
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const rowItems = rows[virtualRow.index];
            return (
              <div
                key={virtualRow.key}
                className="grid gap-4 py-2"
                style={{
                  gridTemplateColumns: `repeat(${columnsCount}, minmax(0, 1fr))`,
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
              >
                {rowItems.map((img) => {
                  const isSelected = selectedImageIds.includes(img.id);
                  const displayUrl = img.thumbnailUrl || img.imageUrl;

                  return (
                    <div
                      key={img.id}
                      onClick={(e) => handleImageClick(img, e)}
                      className={`relative group rounded-2xl border overflow-hidden aspect-square cursor-pointer transition-all duration-300 ${
                        isSelected
                          ? "border-primary bg-primary/10 shadow-lg shadow-primary/10 scale-[0.98]"
                          : "border-white/5 bg-white/2 hover:border-white/20 hover:scale-[1.01]"
                      }`}
                    >
                      {/* Placeholder blur */}
                      <Image
                        src={displayUrl}
                        alt={img.fileName}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105 pointer-events-none"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        placeholder={img.blurDataUrl ? "blur" : "empty"}
                        blurDataURL={img.blurDataUrl}
                      />

                      {/* Hover Overlay Card */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-3.5">
                        {/* Top bar (Select state and favorite indicator) */}
                        <div className="flex items-center justify-between">
                          <button
                            onClick={(e) => handleCheckboxClick(img, e)}
                            className={`w-5 h-5 rounded-lg border transition-colors flex items-center justify-center shrink-0 cursor-pointer ${
                              isSelected
                                ? "bg-primary border-primary text-white"
                                : "border-white/40 bg-black/40 text-transparent hover:border-white"
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>

                          {!isTrashView && img.isFavorite && (
                            <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0" />
                          )}
                        </div>

                        {/* Bottom bar (Metadata details) */}
                        <div className="leading-tight text-white select-none">
                          <p className="text-xs font-semibold truncate mb-0.5">{img.fileName}</p>
                          <p className="text-[10px] text-slate-400 font-semibold">
                            {getFormatSize(img.fileSize)}
                          </p>
                        </div>
                      </div>

                      {/* Selected State Marker overlay when not hovering */}
                      {isSelected && !isSelectionMode && (
                        <div className="absolute top-3 left-3 w-5 h-5 rounded-lg bg-primary border border-primary flex items-center justify-center text-white">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* Loading state spinner at bottom */}
      {isLoading && (
        <div className="flex items-center justify-center py-6 w-full gap-2 text-slate-400 text-xs">
          <div className="w-4 h-4 rounded-full border-2 border-slate-500 border-t-transparent animate-spin" />
          <span>Loading more items...</span>
        </div>
      )}
    </div>
  );
}

// Simple placeholder icon
function ImageIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      <circle cx="9" cy="9" r="2" />
      <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
    </svg>
  );
}
