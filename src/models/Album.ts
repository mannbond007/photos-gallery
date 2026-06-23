import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAlbum extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  coverImageId?: mongoose.Types.ObjectId | null;
  images: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const AlbumSchema: Schema<IAlbum> = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true },
    coverImageId: { type: Schema.Types.ObjectId, ref: "Image", default: null },
    images: { type: [{ type: Schema.Types.ObjectId, ref: "Image" }], default: [] },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Compound index to ensure uniqueness of album name per user
AlbumSchema.index({ userId: 1, name: 1 }, { unique: true });

const Album: Model<IAlbum> = mongoose.models.Album || mongoose.model<IAlbum>("Album", AlbumSchema);

export default Album;
