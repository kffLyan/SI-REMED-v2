"use client";

import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="card-bold flex flex-col items-center justify-center py-12 px-6 text-center"
    >
      <div className="w-16 h-16 rounded-full bg-cream border-2 border-ink flex items-center justify-center mb-4 shadow-bold-sm">
        <Icon className="w-8 h-8 text-cherry" />
      </div>
      <h3 className="text-lg font-black text-ink mb-1">{title}</h3>
      <p className="text-sm text-ink/60 max-w-xs">{description}</p>
    </motion.div>
  );
}