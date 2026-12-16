import type { Metadata } from "next";
import { Figtree, Sora } from "next/font/google";
import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sora",
  weight: ["600", "700", "800"],
});

const figtree = Figtree({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Geek-Cater",
  description: "Multi-tenant white-label catering portals for weekday orders and weekend events.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark" className={`${figtree.variable} ${sora.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[var(--canvas)] text-[var(--ink)]">{children}</body>
    </html>
  );
}
