import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SessionProvider } from "@/providers/SessionProvider";
import { Toaster } from "@/components/ui/Toast";
import ImageModal from "@/components/ImageModal";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AetherCloud | Premium Cloud Photo Storage",
  description: "Secure, optimized, and beautifully animated personal photo vault cloud SaaS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full scroll-smooth" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} h-full antialiased bg-background-950 text-slate-200`}
        suppressHydrationWarning
      >
        <SessionProvider>
          {children}
          <Toaster />
          <ImageModal />
        </SessionProvider>
      </body>
    </html>
  );
}

