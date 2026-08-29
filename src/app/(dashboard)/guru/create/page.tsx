"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Check, Users } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/context/toast-context";

export default function CreateTaskPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [subjects, setSubjects] = useState<any[]>([]);
  const [levels, setLevels] = useState<any[]>([]);
  const [majors, setMajors] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    instructions: "",
    deadline: "",
    subjectId: "",
    targetClassId: "",
    levelId: "",
    majorId: "",
  });

  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  useEffect(() => {
    fetchMasterData();
  }, []);

  const fetchMasterData = async () => {
    try {
      const [subjectsRes, levelsRes, majorsRes, classesRes] = await Promise.all([
        fetch("/api/guru/subjects"),
        fetch("/api/admin/master?type=level"),
        fetch("/api/admin/master?type=major"),
        fetch("/api/admin/master?type=class"),
      ]);

      // PERBAIKAN: Cek apakah respons OK sebelum memanggil .json()
      if (!subjectsRes.ok) {
        const errorText = await subjectsRes.text();
        console.error("Subjects API Error:", errorText);
        throw new Error("Gagal memuat data mapel. Pastikan Anda sudah login sebagai Guru.");
      }

      setSubjects(await subjectsRes.json());
      setLevels(await levelsRes.json());
      setMajors(await majorsRes.json());
      setClasses(await classesRes.json());
    } catch (error: any) {
      console.error("Gagal memuat data master:", error);
      showToast(error.message || "Gagal memuat data", "error");
    }
  };

  useEffect(() => {
    if (formData.targetClassId) {
      fetchStudents(formData.targetClassId);
    } else {
      setStudents([]);
      setSelectedStudentIds([]);
    }
  }, [formData.targetClassId]);

  const fetchStudents = async (classId: string) => {
    setIsLoadingStudents(true);
    try {
      const res = await fetch(`/api/guru/students?classId=${classId}`);
      if (!res.ok) throw new Error("Gagal memuat daftar siswa");
      
      const data = await res.json();
      setStudents(data);
      // Auto select all saat kelas diganti
      setSelectedStudentIds(data.map((s: any) => s.id));
    } catch (error) {
      console.error("Gagal memuat siswa:", error);
      showToast("Gagal memuat daftar siswa", "error");
    } finally {
      setIsLoadingStudents(false);
    }
  };

  const handleLevelChange = (levelId: string) => {
    setFormData({ ...formData, levelId, majorId: "", targetClassId: "" });
  };

  const handleMajorChange = (majorId: string) => {
    setFormData({ ...formData, majorId, targetClassId: "" });
  };

  const filteredClasses = classes.filter(
    (c) => c.levelId === formData.levelId && c.majorId === formData.majorId
  );

  const toggleStudent = (studentId: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const toggleAllStudents = () => {
    if (selectedStudentIds.length === students.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(students.map((s) => s.id));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedStudentIds.length === 0) {
      showToast("Pilih minimal 1 siswa", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        title: formData.title,
        instructions: formData.instructions,
        deadline: new Date(formData.deadline).toISOString(), // Format ISO yang valid
        subjectId: formData.subjectId,
        targetClassId: formData.targetClassId,
        targetStudentIds: selectedStudentIds,
      };

      const res = await fetch("/api/guru/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.details ? err.details.join(", ") : (err.error || "Gagal membuat tugas"));
      }

      showToast("Tugas berhasil dipublikasikan!", "success");
      router.push("/guru");
      router.refresh();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center gap-3">
        <Link href="/guru" className="p-2 rounded-xl border-2 border-ink hover:bg-ink/5 transition-all">
          <ArrowLeft className="w-5 h-5 text-ink" />
        </Link>
        <div>
          <h2 className="text-2xl font-black text-ink">Buat Tugas Baru</h2>
          <p className="text-sm text-ink/60">Publikasikan tugas remedial ke siswa</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card-bold space-y-6">
        <div className="space-y-1">
          <label className="text-xs font-bold text-ink uppercase">Judul Tugas</label>
          <input
            required
            className="input-bold"
            placeholder="Contoh: Latihan Soal Integral Bab 3"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold text-ink uppercase">Instruksi Pengerjaan</label>
          <textarea
            required
            rows={4}
            className="input-bold resize-none"
            placeholder="Jelaskan detail pengerjaan, format pengumpulan, dll..."
            value={formData.instructions}
            onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-ink uppercase">Mata Pelajaran</label>
            <select
              required
              className="input-bold"
              value={formData.subjectId}
              onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
            >
              <option value="">-- Pilih Mapel yang Anda Ampu --</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-ink uppercase">Deadline</label>
            <input
              required
              type="datetime-local"
              className="input-bold"
              value={formData.deadline}
              onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-ink uppercase">1. Tingkat</label>
            <select
              required
              className="input-bold"
              value={formData.levelId}
              onChange={(e) => handleLevelChange(e.target.value)}
            >
              <option value="">-- Pilih Tingkat --</option>
              {levels.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-ink uppercase">2. Jurusan</label>
            <select
              required
              disabled={!formData.levelId}
              className={`input-bold ${!formData.levelId ? "opacity-50 cursor-not-allowed" : ""}`}
              value={formData.majorId}
              onChange={(e) => handleMajorChange(e.target.value)}
            >
              <option value="">-- Pilih Jurusan --</option>
              {majors.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-ink uppercase">3. Kelas</label>
            <select
              required
              disabled={!formData.majorId}
              className={`input-bold ${!formData.majorId ? "opacity-50 cursor-not-allowed" : ""}`}
              value={formData.targetClassId}
              onChange={(e) => setFormData({ ...formData, targetClassId: e.target.value })}
            >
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
        </div>

        {formData.targetClassId && (
          <div className="space-y-2 pt-4 border-t-2 border-ink/10">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-ink uppercase flex items-center gap-2">
                <Users className="w-4 h-4" /> 
                Pilih Siswa Penerima ({selectedStudentIds.length} / {students.length})
              </label>
              <button
                type="button"
                onClick={toggleAllStudents}
                className="text-xs font-bold text-cherry hover:underline"
              >
                {selectedStudentIds.length === students.length ? "Batal Pilih Semua" : "Pilih Semua"}
              </button>
            </div>

            {isLoadingStudents ? (
              <div className="p-4 text-center text-sm text-ink/50">Memuat daftar siswa...</div>
            ) : students.length === 0 ? (
              <div className="p-4 text-center text-sm text-cherry font-bold">
                Tidak ada siswa di kelas ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-60 overflow-y-auto p-2 bg-ink/5 rounded-xl border-2 border-ink/10">
                {students.map((student) => {
                  const isSelected = selectedStudentIds.includes(student.id);
                  return (
                    <button
                      key={student.id}
                      type="button"
                      onClick={() => toggleStudent(student.id)}
                      className={`flex items-center gap-2 p-3 rounded-lg border-2 text-left transition-all ${
                        isSelected 
                          ? "bg-cherry text-white border-ink shadow-bold-sm" 
                          : "bg-white text-ink border-ink/20 hover:border-ink"
                      }`}
                    >
                      <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                        isSelected ? "bg-white border-white" : "border-ink/40"
                      }`}>
                        {isSelected && <Check className="w-3 h-3 text-cherry" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{student.name}</p>
                        <p className={`text-[10px] truncate ${isSelected ? "text-white/80" : "text-ink/50"}`}>
                          {student.email}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <button 
          type="submit" 
          disabled={isSubmitting || !formData.targetClassId} 
          className="btn-primary w-full mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Publikasikan Tugas"}
        </button>
      </form>
    </div>
  );
}