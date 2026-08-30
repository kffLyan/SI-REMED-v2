"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession, signIn } from "next-auth/react";
import { useToast } from "@/context/toast-context";
import { LogIn, Mail, Lock, Loader2, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});

  // ✅ 1. REDIRECT OTOMATIS: Mendengarkan perubahan status session secara reaktif
  useEffect(() => {
    if (status === "authenticated" && session?.user?.role) {
      const role = session.user.role;
      if (role === "ADMIN") router.replace("/admin");
      else if (role === "TEACHER") router.replace("/guru");
      else router.replace("/siswa");
    }
  }, [status, session, router]);

  const validateForm = () => {
    const newErrors: { email?: string; password?: string } = {};
    if (!email) newErrors.email = "Email wajib diisi";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = "Format email tidak valid";
    if (!password) newErrors.password = "Password wajib diisi";
    else if (password.length < 6) newErrors.password = "Password minimal 6 karakter";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      // ✅ 2. PERBAIKAN UTAMA: redirect: false agar kita bisa menangani result.error dan result.ok
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false, 
      });

      if (result?.error) {
        // Jika gagal: tampilkan error dan hentikan loading
        showToast("Email atau password salah", "error");
        setErrors({ general: "Email atau password salah" });
        setIsLoading(false);
      } else if (result?.ok) {
        // Jika berhasil: tampilkan toast, JANGAN hentikan loading.
        // Biarkan isLoading tetap true, useEffect di atas akan otomatis 
        // melakukan redirect begitu session ter-update di background.
        showToast("Login berhasil! Mengalihkan...", "success");
      }
    } catch (error) {
      showToast("Terjadi kesalahan pada server", "error");
      setErrors({ general: "Terjadi kesalahan pada server" });
      setIsLoading(false);
    }
  };

  // ✅ 3. TAMPILAN LOADING: Mencegah layar blank saat session awal diperiksa
  if (status === "loading") {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-cherry" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border-2 border-ink rounded-2xl shadow-[var(--shadow-bold)] p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black text-ink mb-2">
            Masuk <span className="text-cherry">Remed</span>
          </h1>
          <p className="text-sm text-ink/60">Silakan masuk ke akun Anda</p>
        </div>

        {errors.general && (
          <div className="mb-4 p-3 bg-red-50 border-2 border-red-300 rounded-xl">
            <p className="text-sm font-bold text-red-700">{errors.general}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-ink uppercase">Email</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink/40 pointer-events-none" />
              <input
                type="email"
                placeholder="nama@sekolah.sch.id"
                className={`w-full pl-12 pr-4 py-3 bg-white border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-cherry focus:border-cherry transition-all text-sm font-bold ${
                  errors.email ? "border-red-400" : "border-ink"
                }`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
              />
            </div>
            {errors.email && <p className="text-xs font-bold text-red-600">{errors.email}</p>}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-ink uppercase">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink/40 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                className={`w-full pl-12 pr-12 py-3 bg-white border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-cherry focus:border-cherry transition-all text-sm font-bold ${
                  errors.password ? "border-red-400" : "border-ink"
                }`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-ink/40 hover:text-ink transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {errors.password && <p className="text-xs font-bold text-red-600">{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-cherry text-white border-2 border-ink rounded-xl font-black text-sm hover:bg-cherry-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-[var(--shadow-bold-sm)]"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                Masuk
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-xs text-ink/60">Sistem Manajemen Remedial Sekolah</p>
          <p className="text-[10px] text-ink/40 mt-1">Hanya untuk pengguna terotorisasi</p>
        </div>
      </div>
    </div>
  );
}