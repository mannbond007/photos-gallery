"use client";

import React, { useState } from "react";
import { Trash2, RotateCcw, X, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useStore, ImageItem } from "@/hooks/useStore";
import { useToast } from "@/components/ui/Toast";
import VirtualGallery from "@/components/VirtualGallery";
import { bulkRestoreFromTrash, bulkDeletePermanently } from "@/actions/images";
import { useRouter } from "next/navigation";

interface TrashClientProps {
  initialImages: ImageItem[];
}

export default function TrashClient({ initialImages }: TrashClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { selectedImageIds, clearSelection } = useStore();

  const [images, setImages] = useState<ImageItem[]>(initialImages);
  const [loading, setLoading] = useState(false);

  const handleBulkRestore = async () => {
    setLoading(true);
    const res = await bulkRestoreFromTrash(selectedImageIds);
    setLoading(false);

    if (res.success) {
      toast(`Successfully restored ${selectedImageIds.length} photos`, "success");
      setImages((prev) => prev.filter((img) => !selectedImageIds.includes(img.id)));
      clearSelection();
      router.refresh();
    } else {
      toast(res.error || "Failed to restore photos", "error");
    }
  };

  const handleBulkDelete = async () => {
    if (
      !confirm(
        `Are you sure you want to permanently delete these ${selectedImageIds.length} photos? This action cannot be undone.`
      )
    ) {
      return;
    }

    setLoading(true);
    const res = await bulkDeletePermanently(selectedImageIds);
    setLoading(false);

    if (res.success) {
      toast(`Permanently deleted ${selectedImageIds.length} photos`, "success");
      setImages((prev) => prev.filter((img) => !selectedImageIds.includes(img.id)));
      clearSelection();
      router.refresh();
    } else {
      toast(res.error || "Failed to permanently delete photos", "error");
    }
  };

  return (
    <div className="flex flex-col gap-6 min-h-full">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-white font-extrabold text-2xl md:text-3xl tracking-tight leading-tight flex items-center gap-2">
            <Trash2 className="w-6 h-6 text-rose-500 shrink-0" /> Trash
          </h2>
          <p className="text-slate-400 text-xs md:text-sm">
            Items in the trash are permanently deleted automatically after 30 days.
          </p>
        </div>
      </div>

      {/* Warning info banner */}
      <div className="flex items-center gap-3 p-4 rounded-xl border border-amber-500/10 bg-amber-950/20 text-amber-300 text-xs leading-relaxed">
        <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400" />
        <span>
          <strong>Storage reclamation:</strong> Purging photos permanently recovers space in your
          5GB AetherCloud quota. Restored photos will return to your primary Photo Vault gallery.
        </span>
      </div>

      {/* Gallery */}
      <VirtualGallery
        images={images}
        isTrashView
      />

      {/* Bulk Restore/Delete Selected banner */}
      <AnimatePresence>
        {selectedImageIds.length > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[40] w-[95%] max-w-sm p-4 rounded-2xl glass-card border border-white/10 bg-background-950/80 backdrop-blur shadow-2xl flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-lg bg-primary/20 flex items-center justify-center text-primary text-xs font-bold shrink-0">
                {selectedImageIds.length}
              </span>
              <span className="text-white text-xs font-semibold">photos selected</span>
              <button
                onClick={clearSelection}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleBulkRestore}
                disabled={loading}
                className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/15 text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1.5 cursor-pointer text-xs font-semibold"
                title="Restore Selected"
              >
                <RotateCcw className="w-4 h-4" /> Restore
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={loading}
                className="p-2 rounded-xl bg-rose-600/10 hover:bg-rose-600/20 border border-rose-500/15 text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-1.5 cursor-pointer text-xs font-semibold"
                title="Delete Permanently"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
