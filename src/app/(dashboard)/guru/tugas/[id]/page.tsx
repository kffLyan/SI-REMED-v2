"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Loader2, CheckCircle, XCircle, Clock, FileText, ExternalLink, Edit2, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/context/toast-context";
import { ConfirmModal } from "@/components/ui/confirm-modal";

// Helper untuk mencegah crash jika server mengembalikan HTML error
const safeJson = async (res: Response) => {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { error: text || "Terjadi kesalahan pada server" };
  }
};

type Submission = {
  id: string;
  status: string;
  proofUrl: string;
  proofFile?: string;
  notes?: string;
  feedback?: string;
  createdAt: string;
  student: {
    id: string;
    name: string;
    email: string;
    class: { name: string; major: { name: string }; level: { name: string } };
  };
};

type Task = {
  id: string;
  title: string;
  instructions: string;
  deadline: string;
  subject: { name: string };
  targetClass: { name: string; major: { name: string }; level: { name: string } };
  submissions: Submission[];
};

export default function GuruTaskDetail() {
  const params = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const taskId = params.id as string;

  const [task, setTask] = useState<Task | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const [feedbackText, setFeedbackText] = useState("");
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({ title: "", instructions: "", deadline: "" });
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    fetchTask();
  }, [taskId]);

  const fetchTask = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/guru/tasks/${taskId}`);
      const data = await safeJson(res);
      
      if (!res.ok) throw new Error(data.error || "Gagal memuat detail tugas");
      
      setTask(data);
      setEditForm({
        title: data.title,
        instructions: data.instructions,
        deadline: data.deadline ? data.deadline.slice(0, 16) : "",
      });
    } catch (error: any) {
      showToast(error.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async (submissionId: string, status: "APPROVED" | "REJECTED") => {
    setVerifyingId(submissionId);
    try {
      const res = await fetch(`/api/guru/submissions/${submissionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, feedback: feedbackText }),
      });
      const data = await safeJson(res);

      if (!res.ok) throw new Error(data.error || "Gagal memverifikasi");

      showToast(`Tugas berhasil ${status === "APPROVED" ? "disetujui" : "ditolak"}`, "success");
      setFeedbackText("");
      fetchTask();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setVerifyingId(null);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/guru/tasks/${taskId}`, { method: "DELETE" });
      const data = await safeJson(res);
      
      if (!res.ok) throw new Error(data.error || "Gagal menghapus tugas");
      
      showToast("Tugas berhasil dihapus", "success");
      router.push("/guru");
      router.refresh();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsEditing(true);
    try {
      const res = await fetch(`/api/guru/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editForm.title,
          instructions: editForm.instructions,
          deadline: new Date(editForm.deadline).toISOString(),
        }),
      });
      
      // PERBAIKAN: Gunakan safeJson agar tidak crash jika server error
      const data = await safeJson(res);

      if (!res.ok) throw new Error(data.error || "Gagal memperbarui tugas");

      showToast("Tugas berhasil diperbarui!", "success");
      setIsEditModalOpen(false);
      fetchTask();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setIsEditing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-10 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-cherry mx-auto mb-2" />
        <p className="text-ink/50">Memuat detail tugas...</p>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="p-10 text-center">
        <p className="text-cherry font-bold mb-4">Tugas tidak ditemukan atau Anda tidak memiliki akses.</p>
        <Link href="/guru" className="btn-primary inline-flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/guru" className="p-2 rounded-xl border-2 border-ink hover:bg-ink/5 transition-all">
            <ArrowLeft className="w-5 h-5 text-ink" />
          </Link>
          <div>
            <h2 className="text-2xl font-black text-ink">Detail Tugas</h2>
            <p className="text-sm text-ink/60">
              {task.subject.name} • {task.targetClass.level.name} {task.targetClass.major.name} {task.targetClass.name}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsEditModalOpen(true)}
            className="p-2 rounded-xl border-2 border-ink bg-ink/5 text-ink hover:bg-ink/10 transition-all"
            title="Edit Tugas"
          >
            <Edit2 className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setIsDeleteModalOpen(true)}
            className="p-2 rounded-xl border-2 border-cherry bg-cherry/10 text-cherry hover:bg-cherry hover:text-white transition-all"
            title="Hapus Tugas"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="card-bold space-y-3">
        <h3 className="text-xl font-black text-ink">{task.title}</h3>
        <p className="text-sm text-ink/70 whitespace-pre-wrap">{task.instructions}</p>
        <div className="flex items-center gap-2 text-xs font-bold text-ink/60">
          <Clock className="w-4 h-4 text-cherry" />
          Deadline: {new Date(task.deadline).toLocaleString('id-ID')}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-lg font-black text-ink">Pengumpulan Siswa ({task.submissions.length})</h3>

        {task.submissions.length === 0 ? (
          <div className="card-bold text-center py-10 text-ink/50">Belum ada siswa yang mengumpulkan tugas.</div>
        ) : (
          task.submissions.map((sub) => (
            <motion.div key={sub.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card-bold space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-ink">{sub.student.name}</p>
                  <p className="text-xs text-ink/60">{sub.student.class.level.name} {sub.student.class.major.name} {sub.student.class.name}</p>
                </div>
                <span className={`px-2 py-1 rounded text-[10px] font-bold border ${
                  sub.status === "APPROVED" ? "bg-green-100 text-green-700 border-green-300" :
                  sub.status === "REJECTED" ? "bg-red-100 text-red-700 border-red-300" :
                  "bg-yellow-100 text-yellow-700 border-yellow-300"
                }`}>
                  {sub.status === "APPROVED" ? "Disetujui" : sub.status === "REJECTED" ? "Ditolak" : "Menunggu"}
                </span>
              </div>

              <div className="flex items-center gap-2 p-3 bg-ink/5 rounded-xl">
                <FileText className="w-4 h-4 text-cherry" />
                {sub.proofFile ? (
                  <a href={sub.proofUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-cherry font-bold hover:underline flex items-center gap-1">
                    {sub.proofFile} <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <a href={sub.proofUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-cherry font-bold hover:underline flex items-center gap-1">
                    Lihat Bukti <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {sub.notes && (
                <div className="p-3 bg-ink/5 rounded-xl">
                  <p className="text-xs font-bold text-ink/70 mb-1">Catatan Siswa:</p>
                  <p className="text-sm text-ink">{sub.notes}</p>
                </div>
              )}

              {sub.feedback && (
                <div className="p-3 bg-cherry/5 rounded-xl border border-cherry/20">
                  <p className="text-xs font-bold text-cherry mb-1">Feedback Anda:</p>
                  <p className="text-sm text-ink">{sub.feedback}</p>
                </div>
              )}

              {sub.status === "PENDING" && (
                <div className="space-y-2 pt-2 border-t-2 border-ink/10">
                  <input type="text" placeholder="Tulis feedback (opsional)..." className="input-bold" value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} />
                  <div className="flex gap-2">
                    <button onClick={() => handleVerify(sub.id, "APPROVED")} disabled={verifyingId === sub.id} className="flex-1 py-2 rounded-xl bg-green-500 text-white border-2 border-ink font-bold hover:bg-green-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                      {verifyingId === sub.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />} Setujui
                    </button>
                    <button onClick={() => handleVerify(sub.id, "REJECTED")} disabled={verifyingId === sub.id} className="flex-1 py-2 rounded-xl bg-cherry text-white border-2 border-ink font-bold hover:bg-cherry-dark transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                      {verifyingId === sub.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />} Tolak
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          ))
        )}
      </div>

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Hapus Tugas Ini?"
        message={`Tugas "${task.title}" dan semua pengumpulan siswanya akan dihapus secara permanen.`}
        onConfirm={handleDelete}
        onCancel={() => setIsDeleteModalOpen(false)}
        isLoading={isDeleting}
      />

      <AnimatePresence>
        {isEditModalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-ink/50 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4" onClick={() => setIsEditModalOpen(false)}>
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "tween", duration: 0.2, ease: "easeOut" }} onClick={(e) => e.stopPropagation()} className="bg-cream w-full md:max-w-lg md:rounded-2xl rounded-t-3xl border-t-2 md:border-2 border-ink p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-ink">Edit Tugas</h3>
                <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-ink/10 rounded-full"><X className="w-5 h-5" /></button>
              </div>

              <form onSubmit={handleEdit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-ink uppercase">Judul Tugas</label>
                  <input required className="input-bold" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-ink uppercase">Instruksi</label>
                  <textarea required rows={4} className="input-bold resize-none" value={editForm.instructions} onChange={(e) => setEditForm({ ...editForm, instructions: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-ink uppercase">Deadline</label>
                  <input required type="datetime-local" className="input-bold" value={editForm.deadline} onChange={(e) => setEditForm({ ...editForm, deadline: e.target.value })} />
                </div>
                <button type="submit" disabled={isEditing} className="btn-primary w-full mt-4">
                  {isEditing ? <Loader2 className="w-5 h-5 animate-spin" /> : "Simpan Perubahan"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}