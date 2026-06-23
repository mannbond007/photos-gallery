"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  CloudLightning,
  Shield,
  Zap,
  Layout,
  HardDrive,
  Heart,
  ArrowRight,
  CheckCircle,
  HelpCircle,
  Menu,
  X,
  Compass,
  Trash2,
} from "lucide-react";
import { GradientButton } from "@/components/ui/GradientButton";

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.15 },
    },
  };

  const itemVariants = {
    hidden: { y: 25, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.5, ease: "easeOut" as const } },
  };

  const faqs = [
    {
      q: "What is AetherCloud and is it really free?",
      a: "AetherCloud is a premium personal photo storage platform. Yes, it is 100% free! We utilize the free tiers of MongoDB Atlas and Cloudinary to give you up to 5GB of secure personal storage with zero monthly costs.",
    },
    {
      q: "Are my photos private and secure?",
      a: "Absolutely. We do not expose public asset URLs. All image delivery links are cryptographically signed on the server and expire after a short duration, ensuring only you can access your personal photos.",
    },
    {
      q: "What file formats and sizes are supported?",
      a: "We support standard photo formats: JPG, JPEG, PNG, and WEBP. The maximum file size per photo is 10MB to maintain optimal processing speed and cloud efficiency.",
    },
    {
      q: "How does the soft delete Trash system work?",
      a: "When you delete a photo, it moves to the Trash rather than being permanently removed. You can restore it anytime. Trashed photos are automatically and permanently purged after 30 days.",
    },
  ];

  return (
    <div className="min-h-screen bg-background-950 flex flex-col overflow-x-hidden selection:bg-primary/30 selection:text-white">
      {/* Top Navbar */}
      <header className="fixed top-0 inset-x-0 bg-background-950/60 backdrop-blur-md border-b border-white/5 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
              <CloudLightning className="w-5.5 h-5.5 text-white" />
            </div>
            <span className="text-white font-extrabold tracking-wide text-lg">AetherCloud</span>
          </div>

          {/* Desktop Nav Actions */}
          <div className="hidden md:flex items-center gap-4">
            <Link href="/login" className="text-sm font-semibold text-slate-300 hover:text-white transition-colors">
              Sign In
            </Link>
            <Link href="/register">
              <GradientButton className="cursor-pointer">Get Started Free</GradientButton>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-slate-300 hover:text-white cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Nav */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-20 inset-x-0 bg-background-950 border-b border-white/5 p-6 flex flex-col gap-4 md:hidden"
            >
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="text-center py-3 text-slate-300 hover:text-white font-medium border border-white/5 rounded-xl bg-white/1"
              >
                Sign In
              </Link>
              <Link href="/register" onClick={() => setMobileMenuOpen(false)} className="w-full">
                <GradientButton className="w-full justify-center">Get Started Free</GradientButton>
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Hero Section */}
      <section className="relative pt-36 pb-20 md:pt-48 md:pb-32 px-6 flex flex-col items-center justify-center text-center overflow-hidden">
        {/* Neon Backdrop Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
        <div className="absolute top-1/3 left-1/3 w-[300px] h-[300px] rounded-full bg-accent/5 blur-[100px] pointer-events-none" />

        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="max-w-4xl flex flex-col items-center"
        >
          <motion.div
            variants={itemVariants}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-accent/20 bg-accent/5 text-[11px] font-bold text-accent tracking-widest uppercase mb-6"
          >
            <SparklesIcon className="w-3.5 h-3.5" /> Introducing AetherCloud v1.0
          </motion.div>

          <motion.h1
            variants={itemVariants}
            className="text-white font-extrabold text-4xl sm:text-6xl md:text-7xl tracking-tight leading-[1.08] mb-6 max-w-3xl"
          >
            The premium cloud vault for your{" "}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              memories.
            </span>
          </motion.h1>

          <motion.p
            variants={itemVariants}
            className="text-slate-400 text-base sm:text-xl leading-relaxed max-w-2xl mb-10"
          >
            A secure, private personal photo vault built for details. Drag, drop, group, and
            access your collection dynamically from any device. Zero cost. ₹0 forever.
          </motion.p>

          <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center gap-4">
            <Link href="/register">
              <GradientButton className="px-8 py-3.5 text-base cursor-pointer">
                Create Account <ArrowRight className="w-4 h-4 ml-1" />
              </GradientButton>
            </Link>
            <Link href="/login">
              <GradientButton variant="secondary" className="px-8 py-3.5 text-base cursor-pointer">
                Sign In
              </GradientButton>
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* Features Grid */}
      <section className="py-24 border-t border-white/5 bg-background-900/40 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-white font-bold text-3xl sm:text-4xl tracking-tight mb-4">
              Designed to feel incredibly premium.
            </h2>
            <p className="text-slate-400 text-sm sm:text-base max-w-md mx-auto leading-relaxed">
              Every detail is engineered with glassmorphic visuals, fast animations, and optimized
              delivery layers.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Shield,
                title: "Cryptographically Secure",
                desc: "All asset URLs are signed on-the-fly. No raw files are ever exposed publicly, ensuring absolute privacy.",
              },
              {
                icon: Zap,
                title: "Client-Direct Signed Uploads",
                desc: "Images bypass Next.js servers, uploading directly to Cloudinary. Zero server buffer delay, up to 10MB per file.",
              },
              {
                icon: Layout,
                title: "Virtualized Gallery",
                desc: "Handles thousands of photos easily. Uses viewport row virtualization to maintain peak browser performance.",
              },
              {
                icon: HardDrive,
                title: "Storage Analytics",
                desc: "Displays real-time dashboard metrics of your 5GB storage usage, total counts, and upload categories.",
              },
              {
                icon: Heart,
                title: "Favorites & Collections",
                desc: "Mark your key assets, group them into permanent collections, or arrange them into custom albums.",
              },
              {
                icon: Trash2,
                title: "Soft Delete Trash",
                desc: "Accidentally deleted a photo? Restore it from Trash within 30 days before it is permanently pruned.",
              },
            ].map((f, i) => {
              const Icon = f.icon;
              return (
                <div
                  key={i}
                  className="glass-card rounded-2xl p-6 border border-white/5 bg-background-950/20 hover:border-white/10 hover:bg-white/1 transition-all duration-300 group hover:-translate-y-1"
                >
                  <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-primary group-hover:text-accent mb-4 transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h4 className="text-white font-semibold text-base mb-2 tracking-wide">{f.title}</h4>
                  <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 border-t border-white/5 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-white font-bold text-3xl sm:text-4xl tracking-tight mb-4">
              Simple. Instant. ₹0.
            </h2>
            <p className="text-slate-400 text-sm sm:text-base max-w-sm mx-auto">
              Get set up and cloud-protected in under two minutes.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {[
              {
                step: "01",
                title: "Register Account",
                desc: "Create your secure account. Your dashboard settings and custom preferences are created instantly.",
              },
              {
                step: "02",
                title: "Drag & Drop Upload",
                desc: "Drag photos directly. Watch the uploader sign the payloads, track progress bars, and compile blur placeholders.",
              },
              {
                step: "03",
                title: "Organize & Access",
                desc: "Build collections, sort files, favorite images, and download original files securely from any device.",
              },
            ].map((s, i) => (
              <div key={i} className="flex flex-col relative group">
                <span className="text-5xl font-black bg-gradient-to-r from-primary/20 to-accent/20 bg-clip-text text-transparent group-hover:from-primary/40 group-hover:to-accent/40 transition-all duration-300 mb-3 select-none">
                  {s.step}
                </span>
                <h4 className="text-white font-semibold text-lg mb-2 tracking-wide">{s.title}</h4>
                <p className="text-slate-400 text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-24 border-t border-white/5 bg-background-900/30">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-white font-bold text-3xl sm:text-4xl tracking-tight mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Got questions? We have compiled answers to the most common queries.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {faqs.map((faq, i) => {
              const isOpen = activeFaq === i;
              return (
                <div
                  key={i}
                  className="rounded-2xl border border-white/5 bg-background-950/40 overflow-hidden transition-all duration-300"
                >
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : i)}
                    className="w-full flex items-center justify-between p-5 text-left text-white font-semibold text-sm sm:text-base cursor-pointer hover:bg-white/1 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <HelpCircle
                      className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-300 ${
                        isOpen ? "rotate-180 text-primary" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      >
                        <div className="px-5 pb-5 pt-1 text-slate-400 text-sm leading-relaxed border-t border-white/3 bg-black/10">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="py-24 border-t border-white/5 relative bg-gradient-to-b from-transparent to-background-950">
        <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
          <h2 className="text-white font-extrabold text-3xl sm:text-5xl tracking-tight mb-6">
            Secure your cloud storage today.
          </h2>
          <p className="text-slate-400 text-sm sm:text-base max-w-sm mx-auto mb-8 leading-relaxed">
            Register now to claim your 5GB free private vault and begin organizing your photo library.
          </p>
          <Link href="/register">
            <GradientButton className="px-10 py-4 text-base cursor-pointer hover:scale-101 shadow-2xl">
              Create Free Account <ArrowRight className="w-4 h-4 ml-1.5" />
            </GradientButton>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/5 py-12 px-6 bg-background-950/80">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <CloudLightning className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="text-white font-bold tracking-wide text-sm">AetherCloud</span>
          </div>

          <p className="text-slate-500 text-xs text-center md:text-right">
            &copy; 2026 AetherCloud. Developed under paired programming guidelines. ₹0 Free Tier architecture.
          </p>
        </div>
      </footer>
    </div>
  );
}

// Inline helper icon
function SparklesIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275Z" />
      <path d="m5 3 1 2.5L8.5 6 6 7 5 9.5 4 7 1.5 6 4 5Z" />
      <path d="m19 17 1 2.5 2.5.5-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" />
    </svg>
  );
}
