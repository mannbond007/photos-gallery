import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string; // Optional because of future OAuth or other social providers
  avatar?: string;
  storageUsed: number; // in bytes
  storageLimit: number; // in bytes (Default: 5GB = 5368709120 bytes)
  imageCount: number;
  createdAt: Date;
}

const UserSchema: Schema<IUser> = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true, lowercase: true },
    password: { type: String },
    avatar: { type: String, default: "" },
    storageUsed: { type: Number, default: 0 },
    storageLimit: { type: Number, default: 5 * 1024 * 1024 * 1024 }, // 5GB in bytes
    imageCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// Prevent mongoose from recreating model on hot reloading
const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
