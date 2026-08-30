"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BookOpen, Clock, CheckCircle, ArrowRight, Inbox, AlertCircle, TrendingUp, Target } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { format } from "date-fns";
import { id } from "date-fns/locale";

type Task = {
  id: string;
  title: string;
  instructions: string;
  deadline: string;
  subject: { name: string };
  targetClass: { name: string; major: { name: string }; level: { name: string } };
  creator: { name: string };
  submissions: { id: string; status: string; feedback?: string }[];
};

export default function SiswaDashboard() {
  const { data: session } = useSession();
  const userName = session?.user?.name || "Siswa";
  
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/siswa/tasks");
      if (!res.ok) throw new Error("Gagal mengambil tugas");
      const data = await res.json();
      setTasks(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Gagal mengambil tugas:", error);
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

  const getStatusInfo = (task: Task) => {
    const subs = task.submissions || [];
    if (subs.length === 0) {
      return { label: "Belum Dikumpul", color: "bg-gray-100 text-gray-600 border-gray-300", icon: Clock };
    }
    const sub = subs[0];
    if (sub.status === "APPROVED") return { label: "Disetujui", color: "bg-green-100 text-green-700 border-green-300", icon: CheckCircle };
    if (sub.status === "REJECTED") return { label: "Perlu Revisi", color: "bg-red-100 text-red-700 border-red-300", icon: AlertCircle };
    return { label: "Menunggu Review", color: "bg-yellow-100 text-yellow-700 border-yellow-300", icon: Clock };
  };

  const belumDikumpul = tasks.filter((t) => (t.submissions || []).length === 0).length;
  const selesai = tasks.filter((t) => (t.submissions || []).some((s) => s.status === "APPROVED")).length;
  const perluRevisi = tasks.filter((t) => (t.submissions || []).some((s) => s.status === "REJECTED")).length;

  return (
    <div className="space-y-6 pb-20">
      {/* Welcome Card - Tanpa Emoji, dengan Nama */}
      <div className="bg-cherry text-white border-2 border-ink rounded-2xl p-6 shadow-[var(--shadow-bold)] animate-slide-up">
        <h2 className="text-2xl md:text-3xl font-black mb-2">Selamat Datang, {userName}!</h2>
        <p className="text-white/90 text-sm md:text-base">Pantau tugas remedial dan status pengumpulanmu di sini.</p>
      </div>

      {/* Statistik Grid */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card-bold flex flex-col items-center justify-center p-4 text-center">
          <BookOpen className="w-6 h-6 text-cherry mb-2" />
          <p className="text-2xl font-black text-ink">{tasks.length}</p>
          <p className="text-[10px] font-bold text-ink/60 uppercase">Total Tugas</p>
        </div>
        <div className="card-bold flex flex-col items-center justify-center p-4 text-center">
          <Clock className="w-6 h-6 text-cherry mb-2" />
          <p className="text-2xl font-black text-ink">{belumDikumpul}</p>
          <p className="text-[10px] font-bold text-ink/60 uppercase">Belum Dikumpul</p>
        </div>
        <div className="card-bold flex flex-col items-center justify-center p-4 text-center">
          <CheckCircle className="w-6 h-6 text-cherry mb-2" />
          <p className="text-2xl font-black text-ink">{selesai}</p>
          <p className="text-[10px] font-bold text-ink/60 uppercase">Selesai</p>
        </div>
      </div>

      {/* Alert Perlu Revisi */}
      {perluRevisi > 0 && (
        <div className="card-bold border-2 border-red-300 bg-red-50">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-red-100 border-2 border-red-300 flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
            <div className="flex-1">
              <p className="font-black text-red-700">Ada {perluRevisi} Tugas Perlu Revisi!</p>
              <p className="text-xs text-red-600">Segera perbaiki dan kumpulkan ulang.</p>
            </div>
          </div>
        </div>
      )}

      {/* Daftar Tugas */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-ink flex items-center gap-2">
            <Target className="w-5 h-5 text-cherry" />
            Daftar Tugas
          </h3>
          <Link href="/siswa/tugas" className="text-xs font-bold text-cherry hover:underline">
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
            <p className="font-bold text-ink mb-1">Tidak Ada Tugas</p>
            <p className="text-sm text-ink/60">Kerja bagus! Saat ini tidak ada tugas remedial.</p>
          </div>
        ) : (
          tasks.slice(0, 5).map((task) => {
            const statusInfo = getStatusInfo(task);
            const StatusIcon = statusInfo.icon;
            return (
              <Link key={task.id} href={`/siswa/tugas/${task.id}`} className="block">
                <motion.div 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="card-bold flex items-center justify-between cursor-pointer"
                >
                  <div className="flex-1 pr-2">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-cherry/10 text-cherry text-[10px] font-black uppercase border border-cherry/20">
                        {task.subject.name}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border flex items-center gap-1 ${statusInfo.color}`}>
                        <StatusIcon className="w-3 h-3" />
                        {statusInfo.label}
                      </span>
                    </div>
                    <h4 className="font-bold text-ink text-sm md:text-base leading-tight mb-1">{task.title}</h4>
                    <p className="text-xs text-ink/60 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> 
                      Deadline: {getSmartDate(task.deadline)}
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-ink/40 ml-2 flex-shrink-0" />
                </motion.div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}