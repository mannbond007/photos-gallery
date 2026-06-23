"use client";

import React, { useState } from "react";
import Link from "next/link";
import { FolderOpen, Plus, MoreVertical, Edit2, Trash2, X, Folder, Sparkles } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { GradientButton } from "@/components/ui/GradientButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { createCollection, renameCollection, deleteCollection } from "@/actions/collections";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

interface CollectionItem {
  id: string;
  name: string;
  imageCount: number;
  coverUrl: string;
  createdAt: string;
}

interface CollectionsClientProps {
  initialCollections: CollectionItem[];
}

export default function CollectionsClient({ initialCollections }: CollectionsClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [collections, setCollections] = useState<CollectionItem[]>(initialCollections);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [collectionName, setCollectionName] = useState("");
  const [selectedCol, setSelectedCol] = useState<CollectionItem | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectionName.trim()) return;

    setLoading(true);
    const res = await createCollection(collectionName);
    setLoading(false);

    if (res.success && res.collection) {
      toast(`Collection "${collectionName}" created successfully!`, "success");
      setCollectionName("");
      setIsCreateOpen(false);
      
      const newCol: CollectionItem = {
        id: res.collection.id || res.collection._id,
        name: res.collection.name,
        imageCount: 0,
        coverUrl: "",
        createdAt: res.collection.createdAt || new Date().toISOString(),
      };
      setCollections((prev) => [...prev, newCol].sort((a, b) => a.name.localeCompare(b.name)));
      router.refresh();
    } else {
      toast(res.error || "Failed to create collection", "error");
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCol || !collectionName.trim() || collectionName.trim() === selectedCol.name) {
      setIsRenameOpen(false);
      return;
    }

    setLoading(true);
    const res = await renameCollection(selectedCol.id, collectionName);
    setLoading(false);

    if (res.success && res.collection) {
      toast("Collection renamed successfully!", "success");
      setCollections((prev) =>
        prev
          .map((c) => (c.id === selectedCol.id ? { ...c, name: res.collection.name } : c))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      setCollectionName("");
      setSelectedCol(null);
      setIsRenameOpen(false);
      router.refresh();
    } else {
      toast(res.error || "Failed to rename collection", "error");
    }
  };

  const handleDelete = async (colId: string, colName: string) => {
    if (
      !confirm(
        `Are you sure you want to delete the collection "${colName}"? Note: Photos inside this collection will not be deleted.`
      )
    ) {
      return;
    }

    const res = await deleteCollection(colId);
    if (res.success) {
      toast(`Collection "${colName}" deleted successfully.`, "success");
      setCollections((prev) => prev.filter((c) => c.id !== colId));
      setActiveMenuId(null);
      router.refresh();
    } else {
      toast(res.error || "Failed to delete collection", "error");
    }
  };

  const openRenameModal = (col: CollectionItem) => {
    setSelectedCol(col);
    setCollectionName(col.name);
    setIsRenameOpen(true);
    setActiveMenuId(null);
  };

  return (
    <div className="flex flex-col gap-6 min-h-full relative">
      {/* Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-white font-extrabold text-2xl md:text-3xl tracking-tight leading-tight">
            Collections
          </h2>
          <p className="text-slate-400 text-xs md:text-sm">
            Permanent categorization folders for long-term organization.
          </p>
        </div>
        <GradientButton onClick={() => setIsCreateOpen(true)} className="cursor-pointer">
          <Plus className="w-4 h-4 mr-1.5" /> New Collection
        </GradientButton>
      </div>

      {/* Collections Grid */}
      {collections.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-slate-400">
            <FolderOpen className="w-8 h-8" />
          </div>
          <h4 className="text-white font-semibold text-base mb-1">No collections created</h4>
          <p className="text-slate-400 text-sm max-w-xs mb-6">
            Group your photos permanently (e.g. Travel, Certificates, Family).
          </p>
          <GradientButton onClick={() => setIsCreateOpen(true)} variant="secondary" className="cursor-pointer">
            Create First Collection
          </GradientButton>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {collections.map((col) => (
            <GlassCard
              key={col.id}
              className="relative border border-white/5 bg-background-950/20 hover:border-white/15 transition-all duration-300 group flex flex-col h-60 overflow-hidden"
            >
              {/* Folder Header Image */}
              <div className="relative flex-1 bg-white/3 overflow-hidden border-b border-white/5">
                {col.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={col.coverUrl}
                    alt={col.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500">
                    <Folder className="w-12 h-12 stroke-[1.2]" />
                  </div>
                )}

                {/* Dropdown Menu Trigger */}
                <div className="absolute top-3 right-3 z-10">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      setActiveMenuId(activeMenuId === col.id ? null : col.id);
                    }}
                    className="p-1.5 rounded-lg bg-black/40 hover:bg-black/60 text-slate-300 hover:text-white cursor-pointer border border-white/5 transition-all"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {/* Dropdown overlay */}
                  {activeMenuId === col.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setActiveMenuId(null)} />
                      <div className="absolute right-0 mt-1.5 w-36 rounded-xl bg-background-950 border border-white/10 p-1.5 shadow-2xl z-20">
                        <button
                          onClick={() => openRenameModal(col)}
                          className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Rename
                        </button>
                        <button
                          onClick={() => handleDelete(col.id, col.name)}
                          className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Folder Details Footer */}
              <Link
                href={`/dashboard/images?collectionId=${col.id}`}
                className="p-4 flex flex-col justify-between leading-tight cursor-pointer"
              >
                <h4 className="text-white font-bold text-sm tracking-wide truncate group-hover:text-primary transition-colors">
                  {col.name}
                </h4>
                <div className="flex justify-between items-center mt-2 text-[10px] text-slate-500 font-semibold">
                  <span>Created {new Date(col.createdAt).toLocaleDateString()}</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-slate-300">
                    {col.imageCount} files
                  </span>
                </div>
              </Link>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Creation Modal dialog */}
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
                <Sparkles className="w-4 h-4 text-primary" /> Create Collection
              </h3>
              <p className="text-slate-400 text-xs mb-6">Create a permanent organization folder.</p>

              <form onSubmit={handleCreate} className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Collection Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Travel, Certificates, Family"
                    value={collectionName}
                    onChange={(e) => setCollectionName(e.target.value)}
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

      {/* Renaming Modal dialog */}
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
                Rename Collection
              </h3>
              <p className="text-slate-400 text-xs mb-6">Enter a new name for your collection folder.</p>

              <form onSubmit={handleRename} className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    New Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Travel, Certificates"
                    value={collectionName}
                    onChange={(e) => setCollectionName(e.target.value)}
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
