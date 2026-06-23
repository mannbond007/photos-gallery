"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Search,
  Upload as UploadIcon,
  Grid,
  List,
  FolderOpen,
  Library,
  SlidersHorizontal,
  Trash2,
  Plus,
  X,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useStore, ImageItem } from "@/hooks/useStore";
import { useToast } from "@/components/ui/Toast";
import { GradientButton } from "@/components/ui/GradientButton";
import UploadDropzone from "@/components/UploadDropzone";
import VirtualGallery from "@/components/VirtualGallery";
import { bulkMoveToTrash } from "@/actions/images";
import { addImagesToAlbum } from "@/actions/albums";
import { useRouter } from "next/navigation";

interface CollectionItem {
  id: string;
  name: string;
}

interface AlbumItem {
  id: string;
  name: string;
}

interface ImagesClientProps {
  collections: CollectionItem[];
  albums: AlbumItem[];
  initialCollectionId?: string | null;
  initialUploadOpen?: boolean;
}

export default function ImagesClient({
  collections,
  albums,
  initialCollectionId = null,
  initialUploadOpen = false,
}: ImagesClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  
  const {
    selectedImageIds,
    clearSelection,
    galleryView,
    setGalleryView,
  } = useStore();

  const [images, setImages] = useState<ImageItem[]>([]);
  const [search, setSearch] = useState("");
  const [collectionFilter, setCollectionFilter] = useState<string | null>(initialCollectionId);
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [isUploadOpen, setIsUploadOpen] = useState(initialUploadOpen);
  const [isLoading, setIsLoading] = useState(false);
  
  // Pagination
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  // Bulk actions states
  const [targetAlbumId, setTargetAlbumId] = useState("");
  const [isBulkLoading, setIsBulkLoading] = useState(false);

  // Query Debouncing & Fetching
  const fetchImages = useCallback(async (reset = false) => {
    setIsLoading(true);
    try {
      const currentCursor = reset ? "" : cursor || "";
      const queryParams = new URLSearchParams({
        isDeleted: "false",
        limit: "30",
        q: search,
        sort,
      });

      if (collectionFilter) {
        queryParams.append("collectionId", collectionFilter);
      }
      if (currentCursor) {
        queryParams.append("cursor", currentCursor);
      }

      const res = await fetch(`/api/images?${queryParams.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch gallery images");

      const data = await res.json();
      
      if (reset) {
        setImages(data.images);
      } else {
        setImages((prev) => [...prev, ...data.images]);
      }
      setCursor(data.nextCursor);
      setHasMore(data.hasMore);
    } catch (err) {
      toast("Could not query your gallery images. Please try again.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [search, collectionFilter, sort, cursor, toast]);

  // Trigger refetch when filters change
  useEffect(() => {
    fetchImages(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, collectionFilter, sort]);

  const handleLoadMore = () => {
    if (hasMore && !isLoading) {
      fetchImages(false);
    }
  };

  const handleBulkTrash = async () => {
    if (!confirm(`Are you sure you want to move these ${selectedImageIds.length} photos to trash?`)) {
      return;
    }

    setIsBulkLoading(true);
    const res = await bulkMoveToTrash(selectedImageIds);
    setIsBulkLoading(false);

    if (res.success) {
      toast(`Successfully trashed ${selectedImageIds.length} photos`, "success");
      clearSelection();
      fetchImages(true);
      router.refresh();
    } else {
      toast(res.error || "Failed to execute trashing", "error");
    }
  };

  const handleBulkAddToAlbum = async () => {
    if (!targetAlbumId) {
      toast("Please select an album to add photos to", "error");
      return;
    }

    setIsBulkLoading(true);
    const res = await addImagesToAlbum(targetAlbumId, selectedImageIds);
    setIsBulkLoading(false);

    if (res.success) {
      toast(`Successfully added ${selectedImageIds.length} photos to the album`, "success");
      clearSelection();
      setTargetAlbumId("");
      router.refresh();
    } else {
      toast(res.error || "Failed to link photos", "error");
    }
  };

  return (
    <div className="flex flex-col gap-6 relative min-h-full">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-white font-extrabold text-2xl md:text-3xl tracking-tight leading-tight">
            Photo Vault
          </h2>
          <p className="text-slate-400 text-xs md:text-sm">
            Upload, search, filter, and structure your secure private gallery.
          </p>
        </div>

        <GradientButton onClick={() => setIsUploadOpen(!isUploadOpen)} className="cursor-pointer">
          <UploadIcon className="w-4 h-4 mr-1.5 animate-bounce" /> {isUploadOpen ? "Close Uploader" : "Upload Photos"}
        </GradientButton>
      </div>

      {/* Upload Zone Section */}
      <AnimatePresence>
        {isUploadOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <UploadDropzone
              collectionId={collectionFilter}
              onUploadComplete={() => {
                fetchImages(true);
                router.refresh();
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search & Filtering Dashboard Controls */}
      <div className="flex flex-col md:flex-row items-center gap-4 bg-white/2 border border-white/5 p-4 rounded-2xl">
        {/* Search */}
        <div className="relative w-full md:flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by file name or tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl text-xs text-white glass-input font-semibold"
          />
        </div>

        {/* Filters Group */}
        <div className="flex items-center gap-3 w-full md:w-auto shrink-0 justify-between md:justify-start">
          {/* Collection Filter */}
          <div className="flex items-center gap-1 bg-white/3 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-slate-300 font-semibold">
            <FolderOpen className="w-3.5 h-3.5 text-violet-500" />
            <select
              value={collectionFilter || ""}
              onChange={(e) => setCollectionFilter(e.target.value || null)}
              className="bg-transparent border-none outline-none text-slate-200 cursor-pointer pr-1"
            >
              <option value="" className="bg-background-950 text-slate-200">All Collections</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id} className="bg-background-950 text-slate-200">
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Filter */}
          <div className="flex items-center gap-1 bg-white/3 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-slate-300 font-semibold">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "newest" | "oldest")}
              className="bg-transparent border-none outline-none text-slate-200 cursor-pointer pr-1"
            >
              <option value="newest" className="bg-background-950 text-slate-200 font-semibold">Newest First</option>
              <option value="oldest" className="bg-background-950 text-slate-200 font-semibold">Oldest First</option>
            </select>
          </div>

          {/* Layout view toggle */}
          <div className="flex items-center gap-1 bg-white/3 border border-white/5 p-1 rounded-xl">
            <button
              onClick={() => setGalleryView("grid")}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                galleryView === "grid" ? "bg-white/10 text-white" : "text-slate-400 hover:text-slate-200"
              }`}
              title="Grid View"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setGalleryView("masonry")}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                galleryView === "masonry" ? "bg-white/10 text-white" : "text-slate-400 hover:text-slate-200"
              }`}
              title="Masonry View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Gallery Render Port */}
      <VirtualGallery
        images={images}
        onLoadMore={handleLoadMore}
        hasMore={hasMore}
        isLoading={isLoading}
      />

      {/* Floating Bulk Action Selection Drawer */}
      <AnimatePresence>
        {selectedImageIds.length > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[40] w-[95%] max-w-xl p-4 rounded-2xl glass-card border border-white/10 bg-background-950/80 backdrop-blur-md shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-lg bg-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                {selectedImageIds.length}
              </span>
              <span className="text-white text-xs font-semibold">photos selected</span>
              <button
                onClick={clearSelection}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Cancel Selection"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto justify-end">
              {/* Add to Album selector */}
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/5 rounded-xl px-2.5 py-1.5 text-xs">
                <Library className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <select
                  value={targetAlbumId}
                  onChange={(e) => setTargetAlbumId(e.target.value)}
                  className="bg-transparent border-none outline-none text-slate-300 font-semibold cursor-pointer max-w-[100px] truncate"
                >
                  <option value="" className="bg-background-950 text-slate-400 font-semibold">Add to Album...</option>
                  {albums.map((a) => (
                    <option key={a.id} value={a.id} className="bg-background-950 text-slate-200">
                      {a.name}
                    </option>
                  ))}
                </select>
                {targetAlbumId && (
                  <button
                    onClick={handleBulkAddToAlbum}
                    disabled={isBulkLoading}
                    className="p-1 rounded bg-emerald-500 hover:bg-emerald-400 text-white cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Trash */}
              <button
                onClick={handleBulkTrash}
                disabled={isBulkLoading}
                className="p-2 rounded-xl bg-rose-600/10 hover:bg-rose-600/20 border border-rose-500/10 hover:border-rose-500/30 text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-1.5 cursor-pointer text-xs font-semibold"
                title="Move all to Trash"
              >
                <Trash2 className="w-4 h-4" /> Trash
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
