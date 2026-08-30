"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BookOpen, Clock, CheckCircle, Plus, ArrowRight, Inbox, TrendingUp, AlertCircle } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

type Task = {
  id: string;
  title: string;
  deadline: string;
  createdAt: string;
  subject: { name: string };
  targetClass: { name: string; major: { name: string }; level: { name: string } };
  submissions: { id: string; status: string }[];
};

export default function GuruDashboard() {
  const { data: session } = useSession();
  const userName = session?.user?.name || "Guru";
  
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState({ total: 0, active: 0, pendingReview: 0, approved: 0 });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/guru/tasks");
      if (!res.ok) throw new Error("Gagal memuat tugas");
      const data = await res.json();
      const taskList = Array.isArray(data) ? data : (data.tasks || []);
      const statData = data.stats || { total: taskList.length, active: 0, pendingReview: 0, approved: 0 };
      setTasks(taskList);
      setStats(statData);
    } catch (error) {
      console.error("Gagal mengambil data tugas:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getSmartDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (date.getTime() - now.getTime()) / (1000 * 60 * 60);

    if (diffInHours > 0 && diffInHours < 24) {
      return format(date, "'Hari ini,' HH:mm", { locale: id });
    } else if (diffInHours >= 24 && diffInHours < 48) {
      return format(date, "'Besok,' HH:mm", { locale: id });
    }
    return format(date, "d MMM yyyy, HH:mm", { locale: id });
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Welcome Card - Tanpa Emoji, dengan Nama */}
      <div className="bg-cherry text-white border-2 border-ink rounded-2xl p-6 shadow-[var(--shadow-bold)] animate-slide-up">
        <h2 className="text-2xl md:text-3xl font-black mb-2">Selamat Datang, {userName}!</h2>
        <p className="text-white/90 text-sm md:text-base">Kelola tugas dan verifikasi pengumpulan siswa dari sini.</p>
      </div>

      {/* Statistik Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="card-bold flex flex-col items-center justify-center p-4 text-center">
          <BookOpen className="w-6 h-6 text-cherry mb-2" />
          <p className="text-2xl font-black text-ink">{stats.total}</p>
          <p className="text-[10px] font-bold text-ink/60 uppercase">Total Tugas</p>
        </div>
        <div className="card-bold flex flex-col items-center justify-center p-4 text-center">
          <Clock className="w-6 h-6 text-cherry mb-2" />
          <p className="text-2xl font-black text-ink">{stats.active}</p>
          <p className="text-[10px] font-bold text-ink/60 uppercase">Aktif</p>
        </div>
        <div className="card-bold flex flex-col items-center justify-center p-4 text-center">
          <AlertCircle className="w-6 h-6 text-cherry mb-2" />
          <p className="text-2xl font-black text-ink">{stats.pendingReview}</p>
          <p className="text-[10px] font-bold text-ink/60 uppercase">Perlu Review</p>
        </div>
        <div className="card-bold flex flex-col items-center justify-center p-4 text-center">
          <CheckCircle className="w-6 h-6 text-cherry mb-2" />
          <p className="text-2xl font-black text-ink">{stats.approved}</p>
          <p className="text-[10px] font-bold text-ink/60 uppercase">Disetujui</p>
        </div>
      </div>

      {/* Tugas Terbaru */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-ink flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-cherry" />
            Tugas Terbaru
          </h3>
          <Link href="/guru/tugas" className="text-xs font-bold text-cherry hover:underline">
            Lihat Semua →
          </Link>
        </div>
        
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="card-bold h-24 shimmer-bg" />)}
          </div>
        ) : tasks.length === 0 ? (
          <div className="card-bold text-center py-10">
            <Inbox className="w-12 h-12 mx-auto mb-2 text-ink/30" />
            <p className="font-bold text-ink mb-1">Belum Ada Tugas</p>
            <p className="text-sm text-ink/60 mb-4">Anda belum membuat tugas remedial.</p>
            <Link href="/guru/create" className="btn-primary inline-flex">
              <Plus className="w-4 h-4" /> Buat Tugas Pertama
            </Link>
          </div>
        ) : (
          tasks.slice(0, 5).map((task) => {
            const pendingCount = (task.submissions || []).filter((s) => s.status === "PENDING").length;
            return (
              <Link key={task.id} href={`/guru/tugas/${task.id}`} className="block">
                <motion.div 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="card-bold flex items-center justify-between cursor-pointer"
                >
                  <div className="flex-1 pr-2">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-cherry/10 text-cherry text-[10px] font-black uppercase border border-cherry/20">
                        {task.subject?.name || "Mapel"}
                      </span>
                      <span className="text-[10px] font-bold text-ink/50">
                        {task.targetClass?.level?.name || ""} {task.targetClass?.major?.name || ""} {task.targetClass?.name || ""}
                      </span>
                    </div>
                    <h4 className="font-bold text-ink text-sm md:text-base leading-tight mb-1">{task.title}</h4>
                    <p className="text-xs text-ink/60 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> 
                      Deadline: {getSmartDate(task.deadline)}
                    </p>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2">
                    {pendingCount > 0 && (
                      <span className="px-2 py-1 rounded-full bg-cherry text-white text-[10px] font-bold shadow-[var(--shadow-bold-sm)]">
                        {pendingCount} Baru
                      </span>
                    )}
                    <ArrowRight className="w-5 h-5 text-ink/40" />
                  </div>
                </motion.div>
              </Link>
            );
          })
        )}
      </div>

      {/* Quick Actions */}
      <div className="card-bold">
        <h3 className="text-lg font-black text-ink mb-3">Aksi Cepat</h3>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/guru/create" className="btn-primary w-full justify-center text-sm">
            <Plus className="w-4 h-4" /> Buat Tugas
          </Link>
          <Link href="/guru/tugas" className="btn-secondary w-full justify-center text-sm">
            <BookOpen className="w-4 h-4" /> Lihat Tugas
          </Link>
        </div>
      </div>
    </div>
  );
}