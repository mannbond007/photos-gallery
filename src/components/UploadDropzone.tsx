"use client";

import React, { useCallback, useState, useRef } from "react";
import { Upload, X, CheckCircle2, AlertCircle, FileImage, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/ui/Toast";
import { useStore, UploadItem } from "@/hooks/useStore";
import { GradientButton } from "@/components/ui/GradientButton";
import { getFormatSize } from "@/utils/format";
import { useRouter } from "next/navigation";

interface UploadDropzoneProps {
  collectionId?: string | null;
  onUploadComplete?: () => void;
}

export default function UploadDropzone({ collectionId = null, onUploadComplete }: UploadDropzoneProps) {
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const {
    uploadQueue,
    addUploadQueueItems,
    updateUploadProgress,
    updateUploadStatus,
    clearUploadQueue,
  } = useStore();

  const [isDragActive, setIsDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
  const maxFileSize = 10 * 1024 * 1024; // 10MB

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  }, []);

  const processFiles = useCallback((files: FileList) => {
    const validItems: { file: File; queueItem: UploadItem }[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Validate Type
      if (!allowedTypes.includes(file.type)) {
        toast(`Skipped "${file.name}": Unsupported format. Only JPG, PNG, WEBP are allowed.`, "error");
        continue;
      }

      // Validate Size
      if (file.size > maxFileSize) {
        toast(`Skipped "${file.name}": Exceeds 10MB limit.`, "error");
        continue;
      }

      const id = Math.random().toString(36).substring(2, 9);
      const previewUrl = URL.createObjectURL(file);

      validItems.push({
        file,
        queueItem: {
          id,
          name: file.name,
          size: file.size,
          progress: 0,
          status: "pending",
          previewUrl,
        },
      });
    }

    if (validItems.length > 0) {
      addUploadQueueItems(validItems.map((v) => v.queueItem));
      // Start upload processing
      uploadFiles(validItems);
    }
  }, [addUploadQueueItems, toast]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFiles(e.dataTransfer.files);
    }
  }, [processFiles]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFiles(e.target.files);
    }
  }, [processFiles]);

  const uploadFiles = async (items: { file: File; queueItem: UploadItem }[]) => {
    setIsUploading(true);
    
    for (const item of items) {
      const { id, name, size } = item.queueItem;
      const file = item.file;

      updateUploadStatus(id, "uploading");

      try {
        // 1. Fetch Cloudinary upload signature from server
        const sigRes = await fetch("/api/upload/sign", { method: "POST" });
        if (!sigRes.ok) {
          const errData = await sigRes.json();
          throw new Error(errData.error || "Failed to fetch signature");
        }

        const sigData = await sigRes.json();
        const { signature, timestamp, folder, apiKey, cloudName, type } = sigData;

        // 2. Upload directly to Cloudinary using XMLHttpRequest (to track upload progress)
        const uploadPromise = new Promise<{ publicId: string; version: string; width: number; height: number }>(
          (resolve, reject) => {
            const xhr = new XMLHttpRequest();
            const formData = new FormData();
            
            formData.append("file", file);
            formData.append("signature", signature);
            formData.append("timestamp", timestamp.toString());
            formData.append("folder", folder);
            formData.append("api_key", apiKey);
            formData.append("type", type);

            xhr.open("POST", `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`);

            // Progress listener
            xhr.upload.onprogress = (e) => {
              if (e.lengthComputable) {
                const progress = Math.round((e.loaded / e.total) * 100);
                updateUploadProgress(id, progress);
              }
            };

            xhr.onload = () => {
              if (xhr.status >= 200 && xhr.status < 300) {
                try {
                  const res = JSON.parse(xhr.responseText);
                  resolve({
                    publicId: res.public_id,
                    version: res.version.toString(),
                    width: res.width,
                    height: res.height,
                  });
                } catch {
                  reject(new Error("Failed to parse Cloudinary response"));
                }
              } else {
                try {
                  const errRes = JSON.parse(xhr.responseText);
                  reject(new Error(errRes.error?.message || "Cloudinary upload failed"));
                } catch {
                  reject(new Error(`Cloudinary upload failed with status ${xhr.status}`));
                }
              }
            };

            xhr.onerror = () => reject(new Error("Network connection error during upload"));
            xhr.send(formData);
          }
        );

        const cloudinaryData = await uploadPromise;

        // 3. Register Image in MongoDB
        const registerRes = await fetch("/api/images", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            publicId: cloudinaryData.publicId,
            version: cloudinaryData.version,
            fileName: name,
            fileSize: size,
            width: cloudinaryData.width,
            height: cloudinaryData.height,
            tags: [name.split(".")[0], "upload"],
            collectionId,
          }),
        });

        if (!registerRes.ok) {
          const regErr = await registerRes.json();
          throw new Error(regErr.error || "Failed to register image metadata");
        }

        updateUploadStatus(id, "success");
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : "Upload failed";
        updateUploadStatus(id, "error", errMsg);
        toast(`Failed to upload "${name}": ${errMsg}`, "error");
      }
    }

    setIsUploading(false);
    toast("Upload session finished", "success");
    router.refresh();
    if (onUploadComplete) {
      onUploadComplete();
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Dropzone container */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className={`relative flex flex-col items-center justify-center p-8 md:p-12 border-2 border-dashed rounded-3xl transition-all duration-300 ${
          isDragActive
            ? "border-primary bg-primary/5 scale-[0.99] shadow-lg shadow-primary/5"
            : "border-white/10 hover:border-white/20 bg-white/1 hover:bg-white/2"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/jpg"
          onChange={handleChange}
          className="hidden"
        />

        <div className="flex flex-col items-center text-center max-w-sm">
          <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-slate-300">
            <Upload className="w-6 h-6 animate-pulse-slow" />
          </div>
          <h3 className="text-white font-semibold text-lg mb-1 tracking-wide">
            Drag & Drop your photos here
          </h3>
          <p className="text-slate-400 text-sm mb-6 leading-relaxed">
            Support PNG, JPG, JPEG, or WEBP up to 10MB each.
          </p>
          <GradientButton
            onClick={handleButtonClick}
            disabled={isUploading}
            variant="secondary"
            className="cursor-pointer"
          >
            Browse Files
          </GradientButton>
        </div>
      </div>

      {/* Upload Progress Queue */}
      <AnimatePresence>
        {uploadQueue.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="glass-card rounded-2xl p-5 border border-white/5 bg-background-950/40"
          >
            <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
              <h4 className="text-white font-semibold text-sm tracking-wide flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent animate-spin" /> Upload Queue ({uploadQueue.length})
              </h4>
              <button
                onClick={clearUploadQueue}
                disabled={isUploading}
                className="text-xs font-semibold text-slate-400 hover:text-white cursor-pointer transition-colors disabled:opacity-50"
              >
                Clear All
              </button>
            </div>

            <div className="flex flex-col gap-3 max-h-60 overflow-y-auto pr-1">
              {uploadQueue.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 p-3 rounded-xl bg-white/2 border border-white/5"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    {item.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.previewUrl}
                        alt="Preview"
                        className="w-10 h-10 rounded-lg object-cover bg-white/5 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                        <FileImage className="w-5 h-5 text-slate-400" />
                      </div>
                    )}
                    <div className="overflow-hidden leading-snug">
                      <p className="text-xs font-semibold text-slate-200 truncate pr-1">
                        {item.name}
                      </p>
                      <p className="text-[10px] text-slate-500 font-semibold">
                        {getFormatSize(item.size)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {/* Status details */}
                    {item.status === "uploading" && (
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-white/10 h-1 rounded-full overflow-hidden">
                          <div
                            className="bg-primary h-full rounded-full transition-all duration-300"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-primary font-bold">{item.progress}%</span>
                      </div>
                    )}

                    {item.status === "success" && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    )}

                    {item.status === "error" && (
                      <div className="flex items-center gap-1" title={item.error}>
                        <AlertCircle className="w-5 h-5 text-rose-500" />
                        <span className="text-[9px] text-rose-400 font-medium">Failed</span>
                      </div>
                    )}

                    {item.status === "pending" && (
                      <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
                        Pending
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
