"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <motion.div
      // KUNCI UTAMA: key={pathname} memaksa React me-render ulang animasi saat URL berubah
      key={pathname} 
      initial={{ 
        opacity: 0, 
        y: 20, // Mulai dari bawah (lebih natural untuk mobile)
        scale: 0.98, // Sedikit lebih kecil agar ada efek 'pop'
      }}
      animate={{ 
        opacity: 1, 
        y: 0, 
        scale: 1,
      }}
      transition={{
        duration: 0.35,
        ease: [0.22, 1, 0.36, 1], // Expo ease out (sangat smooth)
      }}
      className="w-full"
    >
      {children}
    </motion.div>
  );
}