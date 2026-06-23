import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICollection extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  coverImageId?: mongoose.Types.ObjectId | null;
  createdAt: Date;
}

const CollectionSchema: Schema<ICollection> = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true },
    coverImageId: { type: Schema.Types.ObjectId, ref: "Image", default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Compound index to ensure uniqueness of collection name per user
CollectionSchema.index({ userId: 1, name: 1 }, { unique: true });

const Collection: Model<ICollection> =
  mongoose.models.Collection || mongoose.model<ICollection>("Collection", CollectionSchema);

export default Collection;
