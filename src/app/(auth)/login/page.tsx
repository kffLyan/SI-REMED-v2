"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LogIn, Loader2 } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({}); // Reset errors

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    // Validasi sederhana di sisi client sebelum kirim ke server
    if (!email.includes("@")) {
      setErrors(prev => ({ ...prev, email: "Format email tidak valid" }));
      setIsLoading(false);
      return;
    }

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setErrors({ general: "Email atau password salah." });
      setIsLoading(false);
    } else {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="card-bold p-6 space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-3xl font-black text-ink tracking-tight">
            Masuk <span className="text-cherry">Remed</span>
          </h1>
          <p className="text-sm text-ink/60">Silakan masuk ke akun Anda</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email"
            name="email"
            type="email"
            placeholder="nama@sekolah.sch.id"
            error={errors.email}
            required
          />

          <Input
            label="Password"
            name="password"
            type="password"
            placeholder="••••••••"
            error={errors.password}
            required
          />

          {errors.general && (
            <div className="bg-cherry/10 border-2 border-cherry text-cherry p-3 rounded-xl text-xs font-bold text-center animate-fade-in">
              {errors.general}
            </div>
          )}

          <button type="submit" disabled={isLoading} className="btn-primary w-full mt-2">
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <LogIn className="w-5 h-5" />}
            {isLoading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <div className="text-center text-xs text-ink/60 pt-2">
          <p>Sistem Manajemen Remedial Sekolah</p>
          <p className="mt-1 text-[10px] text-ink/40">Hanya untuk pengguna terotorisasi</p>
        </div>
      </div>
    </motion.div>
  );
}