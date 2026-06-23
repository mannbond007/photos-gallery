import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUserSettings extends Document {
  userId: mongoose.Types.ObjectId;
  theme: string; // 'dark' | 'light'
  galleryView: string; // 'grid' | 'masonry'
  defaultSort: string; // 'newest' | 'oldest' | 'size' | 'name'
  createdAt: Date;
}

const UserSettingsSchema: Schema<IUserSettings> = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    theme: { type: String, default: "dark" },
    galleryView: { type: String, default: "grid" },
    defaultSort: { type: String, default: "newest" },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

const UserSettings: Model<IUserSettings> =
  mongoose.models.UserSettings || mongoose.model<IUserSettings>("UserSettings", UserSettingsSchema);

export default UserSettings;
