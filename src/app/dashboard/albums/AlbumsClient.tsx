"use client";

import React, { useState } from "react";
import {
  Library,
  Plus,
  MoreVertical,
  Edit2,
  Trash2,
  X,
  Folder,
  ArrowLeft,
  Sparkles,
  Check,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { GradientButton } from "@/components/ui/GradientButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { createAlbum, renameAlbum, deleteAlbum, removeImagesFromAlbum } from "@/actions/albums";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import VirtualGallery from "@/components/VirtualGallery";
import { useStore, ImageItem } from "@/hooks/useStore";

interface AlbumItem {
  id: string;
  name: string;
  imageCount: number;
  coverUrl: string;
  images: ImageItem[];
  createdAt: string;
}

interface AlbumsClientProps {
  initialAlbums: AlbumItem[];
}

export default function AlbumsClient({ initialAlbums }: AlbumsClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const {
    selectedImageIds,
    isSelectionMode,
    clearSelection,
  } = useStore();

  const [albums, setAlbums] = useState<AlbumItem[]>(initialAlbums);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  
  // Navigation: active album view
  const [selectedAlbum, setSelectedAlbum] = useState<AlbumItem | null>(null);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [albumName, setAlbumName] = useState("");
  const [targetRenameAlbum, setTargetRenameAlbum] = useState<AlbumItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [isBulkLoading, setIsBulkLoading] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!albumName.trim()) return;

    setLoading(true);
    const res = await createAlbum(albumName);
    setLoading(false);

    if (res.success && res.album) {
      toast(`Album "${albumName}" created successfully!`, "success");
      setAlbumName("");
      setIsCreateOpen(false);
      
      const newAlb: AlbumItem = {
        id: res.album.id || res.album._id,
        name: res.album.name,
        imageCount: 0,
        coverUrl: "",
        images: [],
        createdAt: res.album.createdAt || new Date().toISOString(),
      };
      setAlbums((prev) => [...prev, newAlb].sort((a, b) => a.name.localeCompare(b.name)));
      router.refresh();
    } else {
      toast(res.error || "Failed to create album", "error");
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRenameAlbum || !albumName.trim() || albumName.trim() === targetRenameAlbum.name) {
      setIsRenameOpen(false);
      return;
    }

    setLoading(true);
    const res = await renameAlbum(targetRenameAlbum.id, albumName);
    setLoading(false);

    if (res.success && res.album) {
      toast("Album renamed successfully!", "success");
      setAlbums((prev) =>
        prev
          .map((a) => (a.id === targetRenameAlbum.id ? { ...a, name: res.album.name } : a))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      setAlbumName("");
      setTargetRenameAlbum(null);
      setIsRenameOpen(false);
      router.refresh();
    } else {
      toast(res.error || "Failed to rename album", "error");
    }
  };

  const handleDelete = async (albId: string, albName: string) => {
    if (
      !confirm(
        `Are you sure you want to delete the album "${albName}"? Note: Photos inside this album will not be deleted.`
      )
    ) {
      return;
    }

    const res = await deleteAlbum(albId);
    if (res.success) {
      toast(`Album "${albName}" deleted successfully.`, "success");
      setAlbums((prev) => prev.filter((a) => a.id !== albId));
      setActiveMenuId(null);
      router.refresh();
    } else {
      toast(res.error || "Failed to delete album", "error");
    }
  };

  const handleBulkRemoveFromAlbum = async () => {
    if (!selectedAlbum) return;

    if (
      !confirm(
        `Are you sure you want to remove these ${selectedImageIds.length} photos from this album?`
      )
    ) {
      return;
    }

    setIsBulkLoading(true);
    const res = await removeImagesFromAlbum(selectedAlbum.id, selectedImageIds);
    setIsBulkLoading(false);

    if (res.success) {
      toast(`Removed ${selectedImageIds.length} photos from the album`, "success");
      
      const updatedImages = selectedAlbum.images.filter(
        (img) => !selectedImageIds.includes(img.id)
      );

      const updatedAlbum = {
        ...selectedAlbum,
        imageCount: updatedImages.length,
        images: updatedImages,
      };

      setSelectedAlbum(updatedAlbum);
      setAlbums((prev) => prev.map((a) => (a.id === selectedAlbum.id ? updatedAlbum : a)));
      clearSelection();
      router.refresh();
    } else {
      toast(res.error || "Failed to remove photos", "error");
    }
  };

  const openRenameModal = (alb: AlbumItem) => {
    setTargetRenameAlbum(alb);
    setAlbumName(alb.name);
    setIsRenameOpen(true);
    setActiveMenuId(null);
  };

  const openAlbumDetails = (alb: AlbumItem) => {
    setSelectedAlbum(alb);
    clearSelection();
  };

  const closeAlbumDetails = () => {
    setSelectedAlbum(null);
    clearSelection();
  };

  return (
    <div className="flex flex-col gap-6 min-h-full relative">
      <AnimatePresence mode="wait">
        {!selectedAlbum ? (
          // Grid view of albums
          <motion.div
            key="albums-grid"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Header bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-white font-extrabold text-2xl md:text-3xl tracking-tight leading-tight">
                  Albums
                </h2>
                <p className="text-slate-400 text-xs md:text-sm">
                  Custom temporary collections or grouped highlights.
                </p>
              </div>
              <GradientButton onClick={() => setIsCreateOpen(true)} className="cursor-pointer">
                <Plus className="w-4 h-4 mr-1.5" /> New Album
              </GradientButton>
            </div>

            {/* Albums Grid */}
            {albums.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-slate-400">
                  <Library className="w-8 h-8" />
                </div>
                <h4 className="text-white font-semibold text-base mb-1">No albums created</h4>
                <p className="text-slate-400 text-sm max-w-xs mb-6">
                  Create albums to compile photos for trips, highlights, or events.
                </p>
                <GradientButton onClick={() => setIsCreateOpen(true)} variant="secondary" className="cursor-pointer">
                  Create First Album
                </GradientButton>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {albums.map((alb) => (
                  <GlassCard
                    key={alb.id}
                    className="relative border border-white/5 bg-background-950/20 hover:border-white/15 transition-all duration-300 group flex flex-col h-60 overflow-hidden"
                  >
                    {/* Album Header Image */}
                    <div className="relative flex-1 bg-white/3 overflow-hidden border-b border-white/5">
                      {alb.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={alb.coverUrl}
                          alt={alb.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-500">
                          <Library className="w-12 h-12 stroke-[1.2]" />
                        </div>
                      )}

                      {/* Dropdown Menu Trigger */}
                      <div className="absolute top-3 right-3 z-10">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setActiveMenuId(activeMenuId === alb.id ? null : alb.id);
                          }}
                          className="p-1.5 rounded-lg bg-black/40 hover:bg-black/60 text-slate-300 hover:text-white cursor-pointer border border-white/5 transition-all"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {/* Dropdown overlay */}
                        {activeMenuId === alb.id && (
                          <>
                            <div className="fixed inset-0 z-10" onClick={() => setActiveMenuId(null)} />
                            <div className="absolute right-0 mt-1.5 w-36 rounded-xl bg-background-950 border border-white/10 p-1.5 shadow-2xl z-20">
                              <button
                                onClick={() => openRenameModal(alb)}
                                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" /> Rename
                              </button>
                              <button
                                onClick={() => handleDelete(alb.id, alb.name)}
                                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Album Details Footer */}
                    <div
                      onClick={() => openAlbumDetails(alb)}
                      className="p-4 flex flex-col justify-between leading-tight cursor-pointer"
                    >
                      <h4 className="text-white font-bold text-sm tracking-wide truncate group-hover:text-primary transition-colors">
                        {alb.name}
                      </h4>
                      <div className="flex justify-between items-center mt-2 text-[10px] text-slate-500 font-semibold">
                        <span>Created {new Date(alb.createdAt).toLocaleDateString()}</span>
                        <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-slate-300">
                          {alb.imageCount} files
                        </span>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          // Detailed View of photos inside active album
          <motion.div
            key="album-details"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Header bar with back button */}
            <div className="flex items-center gap-4">
              <button
                onClick={closeAlbumDetails}
                className="p-2 rounded-xl bg-white/3 border border-white/5 text-slate-300 hover:text-white cursor-pointer hover:bg-white/5 transition-all"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <div className="leading-tight">
                <h2 className="text-white font-extrabold text-2xl md:text-3xl tracking-tight">
                  {selectedAlbum.name}
                </h2>
                <span className="text-slate-400 text-xs md:text-sm font-semibold">
                  Album &bull; {selectedAlbum.imageCount} files
                </span>
              </div>
            </div>

            {/* Photos inside album */}
            <VirtualGallery images={selectedAlbum.images} />

            {/* Bulk Remove Selection Drawer */}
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

                  <button
                    onClick={handleBulkRemoveFromAlbum}
                    disabled={isBulkLoading}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-600/10 hover:bg-rose-600/20 border border-rose-500/10 hover:border-rose-500/30 text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-1.5 cursor-pointer text-xs font-semibold"
                  >
                    Remove
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Creation Modal */}
      <AnimatePresence>
        {isCreateOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm">
            <div className="fixed inset-0" onClick={() => setIsCreateOpen(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm rounded-2xl glass-card border border-white/10 bg-background-950 p-6 z-10 shadow-2xl relative"
            >
              <button
                onClick={() => setIsCreateOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-white font-bold text-lg mb-2 flex items-center gap-2 tracking-wide">
                <Sparkles className="w-4 h-4 text-primary" /> Create Album
              </h3>
              <p className="text-slate-400 text-xs mb-6">Create a custom photo grouping album.</p>

              <form onSubmit={handleCreate} className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Album Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Goa Trip, Resume Photos"
                    value={albumName}
                    onChange={(e) => setAlbumName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input font-medium"
                    autoFocus
                  />
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <GradientButton
                    type="button"
                    variant="secondary"
                    onClick={() => setIsCreateOpen(false)}
                    className="w-full justify-center cursor-pointer"
                  >
                    Cancel
                  </GradientButton>
                  <GradientButton type="submit" loading={loading} className="w-full justify-center cursor-pointer">
                    Create
                  </GradientButton>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Renaming Modal */}
      <AnimatePresence>
        {isRenameOpen && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm">
            <div className="fixed inset-0" onClick={() => setIsRenameOpen(false)} />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm rounded-2xl glass-card border border-white/10 bg-background-950 p-6 z-10 shadow-2xl relative"
            >
              <button
                onClick={() => setIsRenameOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-white font-bold text-lg mb-2 tracking-wide">
                Rename Album
              </h3>
              <p className="text-slate-400 text-xs mb-6">Enter a new name for your album.</p>

              <form onSubmit={handleRename} className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    New Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Goa Trip"
                    value={albumName}
                    onChange={(e) => setAlbumName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input font-medium"
                    autoFocus
                  />
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <GradientButton
                    type="button"
                    variant="secondary"
                    onClick={() => setIsRenameOpen(false)}
                    className="w-full justify-center cursor-pointer"
                  >
                    Cancel
                  </GradientButton>
                  <GradientButton type="submit" loading={loading} className="w-full justify-center cursor-pointer">
                    Save Changes
                  </GradientButton>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
