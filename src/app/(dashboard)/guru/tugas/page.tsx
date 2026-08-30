"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BookOpen, Clock, ArrowRight, Search, Filter } from "lucide-react";
import Link from "next/link";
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

export default function GuruTugasList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "pending" | "done">("all");

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/guru/tasks");
      if (!res.ok) throw new Error("Gagal mengambil data");
      const data = await res.json();
      const taskList = Array.isArray(data) ? data : (data.tasks || []);
      setTasks(taskList);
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

  const getTaskStatus = (task: Task) => {
    const pending = (task.submissions || []).filter((s) => s.status === "PENDING").length;
    if (pending > 0) return "pending";
    return "done";
  };

  const filteredTasks = tasks.filter((task) => {
    const matchSearch = (task.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                       (task.subject?.name || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchFilter = filterStatus === "all" || getTaskStatus(task) === filterStatus;
    return matchSearch && matchFilter;
  });

  return (
    <div className="space-y-6 pb-20">
      <div>
        <h2 className="text-2xl font-black text-ink">Daftar Tugas</h2>
        <p className="text-sm text-ink/60">Semua tugas yang pernah Anda buat</p>
      </div>

      {/* Search & Filter */}
      <div className="card-bold space-y-3">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink/40 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari tugas atau mata pelajaran..."
            className="w-full pl-12 pr-4 py-3 bg-white border-2 border-ink rounded-xl focus:outline-none focus:ring-2 focus:ring-cherry focus:border-cherry transition-all text-sm font-bold"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={() => setFilterStatus("all")}
            className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs transition-all ${
              filterStatus === "all" ? "bg-cherry text-white" : "bg-ink/5 text-ink/60"
            }`}
          >
            Semua ({tasks.length})
          </button>
          <button
            onClick={() => setFilterStatus("pending")}
            className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs transition-all ${
              filterStatus === "pending" ? "bg-cherry text-white" : "bg-ink/5 text-ink/60"
            }`}
          >
            Perlu Review ({tasks.filter(t => getTaskStatus(t) === "pending").length})
          </button>
          <button
            onClick={() => setFilterStatus("done")}
            className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs transition-all ${
              filterStatus === "done" ? "bg-cherry text-white" : "bg-ink/5 text-ink/60"
            }`}
          >
            Selesai ({tasks.filter(t => getTaskStatus(t) === "done").length})
          </button>
        </div>
      </div>

      {/* List Tugas */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => <div key={i} className="card-bold h-24 shimmer-bg" />)}
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="card-bold text-center py-10">
            <BookOpen className="w-12 h-12 mx-auto mb-2 text-ink/30" />
            <p className="font-bold text-ink mb-1">Tidak ada tugas ditemukan</p>
            <p className="text-sm text-ink/60">Coba ubah kata kunci atau filter pencarian.</p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const pendingCount = (task.submissions || []).filter((s) => s.status === "PENDING").length;
            const totalSubmissions = task.submissions?.length || 0;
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
                      {pendingCount > 0 && (
                        <span className="px-2 py-0.5 rounded bg-yellow-100 text-yellow-700 text-[10px] font-bold border border-yellow-300">
                          {pendingCount} Menunggu
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-ink text-sm md:text-base leading-tight mb-1">{task.title}</h4>
                    <div className="flex items-center gap-3 text-xs text-ink/60">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Deadline: {getSmartDate(task.deadline)}
                      </span>
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3 h-3" />
                        {totalSubmissions} pengumpulan
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-ink/40 flex-shrink-0" />
                </motion.div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}