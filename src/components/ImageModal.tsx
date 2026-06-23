"use client";

import React, { useState, useEffect } from "react";
import { useStore } from "@/hooks/useStore";
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Download,
  Heart,
  Trash,
  RotateCcw,
  Calendar,
  HardDrive,
  Info,
  Maximize2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/ui/Toast";
import { toggleFavorite, moveToTrash, restoreFromTrash, deletePermanently } from "@/actions/images";
import { getFormatSize, formatDate } from "@/utils/format";
import { useRouter } from "next/navigation";

export default function ImageModal() {
  const router = useRouter();
  const { toast } = useToast();
  const { previewImage, previewList, setPreviewImage, nextImage, prevImage } = useStore();

  const [zoomScale, setZoomScale] = useState(1);
  const [showMetadata, setShowMetadata] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Reset zoom on image change
  useEffect(() => {
    setZoomScale(1);
  }, [previewImage]);

  // Key bindings for navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!previewImage) return;
      if (e.key === "Escape") setPreviewImage(null);
      if (e.key === "ArrowRight") nextImage();
      if (e.key === "ArrowLeft") prevImage();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewImage, setPreviewImage, nextImage, prevImage]);

  if (!previewImage) return null;

  const currentIdx = previewList.findIndex((img) => img.id === previewImage.id);
  const isFirst = currentIdx === 0 || currentIdx === -1;
  const isLast = currentIdx === previewList.length - 1;

  const handleZoomIn = () => setZoomScale((prev) => Math.min(prev + 0.5, 3));
  const handleZoomOut = () => setZoomScale((prev) => Math.max(prev - 0.5, 1));
  const handleResetZoom = () => setZoomScale(1);

  const handleToggleFavorite = async () => {
    setActionLoading(true);
    const res = await toggleFavorite(previewImage.id);
    setActionLoading(false);

    if (res.success) {
      previewImage.isFavorite = !!res.isFavorite;
      setPreviewImage({ ...previewImage }, previewList);
      toast(res.isFavorite ? "Added to favorites" : "Removed from favorites", "success");
      router.refresh();
    } else {
      toast("Failed to update favorite status", "error");
    }
  };

  const handleMoveToTrash = async () => {
    setActionLoading(true);
    const res = await moveToTrash(previewImage.id);
    setActionLoading(false);

    if (res.success) {
      toast("Image moved to trash", "success");
      // Advance to next image or close
      if (previewList.length > 1) {
        if (isLast) prevImage();
        else nextImage();
      } else {
        setPreviewImage(null);
      }
      router.refresh();
    } else {
      toast("Failed to delete image", "error");
    }
  };

  const handleRestore = async () => {
    setActionLoading(true);
    const res = await restoreFromTrash(previewImage.id);
    setActionLoading(false);

    if (res.success) {
      toast("Image restored from trash", "success");
      if (previewList.length > 1) {
        if (isLast) prevImage();
        else nextImage();
      } else {
        setPreviewImage(null);
      }
      router.refresh();
    } else {
      toast("Failed to restore image", "error");
    }
  };

  const handleDeletePermanently = async () => {
    if (!confirm("Are you sure you want to permanently delete this image? This action is irreversible.")) {
      return;
    }

    setActionLoading(true);
    const res = await deletePermanently(previewImage.id);
    setActionLoading(false);

    if (res.success) {
      toast("Image permanently deleted", "success");
      if (previewList.length > 1) {
        if (isLast) prevImage();
        else nextImage();
      } else {
        setPreviewImage(null);
      }
      router.refresh();
    } else {
      toast("Failed to delete image", "error");
    }
  };

  const handleDownload = () => {
    // Redirect browser to download proxy route to trigger secure Cloudinary download
    window.location.href = `/api/images/download?id=${previewImage.id}`;
    toast("Starting download...", "success");
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/95 backdrop-blur-md select-none">
        {/* Background Click to Dismiss */}
        <div className="absolute inset-0" onClick={() => setPreviewImage(null)} />

        {/* Top Control Bar */}
        <div className="absolute top-0 inset-x-0 h-16 flex items-center justify-between px-6 bg-gradient-to-b from-black/60 to-transparent z-10">
          {/* Filename details */}
          <div className="text-white">
            <h4 className="text-sm font-semibold tracking-wide truncate max-w-xs md:max-w-md">
              {previewImage.fileName}
            </h4>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-1.5 md:gap-3 text-slate-300">
            {/* Zoom Controls */}
            <button
              onClick={handleZoomOut}
              disabled={zoomScale === 1}
              className="p-2 rounded-xl hover:text-white hover:bg-white/5 disabled:opacity-30 cursor-pointer transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-5 h-5" />
            </button>
            <button
              onClick={handleZoomIn}
              disabled={zoomScale === 3}
              className="p-2 rounded-xl hover:text-white hover:bg-white/5 disabled:opacity-30 cursor-pointer transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-5 h-5" />
            </button>
            {zoomScale > 1 && (
              <button
                onClick={handleResetZoom}
                className="text-[10px] font-bold px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                Reset
              </button>
            )}

            <div className="w-px h-6 bg-white/10 mx-1 hidden md:block" />

            {/* Favorite toggle (only active when not deleted/trashed) */}
            {!previewImage.isDeleted && (
              <button
                onClick={handleToggleFavorite}
                disabled={actionLoading}
                className="p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
                title={previewImage.isFavorite ? "Unfavorite" : "Favorite"}
              >
                <Heart
                  className={`w-5 h-5 ${
                    previewImage.isFavorite ? "text-rose-500 fill-rose-500" : "text-slate-300 hover:text-white"
                  }`}
                />
              </button>
            )}

            {/* Download */}
            {!previewImage.isDeleted && (
              <button
                onClick={handleDownload}
                className="p-2 rounded-xl hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
                title="Download Original"
              >
                <Download className="w-5 h-5" />
              </button>
            )}

            {/* Information Sidepanel toggle */}
            <button
              onClick={() => setShowMetadata(!showMetadata)}
              className={`p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer ${
                showMetadata ? "text-primary" : "text-slate-300 hover:text-white"
              }`}
              title="Info"
            >
              <Info className="w-5 h-5" />
            </button>

            {/* Trash Action Options */}
            {previewImage.isDeleted ? (
              <>
                <button
                  onClick={handleRestore}
                  disabled={actionLoading}
                  className="p-2 rounded-xl hover:text-emerald-400 hover:bg-white/5 transition-colors cursor-pointer"
                  title="Restore"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
                <button
                  onClick={handleDeletePermanently}
                  disabled={actionLoading}
                  className="p-2 rounded-xl hover:text-rose-500 hover:bg-white/5 transition-colors cursor-pointer"
                  title="Delete Permanently"
                >
                  <Trash className="w-5 h-5" />
                </button>
              </>
            ) : (
              <button
                onClick={handleMoveToTrash}
                disabled={actionLoading}
                className="p-2 rounded-xl hover:text-rose-400 hover:bg-white/5 transition-colors cursor-pointer"
                title="Move to Trash"
              >
                <Trash className="w-5 h-5" />
              </button>
            )}

            <div className="w-px h-6 bg-white/10 mx-1" />

            {/* Close Lightbox */}
            <button
              onClick={() => setPreviewImage(null)}
              className="p-2 rounded-xl hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
              title="Close"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Left Navigation Arrow */}
        {!isFirst && (
          <button
            onClick={prevImage}
            className="absolute left-6 top-1/2 -translate-y-1/2 p-3 rounded-2xl bg-black/40 hover:bg-black/70 border border-white/5 text-slate-300 hover:text-white z-10 transition-all cursor-pointer hidden md:block"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        {/* Right Navigation Arrow */}
        {!isLast && (
          <button
            onClick={nextImage}
            className="absolute right-6 top-1/2 -translate-y-1/2 p-3 rounded-2xl bg-black/40 hover:bg-black/70 border border-white/5 text-slate-300 hover:text-white z-10 transition-all cursor-pointer hidden md:block"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}

        {/* Image Canvas Frame */}
        <div className="relative w-full h-full flex items-center justify-center p-4">
          <motion.div
            key={previewImage.id}
            layoutId={`image-container-${previewImage.id}`}
            style={{ scale: zoomScale }}
            className="relative max-w-full max-h-[80vh] flex items-center justify-center transition-transform duration-300"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewImage.imageUrl}
              alt={previewImage.fileName}
              className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl pointer-events-none select-none"
            />
          </motion.div>
        </div>

        {/* Metadata Sidebar slideover panel */}
        <AnimatePresence>
          {showMetadata && (
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", bounce: 0, duration: 0.3 }}
              className="absolute right-0 top-0 bottom-0 w-80 bg-background-950 border-l border-white/5 p-6 z-20 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
                  <h3 className="text-white font-bold text-base tracking-wide flex items-center gap-2">
                    <Info className="w-4 h-4 text-primary" /> Info & Metadata
                  </h3>
                  <button
                    onClick={() => setShowMetadata(false)}
                    className="p-1 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-5 text-sm">
                  {/* File Name */}
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                      File Name
                    </span>
                    <span className="text-slate-200 font-semibold break-all">
                      {previewImage.fileName}
                    </span>
                  </div>

                  {/* Upload Date */}
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                      Upload Date
                    </span>
                    <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {formatDate(previewImage.createdAt)}
                    </span>
                  </div>

                  {/* Size */}
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                      File Size
                    </span>
                    <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                      <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                      {getFormatSize(previewImage.fileSize)}
                    </span>
                  </div>

                  {/* Dimensions */}
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                      Dimensions
                    </span>
                    <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                      <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                      {previewImage.width} x {previewImage.height} px
                    </span>
                  </div>

                  {/* Downloads count */}
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                      Downloads
                    </span>
                    <span className="text-slate-300 font-semibold">
                      {previewImage.downloads || 0} times
                    </span>
                  </div>

                  {/* Tags */}
                  <div>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">
                      Tags
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {previewImage.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] px-2 py-0.5 rounded bg-white/5 border border-white/5 text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/5 pt-4 mt-6">
                <span className="text-[10px] text-slate-600 font-semibold block text-center uppercase tracking-widest">
                  AetherCloud Lightbox
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AnimatePresence>
  );
}
