"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Image as ImageIcon,
  FolderOpen,
  Library,
  Heart,
  Trash2,
  Settings,
  LogOut,
  Menu,
  X,
  CloudLightning,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { getFormatSize } from "@/utils/format";

interface AppShellProps {
  children: React.ReactNode;
  userStats: {
    name: string;
    email: string;
    avatar: string;
    storageUsed: number;
    storageLimit: number;
    imageCount: number;
  };
}

export default function AppShell({ children, userStats }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const menuItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Images", href: "/dashboard/images", icon: ImageIcon },
    { name: "Collections", href: "/dashboard/collections", icon: FolderOpen },
    { name: "Albums", href: "/dashboard/albums", icon: Library },
    { name: "Favorites", href: "/dashboard/favorites", icon: Heart },
    { name: "Trash", href: "/dashboard/trash", icon: Trash2 },
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  const handleLogout = async () => {
    await signOut({ callbackUrl: "/login" });
  };

  const percentage = Math.min(
    Math.round((userStats.storageUsed / userStats.storageLimit) * 100),
    100
  );

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-background-950 border-r border-white/5 py-6 px-4">
      {/* Brand */}
      <div className="flex items-center gap-2 px-3 mb-8">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
          <CloudLightning className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-white font-bold tracking-wide text-base">AetherCloud</h1>
          <span className="text-[10px] text-accent font-medium uppercase tracking-widest">Free Tier</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        {menuItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setIsMobileOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? "bg-white/5 text-white shadow-sm border border-white/10"
                  : "text-slate-400 hover:text-white hover:bg-white/3"
              }`}
            >
              <Icon
                className={`w-4 h-4 transition-colors ${
                  isActive ? "text-primary" : "text-slate-400 group-hover:text-white"
                }`}
              />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Storage Indicator */}
      <div className="mt-auto border-t border-white/5 pt-6 px-2 mb-6">
        <div className="flex justify-between text-[11px] text-slate-400 font-semibold mb-2">
          <span>Storage</span>
          <span>{percentage}% Used</span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-white/5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              percentage > 90 ? "bg-rose-500" : percentage > 75 ? "bg-amber-500" : "bg-primary"
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-slate-500 mt-2">
          <span>{getFormatSize(userStats.storageUsed)}</span>
          <span>{getFormatSize(userStats.storageLimit)} Limit</span>
        </div>
      </div>

      {/* User Info & Logout */}
      <div className="flex items-center justify-between border-t border-white/5 pt-4 px-2">
        <div className="flex items-center gap-3 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={userStats.avatar || "https://api.dicebear.com/7.x/initials/svg?seed=AC"}
            alt="Avatar"
            className="w-9 h-9 rounded-xl border border-white/10 object-cover bg-white/5"
          />
          <div className="overflow-hidden leading-tight">
            <p className="text-sm font-semibold text-slate-200 truncate">{userStats.name}</p>
            <p className="text-[11px] text-slate-500 truncate">{userStats.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          title="Logout"
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background-950 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 h-full shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Shell */}
      <div className="flex-1 flex flex-col h-full min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between h-16 border-b border-white/5 bg-background-950/80 backdrop-blur px-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <CloudLightning className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-white font-bold text-base">AetherCloud</h1>
          </div>
          <button
            onClick={() => setIsMobileOpen(true)}
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Menu className="w-6 h-6" />
          </button>
        </header>

        {/* Mobile Sidebar Slide-in */}
        <AnimatePresence>
          {isMobileOpen && (
            <>
              {/* Overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileOpen(false)}
                className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
              />
              {/* Sidebar */}
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", bounce: 0, duration: 0.3 }}
                className="fixed top-0 bottom-0 left-0 z-50 w-64 md:hidden"
              >
                <div className="absolute top-4 right-4 z-[51]">
                  <button
                    onClick={() => setIsMobileOpen(false)}
                    className="p-1 rounded-lg bg-white/5 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <SidebarContent />
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Content Viewport */}
        <main className="flex-1 overflow-y-auto bg-background-900 md:rounded-tl-3xl border-t border-l border-white/0 md:border-white/5 transition-all">
          <div className="p-4 md:p-8 max-w-7xl mx-auto min-h-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
