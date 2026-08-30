"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Loader2, Users, GraduationCap, Search, Check, Edit2, Trash2 } from "lucide-react";
import { useToast } from "@/context/toast-context";
import { ConfirmModal } from "@/components/ui/confirm-modal";

type User = {
  id: string; name: string; email: string; role: "TEACHER" | "STUDENT";
  class?: { id: string; name: string; major: { name: string }; majorId?: string; levelId?: string; level?: { name: string } };
  taughtSubjects?: { id: string; name: string }[];
};

type LevelData = { id: string; name: string };
type MajorData = { id: string; name: string };
type ClassData = { id: string; name: string; levelId: string; majorId: string };
type SubjectData = { id: string; name: string };

export default function UsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState<"TEACHER" | "STUDENT">("STUDENT");
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [levels, setLevels] = useState<LevelData[]>([]);
  const [majors, setMajors] = useState<MajorData[]>([]);
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [subjects, setSubjects] = useState<SubjectData[]>([]);

  const [formData, setFormData] = useState({ name: "", email: "", password: "", classId: "", majorId: "", levelId: "" });
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [subjectSearch, setSubjectSearch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // TAMBAHAN: State untuk error spesifik dari API (misal: email duplikat)
  const [apiError, setApiError] = useState("");

  const resetForm = () => {
    setFormData({ name: "", email: "", password: "", classId: "", majorId: "", levelId: "" });
    setSelectedSubjectIds([]);
    setSubjectSearch("");
    setIsEditMode(false);
    setEditingUserId(null);
    setApiError("");
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setIsEditMode(true);
    setEditingUserId(user.id);
    setFormData({
      name: user.name,
      email: user.email,
      password: "", // Password dikosongkan saat edit
      classId: user.class?.id || "",
      majorId: user.class?.majorId || "",
      levelId: user.class?.levelId || "",
    });
    setSelectedSubjectIds(user.taughtSubjects?.map(s => s.id) || []);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setTimeout(resetForm, 200); 
  };

  useEffect(() => {
    if (activeTab === "STUDENT") {
      fetchLevels();
      fetchMajorsAndClasses();
    } else {
      fetchSubjects();
    }
  }, [activeTab]);

  const fetchUsers = useCallback(async () => {
    if (!searchQuery) setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/users?search=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      setUsers(data);
    } catch (error) { console.error(error); } 
    finally { if (!searchQuery) setIsLoading(false); }
  }, [searchQuery, activeTab]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const fetchLevels = async () => {
    try {
      const res = await fetch("/api/admin/master?type=level");
      setLevels(await res.json());
    } catch (error) { console.error(error); }
  };

  const fetchMajorsAndClasses = async () => {
    try {
      const [majorsRes, classesRes] = await Promise.all([
        fetch("/api/admin/master?type=major"),
        fetch("/api/admin/master?type=class")
      ]);
      setMajors(await majorsRes.json());
      setClasses(await classesRes.json());
    } catch (error) { console.error(error); }
  };

  const fetchSubjects = async () => {
    try {
      const res = await fetch("/api/admin/master?type=subject");
      setSubjects(await res.json());
    } catch (error) { console.error(error); }
  };

  const handleLevelChange = (levelId: string) => {
    setFormData({ ...formData, levelId, majorId: "", classId: "" });
  };

  const handleMajorChange = (majorId: string) => {
    setFormData({ ...formData, majorId, classId: "" });
  };

  const filteredClasses = classes.filter(c => 
    c.levelId === formData.levelId && c.majorId === formData.majorId
  );
  
  const filteredSubjects = subjects.filter(s => s.name.toLowerCase().includes(subjectSearch.toLowerCase()));
  const filteredUsers = users.filter((u) => u.role === activeTab);

  const toggleSubject = (id: string) => {
    setSelectedSubjectIds(prev => prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]);
  };

  const requestDelete = (id: string, name: string) => setDeleteTarget({ id, name });

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menghapus user");
      }
      showToast(`User ${deleteTarget.name} berhasil dihapus`, "success");
      fetchUsers();
      setDeleteTarget(null);
    } catch (err: any) {
      showToast(err.message, "error");
    } finally { setIsDeleting(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setApiError(""); // Reset error sebelum submit

    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        password: formData.password || undefined, 
        role: activeTab,
        classId: activeTab === "STUDENT" ? formData.classId : undefined,
        subjectIds: activeTab === "TEACHER" ? selectedSubjectIds : undefined,
      };

      const url = isEditMode ? `/api/admin/users/${editingUserId}` : "/api/admin/users";
      const method = isEditMode ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        // PERBAIKAN: Tampilkan pesan error spesifik dari API (misal: "Email sudah digunakan")
        throw new Error(err.error || "Gagal menyimpan user");
      }

      showToast(isEditMode ? "User berhasil diperbarui!" : "User berhasil ditambahkan!", "success");
      closeModal();
      fetchUsers();
    } catch (err: any) {
      // PERBAIKAN: Tampilkan error spesifik di UI modal, bukan hanya toast
      setApiError(err.message);
      showToast(err.message, "error");
    } finally { setIsSubmitting(false); }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-ink">Manajemen Pengguna</h2>
          <p className="text-sm text-ink/60">Kelola akun Guru dan Siswa</p>
        </div>
        <button onClick={openCreateModal} className="btn-primary">
          <Plus className="w-5 h-5" /> Tambah
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink/40 pointer-events-none" />
        <input 
          type="text" 
          placeholder="Cari nama atau email pengguna..." 
          className="w-full pl-12 pr-4 py-3 bg-white border-2 border-ink rounded-xl focus:outline-none focus:ring-2 focus:ring-cherry focus:border-cherry transition-all text-sm font-bold"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="flex gap-2 p-1 bg-ink/5 rounded-xl border-2 border-ink">
        <button onClick={() => setActiveTab("STUDENT")} className={`flex-1 py-2 px-4 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 ${activeTab === "STUDENT" ? "bg-cherry text-white shadow-bold-sm" : "text-ink/60"}`}>
          <GraduationCap className="w-4 h-4" /> Siswa
        </button>
        <button onClick={() => setActiveTab("TEACHER")} className={`flex-1 py-2 px-4 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 ${activeTab === "TEACHER" ? "bg-cherry text-white shadow-bold-sm" : "text-ink/60"}`}>
          <Users className="w-4 h-4" /> Guru
        </button>
      </div>

      <div className="space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="card-bold h-20 shimmer-bg" />)}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="card-bold text-center py-10 text-ink/50">Tidak ada data ditemukan.</div>
        ) : (
          filteredUsers.map((user) => (
            <motion.div 
              key={user.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="card-bold flex items-center justify-between"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-full bg-cream border-2 border-ink flex items-center justify-center font-bold text-ink flex-shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-ink truncate">{user.name}</p>
                  <p className="text-xs text-ink/60 truncate">{user.email}</p>
                  {user.role === "STUDENT" && user.class && (
                    <p className="text-xs font-bold text-cherry mt-0.5">
                      Kelas {user.class.level?.name} {user.class.major.name} {user.class.name}
                    </p>
                  )}
                  {user.role === "TEACHER" && user.taughtSubjects && user.taughtSubjects.length > 0 && (
                    <p className="text-xs font-bold text-cherry mt-0.5">Mapel: {user.taughtSubjects.map(s => s.name).join(", ")}</p>
                  )}
                </div>
              </div>
              
              <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                <button onClick={() => openEditModal(user)} className="p-2 rounded-lg bg-ink/5 text-ink hover:bg-ink/10 transition-all border-2 border-transparent hover:border-ink">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => requestDelete(user.id, user.name)} className="p-2 rounded-lg bg-cherry/10 text-cherry hover:bg-cherry hover:text-white transition-all border-2 border-transparent hover:border-ink">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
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
                <h3 className="text-xl font-black text-ink">{isEditMode ? "Edit" : "Tambah"} {activeTab === "STUDENT" ? "Siswa" : "Guru"}</h3>
                <button onClick={closeModal} className="p-2 hover:bg-ink/10 rounded-full"><X className="w-5 h-5" /></button>
              </div>

              {/* PERBAIKAN: Tampilkan error spesifik dari API di dalam modal */}
              {apiError && (
                <div className="mb-4 p-3 bg-red-50 border-2 border-red-300 rounded-xl">
                  <p className="text-sm font-bold text-red-700">{apiError}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-ink uppercase">Nama Lengkap</label>
                  <input required className="input-bold" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-ink uppercase">Email</label>
                  <input required type="email" className="input-bold" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-ink uppercase">
                    Password {isEditMode ? "(Kosongkan jika tidak ingin mengubah)" : ""}
                  </label>
                  <input
                    type="password"
                    required={!isEditMode} // PERBAIKAN: Hanya wajib saat mode tambah (bukan edit)
                    minLength={6}
                    className="input-bold"
                    value={formData.password} // PERBAIKAN: Terikat ke state formData
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })} // PERBAIKAN: Handler onChange
                    placeholder={isEditMode ? "••••••••" : "Minimal 6 karakter"}
                  />
                </div>

                {activeTab === "STUDENT" && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-ink uppercase">1. Pilih Tingkat</label>
                      <select required className="input-bold" value={formData.levelId} onChange={(e) => handleLevelChange(e.target.value)}>
                        <option value="">-- Pilih Tingkat --</option>
                        {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-ink uppercase">2. Pilih Jurusan</label>
                      <select required disabled={!formData.levelId} className={`input-bold ${!formData.levelId ? "opacity-50 cursor-not-allowed" : ""}`} value={formData.majorId} onChange={(e) => handleMajorChange(e.target.value)}>
                        <option value="">-- Pilih Jurusan --</option>
                        {majors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-ink uppercase">3. Pilih Kelas</label>
                      <select required disabled={!formData.majorId} className={`input-bold ${!formData.majorId ? "opacity-50 cursor-not-allowed" : ""}`} value={formData.classId} onChange={(e) => setFormData({ ...formData, classId: e.target.value })}>
                        <option value="">-- Pilih Kelas --</option>
                        {filteredClasses.map((c) => {
                          const levelName = levels.find(l => l.id === c.levelId)?.name || "";
                          const majorName = majors.find(m => m.id === c.majorId)?.name || "";
                          return (
                            <option key={c.id} value={c.id}>
                              {levelName} {majorName} {c.name}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </>
                )}

                {activeTab === "TEACHER" && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-ink uppercase">Pilih Mata Pelajaran</label>
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink/40 pointer-events-none" />
                      <input 
                        type="text" 
                        placeholder="Cari mapel..." 
                        className="w-full pl-11 pr-4 py-3 bg-white border-2 border-ink rounded-xl focus:outline-none focus:ring-2 focus:ring-cherry focus:border-cherry transition-all text-sm font-bold"
                        value={subjectSearch}
                        onChange={(e) => setSubjectSearch(e.target.value)} 
                      />
                    </div>
                    <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-1">
                      {filteredSubjects.map((subject) => {
                        const isSelected = selectedSubjectIds.includes(subject.id);
                        return (
                          <button key={subject.id} type="button" onClick={() => toggleSubject(subject.id)} className={`px-3 py-2 rounded-lg text-xs font-bold border-2 transition-all flex items-center gap-2 ${isSelected ? "bg-cherry text-white border-ink shadow-bold-sm" : "bg-white text-ink border-ink/20 hover:border-ink"}`}>
                            {isSelected && <Check className="w-3 h-3" />}
                            {subject.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button type="submit" disabled={isSubmitting} className="btn-primary w-full mt-4">
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : (isEditMode ? "Simpan Perubahan" : "Simpan Pengguna")}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Hapus Pengguna?"
        message={`Apakah Anda yakin ingin menghapus akun "${deleteTarget?.name}"? Tindakan ini tidak dapat dibatalkan.`}
        onConfirm={executeDelete}
        onCancel={() => setDeleteTarget(null)}
        isLoading={isDeleting}
      />
    </div>
  );
}