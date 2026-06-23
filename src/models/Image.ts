import mongoose, { Schema, Document, Model } from "mongoose";

export interface IImage extends Document {
  userId: mongoose.Types.ObjectId;
  collectionId: mongoose.Types.ObjectId | null;
  publicId: string;
  version: string;
  resourceType: string;
  fileName: string;
  fileSize: number; // in bytes
  width: number;
  height: number;
  tags: string[];
  blurDataUrl?: string;
  isDeleted: boolean;
  deletedAt?: Date | null;
  isFavorite: boolean;
  downloads: number;
  searchText: string;
  createdAt: Date;
}

const ImageSchema: Schema<IImage> = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    collectionId: { type: Schema.Types.ObjectId, ref: "Collection", default: null, index: true },
    publicId: { type: String, required: true },
    version: { type: String, required: true },
    resourceType: { type: String, default: "image" },
    fileName: { type: String, required: true, index: true },
    fileSize: { type: Number, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    tags: { type: [String], default: [], index: true },
    blurDataUrl: { type: String },
    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
    isFavorite: { type: Boolean, default: false, index: true },
    downloads: { type: Number, default: 0 },
    searchText: { type: String, default: "" },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Single and Compound Indexes
ImageSchema.index({ createdAt: -1 });
ImageSchema.index({ userId: 1, createdAt: -1 });
ImageSchema.index({ userId: 1, isDeleted: 1 });
ImageSchema.index({ userId: 1, isFavorite: 1 });

// Full Text search index on searchText
ImageSchema.index({ searchText: "text" });

const Image: Model<IImage> = mongoose.models.Image || mongoose.model<IImage>("Image", ImageSchema);

export default Image;
