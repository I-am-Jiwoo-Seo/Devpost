import { CivicAuthProvider } from "@civic/auth/nextjs";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Altermind",
    template: "%s | Altermind",
  },
  description:
    "Altermind is an AI project operations dashboard for chat-based teams, focused on grounded detection, approval checkpoints, and execution support.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full font-sans text-foreground"
      >
        <CivicAuthProvider>{children}</CivicAuthProvider>
      </body>
    </html>
  );
}

