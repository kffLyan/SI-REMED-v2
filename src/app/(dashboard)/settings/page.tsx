"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { signOut } from "next-auth/react";
import { User, Lock, LogOut, Loader2, Save } from "lucide-react";
import { useToast } from "@/context/toast-context"; // Import hook toast

export default function SettingsPage() {
  const router = useRouter();
  const { showToast } = useToast(); // Panggil hook toast
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const [name, setName] = useState("");
  const [isSavingName, setIsSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await fetch("/api/auth/profile");
      const data = await res.json();
      setProfile(data);
      setName(data.name);
    } catch (error) {
      console.error("Gagal mengambil profil:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingName(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error("Gagal memperbarui nama");
      
      showToast("Nama berhasil diperbarui!", "success");
      router.refresh(); 
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setIsSavingName(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPassword(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal memperbarui password");
      }
      
      showToast("Password berhasil diubah! Silakan login ulang.", "success");
      setCurrentPassword("");
      setNewPassword("");
      
      // Delay logout sedikit agar toast sempat terbaca
      setTimeout(() => {
        signOut({ callbackUrl: "/login" });
      }, 1500);
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setIsSavingPassword(false);
    }
  };

  if (isLoading) return <div className="p-10 text-center text-ink/50">Memuat profil...</div>;

  return (
    <div className="space-y-6 pb-20">
      <div>
        <h2 className="text-2xl font-black text-ink">Pengaturan</h2>
        <p className="text-sm text-ink/60">Kelola profil dan keamanan akun Anda</p>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 10 }} 
        animate={{ opacity: 1, y: 0 }}
        className="card-bold flex items-center gap-4"
      >
        <div className="w-16 h-16 rounded-full bg-cherry border-2 border-ink flex items-center justify-center text-white text-2xl font-black shadow-bold-sm">
          {profile?.name?.charAt(0).toUpperCase()}
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-black text-ink">{profile?.name}</h3>
          <p className="text-xs text-ink/60">{profile?.email}</p>
          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-ink/10 text-[10px] font-bold text-ink uppercase">
            {profile?.role}
          </span>
        </div>
      </motion.div>

      <form onSubmit={handleUpdateName} className="card-bold space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <User className="w-5 h-5 text-cherry" />
          <h3 className="text-lg font-black text-ink">Informasi Dasar</h3>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-bold text-ink uppercase">Nama Lengkap</label>
          <input
            className="input-bold"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <button type="submit" disabled={isSavingName} className="btn-primary w-full">
          {isSavingName ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isSavingName ? "Menyimpan..." : "Simpan Perubahan"}
        </button>
      </form>

      <form onSubmit={handleUpdatePassword} className="card-bold space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Lock className="w-5 h-5 text-cherry" />
          <h3 className="text-lg font-black text-ink">Keamanan</h3>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-bold text-ink uppercase">Password Lama</label>
          <input
            type="password"
            className="input-bold"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-bold text-ink uppercase">Password Baru</label>
          <input
            type="password"
            className="input-bold"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={6}
          />
        </div>
        <button type="submit" disabled={isSavingPassword} className="btn-secondary w-full">
          {isSavingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
          {isSavingPassword ? "Mengubah..." : "Ubah Password"}
        </button>
      </form>

      <button
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="w-full py-4 rounded-xl border-2 border-cherry bg-cherry/5 text-cherry font-black flex items-center justify-center gap-2 hover:bg-cherry hover:text-white transition-all"
      >
        <LogOut className="w-5 h-5" />
        Keluar dari Akun
      </button>
    </div>
  );
}