import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/context/toast-context";

export const metadata: Metadata = {
  title: "Sistem Remedial",
  description: "Aplikasi manajemen tugas remedial sekolah",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-cream text-ink antialiased">
        <ToastProvider>
          <main className="min-h-screen relative">
            {children}
          </main>
        </ToastProvider>
      </body>
    </html>
  );
}