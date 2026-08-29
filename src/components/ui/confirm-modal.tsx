"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle } from "lucide-react";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function ConfirmModal({ isOpen, title, message, onConfirm, onCancel, isLoading }: ConfirmModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-ink/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
          onClick={onCancel}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-cream w-full max-w-sm rounded-2xl border-2 border-ink p-6 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
          >
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-cherry/10 border-2 border-cherry/20 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-6 h-6 text-cherry" />
              </div>
              <div>
                <h3 className="text-lg font-black text-ink">{title}</h3>
                <p className="text-sm text-ink/70 mt-1 leading-relaxed">{message}</p>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={onCancel}
                disabled={isLoading}
                className="flex-1 py-3 rounded-xl border-2 border-ink font-bold text-ink hover:bg-ink/5 transition-all disabled:opacity-50"
              >
                Batal
              </button>
              <button
                onClick={onConfirm}
                disabled={isLoading}
                className="flex-1 py-3 rounded-xl bg-cherry text-white border-2 border-ink font-bold hover:bg-cherry-dark transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isLoading ? "Memproses..." : "Ya, Hapus"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}