"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Loader2, Trash2, BookOpen, GraduationCap, Layers, Hash } from "lucide-react";
import { useToast } from "@/context/toast-context";
import { ConfirmModal } from "@/components/ui/confirm-modal";

type MasterData = {
  id: string;
  name: string;
  level?: { name: string };
  major?: { name: string };
};

export default function MasterDataPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<"level" | "major" | "class" | "subject">("level");
  const [data, setData] = useState<MasterData[]>([]);
  const [levels, setLevels] = useState<MasterData[]>([]);
  const [majors, setMajors] = useState<MasterData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState({ name: "", levelId: "", majorId: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchDataForTab = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/admin/master?type=${activeTab}`);
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }
        const result = await response.json();
        setData(result);
      } catch (error: any) {
        console.error("Gagal mengambil data:", error);
        showToast(error.message || "Gagal memuat data", "error");
      } finally {
        setIsLoading(false);
      }
    };

    fetchDataForTab();
    setFormData({ name: "", levelId: "", majorId: "" });
    
    if (activeTab === "class") {
      fetchLevels();
      fetchMajors();
    }
  }, [activeTab]);

  const fetchLevels = async () => {
    try {
      const res = await fetch("/api/admin/master?type=level");
      setLevels(await res.json());
    } catch (error) { console.error(error); }
  };

  const fetchMajors = async () => {
    try {
      const res = await fetch("/api/admin/master?type=major");
      setMajors(await res.json());
    } catch (error) { console.error(error); }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setTimeout(() => setFormData({ name: "", levelId: "", majorId: "" }), 200);
  };

  const refreshData = async () => {
    try {
      const response = await fetch(`/api/admin/master?type=${activeTab}`);
      setData(await response.json());
    } catch (error) {
      console.error("Gagal refresh data:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admin/master", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeTab,
          name: formData.name,
          levelId: formData.levelId || undefined,
          majorId: formData.majorId || undefined,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Gagal menambah data");
      }

      showToast("Data berhasil ditambahkan!", "success");
      closeModal();
      await refreshData();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const requestDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/admin/master?id=${deleteTarget.id}&type=${activeTab}`, { 
        method: "DELETE" 
      });
      
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Gagal menghapus");
      }
      
      showToast("Data berhasil dihapus", "success");
      await refreshData();
      setDeleteTarget(null);
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const tabs = [
    { id: "level", label: "Tingkat", icon: Hash },
    { id: "major", label: "Jurusan", icon: Layers },
    { id: "class", label: "Kelas", icon: GraduationCap },
    { id: "subject", label: "Mapel", icon: BookOpen },
  ];

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-ink">Master Data</h2>
          <p className="text-sm text-ink/60">Kelola Tingkat, Jurusan, Kelas, dan Mapel</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary">
          <Plus className="w-5 h-5" /> Tambah
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-1 bg-ink/5 rounded-xl border-2 border-ink">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`py-2.5 px-2 rounded-lg font-bold text-xs md:text-sm transition-all flex items-center justify-center gap-2 ${
              activeTab === tab.id ? "bg-cherry text-white shadow-bold-sm" : "text-ink/60 hover:bg-ink/5"
            }`}
          >
            <tab.icon className="w-4 h-4" /> {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="card-bold h-16 shimmer-bg" />)}
          </div>
        ) : data.length === 0 ? (
          <div className="card-bold text-center py-10 text-ink/50">Belum ada data.</div>
        ) : (
          data.map((item) => (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="card-bold flex items-center justify-between"
            >
              <div>
                {/* Logika penggabungan nama kelas lengkap */}
                <p className="font-bold text-ink">
                  {item.level && item.major 
                    ? `${item.level.name} ${item.major.name} ${item.name}` 
                    : item.name}
                </p>
                {item.level && item.major && (
                  <p className="text-xs font-bold text-cherry mt-0.5">
                    Tingkat {item.level.name} • Jurusan {item.major.name}
                  </p>
                )}
              </div>
              <button 
                onClick={() => requestDelete(item.id, item.name)} 
                className="p-2 rounded-lg bg-cherry/10 text-cherry hover:bg-cherry hover:text-white transition-all border-2 border-transparent hover:border-ink"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </motion.div>
          ))
        )}
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-ink/50 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={closeModal}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "tween", duration: 0.2, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="bg-cream w-full md:max-w-md md:rounded-2xl rounded-t-3xl border-t-2 md:border-2 border-ink p-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-ink">Tambah {tabs.find(t => t.id === activeTab)?.label}</h3>
                <button onClick={closeModal} className="p-2 hover:bg-ink/10 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-ink uppercase">Nama</label>
                  <input
                    required
                    className="input-bold"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={
                      activeTab === "level" ? "Contoh: X, XI, XII" :
                      activeTab === "major" ? "Contoh: PPLG, BRP, DKV" :
                      activeTab === "class" ? "Contoh: 1, 2, 3" :
                      "Contoh: Matematika"
                    }
                  />
                </div>

                {activeTab === "class" && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-ink uppercase">1. Pilih Tingkat</label>
                      <select
                        required
                        className="input-bold"
                        value={formData.levelId}
                        onChange={(e) => setFormData({ ...formData, levelId: e.target.value })}
                      >
                        <option value="">-- Pilih Tingkat --</option>
                        {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-ink uppercase">2. Pilih Jurusan</label>
                      <select
                        required
                        className="input-bold"
                        value={formData.majorId}
                        onChange={(e) => setFormData({ ...formData, majorId: e.target.value })}
                      >
                        <option value="">-- Pilih Jurusan --</option>
                        {majors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                  </>
                )}

                <button type="submit" disabled={isSubmitting} className="btn-primary w-full mt-4">
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Simpan Data"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Hapus Data Master?"
        message={`Apakah Anda yakin ingin menghapus "${deleteTarget?.name}"? Tindakan ini tidak dapat dibatalkan.`}
        onConfirm={executeDelete}
        onCancel={() => setDeleteTarget(null)}
        isLoading={isDeleting}
      />
    </div>
  );
}