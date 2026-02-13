import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { WalletProvider } from "@/lib/wallet-context";
import Chatbot from "@/components/Chatbot";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RewardsMarket - Earn Credits, Boost Your Listings",
  description: "A trusted platform to earn credits through sponsored actions and use them to feature your marketplace listings.",
  keywords: ["rewards", "marketplace", "earn credits", "featured listings", "CPA offers"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AuthProvider>
          <WalletProvider>
            {children}
            <Chatbot />
          </WalletProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
