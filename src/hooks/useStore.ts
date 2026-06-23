import { create } from "zustand";

export interface UploadItem {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: "pending" | "uploading" | "success" | "error";
  error?: string;
  previewUrl?: string;
}

export interface ImageItem {
  id: string;
  _id: string;
  userId: string;
  collectionId: string | null;
  publicId: string;
  version: string;
  fileName: string;
  fileSize: number;
  width: number;
  height: number;
  tags: string[];
  blurDataUrl?: string;
  isDeleted: boolean;
  isFavorite: boolean;
  downloads: number;
  imageUrl: string;
  thumbnailUrl?: string;
  createdAt: string;
}

interface GalleryState {
  // Selection
  selectedImageIds: string[];
  isSelectionMode: boolean;
  setSelectedImageIds: (ids: string[]) => void;
  toggleSelectImage: (id: string) => void;
  clearSelection: () => void;
  setSelectionMode: (enabled: boolean) => void;

  // Fullscreen Preview Lightbox
  previewImage: ImageItem | null;
  previewList: ImageItem[];
  setPreviewImage: (image: ImageItem | null, list?: ImageItem[]) => void;
  nextImage: () => void;
  prevImage: () => void;

  // Upload Queue
  uploadQueue: UploadItem[];
  setUploadQueue: (queue: UploadItem[]) => void;
  addUploadQueueItems: (items: UploadItem[]) => void;
  updateUploadProgress: (id: string, progress: number) => void;
  updateUploadStatus: (id: string, status: UploadItem["status"], error?: string) => void;
  clearUploadQueue: () => void;

  // Layout View Preferences
  galleryView: "grid" | "masonry";
  setGalleryView: (view: "grid" | "masonry") => void;
}

export const useStore = create<GalleryState>((set, get) => ({
  // Selection
  selectedImageIds: [],
  isSelectionMode: false,
  setSelectedImageIds: (ids) => set({ selectedImageIds: ids }),
  toggleSelectImage: (id) => {
    const { selectedImageIds } = get();
    if (selectedImageIds.includes(id)) {
      set({ selectedImageIds: selectedImageIds.filter((item) => item !== id) });
    } else {
      set({ selectedImageIds: [...selectedImageIds, id], isSelectionMode: true });
    }
  },
  clearSelection: () => set({ selectedImageIds: [], isSelectionMode: false }),
  setSelectionMode: (enabled) => set({ isSelectionMode: enabled, selectedImageIds: [] }),

  // Preview Lightbox
  previewImage: null,
  previewList: [],
  setPreviewImage: (image, list = []) => set({ previewImage: image, previewList: list }),
  nextImage: () => {
    const { previewImage, previewList } = get();
    if (!previewImage || previewList.length === 0) return;
    const currentIndex = previewList.findIndex((img) => img.id === previewImage.id);
    if (currentIndex === -1 || currentIndex === previewList.length - 1) return; // loop or boundary
    set({ previewImage: previewList[currentIndex + 1] });
  },
  prevImage: () => {
    const { previewImage, previewList } = get();
    if (!previewImage || previewList.length === 0) return;
    const currentIndex = previewList.findIndex((img) => img.id === previewImage.id);
    if (currentIndex === -1 || currentIndex === 0) return; // loop or boundary
    set({ previewImage: previewList[currentIndex - 1] });
  },

  // Upload Queue
  uploadQueue: [],
  setUploadQueue: (queue) => set({ uploadQueue: queue }),
  addUploadQueueItems: (items) => set({ uploadQueue: [...get().uploadQueue, ...items] }),
  updateUploadProgress: (id, progress) =>
    set({
      uploadQueue: get().uploadQueue.map((item) =>
        item.id === id ? { ...item, progress } : item
      ),
    }),
  updateUploadStatus: (id, status, error) =>
    set({
      uploadQueue: get().uploadQueue.map((item) =>
        item.id === id ? { ...item, status, error } : item
      ),
    }),
  clearUploadQueue: () => set({ uploadQueue: [] }),

  // View Preferences
  galleryView: "grid",
  setGalleryView: (galleryView) => set({ galleryView }),
}));
