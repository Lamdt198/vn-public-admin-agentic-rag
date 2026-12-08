import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Trợ lý Hỏi đáp Thủ tục Hành chính — Lĩnh vực Hộ tịch",
  description:
    "Hệ thống hỏi đáp thủ tục hành chính lĩnh vực Hộ tịch ứng dụng Agentic RAG giúp giảm ảo giác, có kiểm chứng trích dẫn văn bản quy phạm pháp luật.",
  icons: {
    icon: "/emblem.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="min-h-screen bg-[var(--color-surface-canvas)] text-[var(--color-text-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
