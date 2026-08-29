"use client";

import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, XCircle, X } from "lucide-react";
import { useEffect } from "react";

type ToastProps = {
  message: string;
  type: "success" | "error";
  onClose: () => void;
};

export function CustomToast({ message, type, onClose }: ToastProps) {
  // Otomatis hilang setelah 3 detik
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.9 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className={`fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 z-[100] px-5 py-4 rounded-xl border-2 border-ink shadow-bold flex items-center gap-3 max-w-sm w-[90%] ${
          type === "success" ? "bg-green-500 text-white" : "bg-cherry text-white"
        }`}
      >
        {type === "success" ? (
          <CheckCircle className="w-6 h-6 flex-shrink-0" />
        ) : (
          <XCircle className="w-6 h-6 flex-shrink-0" />
        )}
        
        <p className="font-bold text-sm flex-1 leading-tight">{message}</p>
        
        <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full transition-colors flex-shrink-0">
          <X className="w-4 h-4" />
        </button>
      </motion.div>
    </AnimatePresence>
  );
}