"use client";

import { SessionProvider } from "next-auth/react";
import { ToastProvider } from "@/context/toast-context"; // Pastikan path ini sesuai dengan project kamu

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ToastProvider>
        {children}
      </ToastProvider>
    </SessionProvider>
  );
}