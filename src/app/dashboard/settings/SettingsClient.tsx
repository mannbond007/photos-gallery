"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  User as UserIcon,
  Settings as SettingsIcon,
  Shield,
  Trash2,
  HardDrive,
  CheckCircle2,
} from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { GradientButton } from "@/components/ui/GradientButton";
import { GlassCard } from "@/components/ui/GlassCard";
import { updateProfile, updateGalleryPreferences, changePassword, deleteAccount } from "@/actions/settings";
import { getFormatSize } from "@/utils/format";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(6, "Current password must be at least 6 characters"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Confirmation password must be at least 6 characters"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type ProfileFormValues = z.infer<typeof profileSchema>;
type PasswordFormValues = z.infer<typeof passwordSchema>;

interface SettingsClientProps {
  user: {
    name: string;
    email: string;
    avatar: string;
    storageUsed: number;
    storageLimit: number;
  };
  settings: {
    galleryView: string;
    defaultSort: string;
  };
}

export default function SettingsClient({ user, settings }: SettingsClientProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<"profile" | "preferences" | "security" | "danger">("profile");
  
  // States
  const [profileLoading, setProfileLoading] = useState(false);
  const [prefLoading, setPrefLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Pref States
  const [galleryView, setGalleryView] = useState(settings.galleryView);
  const [defaultSort, setDefaultSort] = useState(settings.defaultSort);

  // Profile Form
  const {
    register: regProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name },
  });

  // Password Form
  const {
    register: regPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
  });

  const onUpdateProfile = async (data: ProfileFormValues) => {
    setProfileLoading(true);
    // Auto-update initials avatar when name changes
    const avatarUrl = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(data.name)}`;
    const res = await updateProfile(data.name, avatarUrl);
    setProfileLoading(false);

    if (res.success) {
      toast("Profile updated successfully!", "success");
      router.refresh();
    } else {
      toast(res.error || "Failed to update profile", "error");
    }
  };

  const onUpdatePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrefLoading(true);
    const res = await updateGalleryPreferences(galleryView, defaultSort);
    setPrefLoading(false);

    if (res.success) {
      toast("Gallery preferences saved!", "success");
      router.refresh();
    } else {
      toast(res.error || "Failed to save preferences", "error");
    }
  };

  const onUpdatePassword = async (data: PasswordFormValues) => {
    setPasswordLoading(true);
    const res = await changePassword(data.currentPassword, data.newPassword);
    setPasswordLoading(false);

    if (res.success) {
      toast("Password updated successfully!", "success");
      resetPasswordForm();
    } else {
      toast(res.error || "Failed to update password", "error");
    }
  };

  const onDeleteAccount = async () => {
    if (
      !confirm(
        "WARNING: This action is permanent! All your photos, albums, collections, settings, and credentials will be deleted forever from both MongoDB and Cloudinary. Are you sure you want to delete your account?"
      )
    ) {
      return;
    }

    setDeleteLoading(true);
    const res = await deleteAccount();
    setDeleteLoading(false);

    if (res.success) {
      toast("Account deleted successfully. We're sorry to see you go.", "success");
      await signOut({ callbackUrl: "/" });
    } else {
      toast(res.error || "Failed to delete account", "error");
    }
  };

  const storageUsedPercent = Math.min(Math.round((user.storageUsed / user.storageLimit) * 100), 100);

  const tabs = [
    { id: "profile", label: "Profile", icon: UserIcon },
    { id: "preferences", label: "Preferences", icon: SettingsIcon },
    { id: "security", label: "Security", icon: Shield },
    { id: "danger", label: "Danger Zone", icon: Trash2 },
  ];

  return (
    <div className="flex flex-col gap-6 min-h-full">
      {/* Header bar */}
      <div className="border-b border-white/5 pb-4">
        <h2 className="text-white font-extrabold text-2xl md:text-3xl tracking-tight leading-tight">
          Settings
        </h2>
        <p className="text-slate-400 text-xs md:text-sm">
          Manage your security, profile, views, and storage preferences.
        </p>
      </div>

      <div className="grid md:grid-cols-4 gap-6">
        {/* Navigation Sidebar Panel */}
        <div className="md:col-span-1 flex flex-row md:flex-col gap-1 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0 shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-white/5 border border-white/10 text-white"
                    : "text-slate-400 hover:text-white hover:bg-white/3"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-primary" : "text-slate-400"}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab View Panels */}
        <div className="md:col-span-3">
          {/* PROFILE TAB */}
          {activeTab === "profile" && (
            <div className="space-y-6">
              {/* Profile details */}
              <GlassCard className="p-6 border border-white/5 bg-background-950/20">
                <h3 className="text-white font-bold text-sm tracking-wide mb-6">Profile Settings</h3>
                <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="space-y-5">
                  <div className="flex flex-col md:flex-row items-center gap-6 mb-6">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={user.avatar}
                      alt="Avatar"
                      className="w-16 h-16 rounded-2xl border border-white/10 object-cover bg-white/5 shrink-0"
                    />
                    <div className="leading-tight text-center md:text-left">
                      <h4 className="text-white font-semibold text-sm">{user.name}</h4>
                      <p className="text-slate-500 text-xs mt-0.5">{user.email}</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 max-w-md">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                      Full Name
                    </label>
                    <input
                      type="text"
                      className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input font-medium"
                      {...regProfile("name")}
                    />
                    {profileErrors.name && (
                      <span className="text-rose-500 text-[11px] font-semibold">{profileErrors.name.message}</span>
                    )}
                  </div>

                  <div className="pt-2 border-t border-white/5 max-w-md">
                    <GradientButton type="submit" loading={profileLoading} className="cursor-pointer">
                      Save Profile
                    </GradientButton>
                  </div>
                </form>
              </GlassCard>

              {/* Storage breakdown details */}
              <GlassCard className="p-6 border border-white/5 bg-background-950/20">
                <h3 className="text-white font-bold text-sm tracking-wide flex items-center gap-2 mb-6">
                  <HardDrive className="w-4 h-4 text-primary" /> Storage Information
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between text-xs font-semibold text-slate-400">
                    <span>Usage breakdown</span>
                    <span>{storageUsedPercent}% Used</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        storageUsedPercent > 90 ? "bg-rose-500" : "bg-primary"
                      }`}
                      style={{ width: `${storageUsedPercent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>{getFormatSize(user.storageUsed)} Used</span>
                    <span>{getFormatSize(user.storageLimit - user.storageUsed)} Remaining</span>
                  </div>
                </div>
              </GlassCard>
            </div>
          )}

          {/* PREFERENCES TAB */}
          {activeTab === "preferences" && (
            <GlassCard className="p-6 border border-white/5 bg-background-950/20">
              <h3 className="text-white font-bold text-sm tracking-wide mb-6">Gallery Preferences</h3>
              <form onSubmit={onUpdatePrefs} className="space-y-5 max-w-md">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Default View Layout
                  </label>
                  <select
                    value={galleryView}
                    onChange={(e) => setGalleryView(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input font-medium bg-background-950 cursor-pointer"
                  >
                    <option value="grid">Fixed Uniform Grid</option>
                    <option value="masonry">Pinterest Masonry Grid</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Default Sorting Order
                  </label>
                  <select
                    value={defaultSort}
                    onChange={(e) => setDefaultSort(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input font-medium bg-background-950 cursor-pointer"
                  >
                    <option value="newest">Newest Uploads First</option>
                    <option value="oldest">Oldest Uploads First</option>
                  </select>
                </div>

                <div className="pt-2 border-t border-white/5">
                  <GradientButton type="submit" loading={prefLoading} className="cursor-pointer">
                    Save Preferences
                  </GradientButton>
                </div>
              </form>
            </GlassCard>
          )}

          {/* SECURITY TAB */}
          {activeTab === "security" && (
            <GlassCard className="p-6 border border-white/5 bg-background-950/20">
              <h3 className="text-white font-bold text-sm tracking-wide mb-6">Change Credentials</h3>
              <form onSubmit={handlePasswordSubmit(onUpdatePassword)} className="space-y-5 max-w-md">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Current Password
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input font-medium"
                    {...regPassword("currentPassword")}
                  />
                  {passwordErrors.currentPassword && (
                    <span className="text-rose-500 text-[11px] font-semibold">
                      {passwordErrors.currentPassword.message}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    New Password
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input font-medium"
                    {...regPassword("newPassword")}
                  />
                  {passwordErrors.newPassword && (
                    <span className="text-rose-500 text-[11px] font-semibold">
                      {passwordErrors.newPassword.message}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    className="w-full px-4 py-2.5 rounded-xl text-sm text-white glass-input font-medium"
                    {...regPassword("confirmPassword")}
                  />
                  {passwordErrors.confirmPassword && (
                    <span className="text-rose-500 text-[11px] font-semibold">
                      {passwordErrors.confirmPassword.message}
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-white/5">
                  <GradientButton type="submit" loading={passwordLoading} className="cursor-pointer">
                    Change Password
                  </GradientButton>
                </div>
              </form>
            </GlassCard>
          )}

          {/* DANGER ZONE TAB */}
          {activeTab === "danger" && (
            <GlassCard className="p-6 border border-rose-500/20 bg-rose-950/5">
              <h3 className="text-rose-500 font-bold text-sm tracking-wide mb-2 flex items-center gap-1.5">
                Danger Zone Actions
              </h3>
              <p className="text-slate-400 text-xs mb-6">
                Irreversible account changes. Please exercise extreme caution when deleting.
              </p>

              <div className="p-4 rounded-xl border border-rose-500/10 bg-rose-950/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="leading-tight">
                  <h4 className="text-slate-200 font-bold text-xs tracking-wide">Delete AetherCloud Account</h4>
                  <p className="text-slate-500 text-[10px] font-semibold mt-1">
                    Permanently purges all photo assets, folder collections, and metadata registry.
                  </p>
                </div>
                <GradientButton
                  onClick={onDeleteAccount}
                  loading={deleteLoading}
                  variant="danger"
                  className="cursor-pointer text-xs font-bold py-2 px-4 shadow-rose-950/45 shrink-0"
                >
                  Delete Account
                </GradientButton>
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
}
