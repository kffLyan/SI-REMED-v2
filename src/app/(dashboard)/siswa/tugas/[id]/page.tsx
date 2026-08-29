"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Clock, FileText, ExternalLink, Upload, Link2, Send, Check } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/context/toast-context";
import { UploadButton } from "@/lib/uploadthing";

type Task = {
  id: string;
  title: string;
  instructions: string;
  deadline: string;
  subject: { name: string };
  targetClass: { name: string; major: { name: string }; level: { name: string } };
  creator: { name: string };
  submissions: {
    id: string;
    status: string;
    proofUrl: string;
    proofFile?: string;
    notes?: string;
    feedback?: string;
    verifiedAt?: string;
    verifier?: { name: string };
  }[];
};

export default function SiswaTaskDetail() {
  const params = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const taskId = params.id as string;

  const [task, setTask] = useState<Task | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [proofType, setProofType] = useState<"URL" | "FILE">("URL");
  const [proofUrl, setProofUrl] = useState("");
  const [proofFile, setProofFile] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchTask();
  }, [taskId]);

  const fetchTask = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/siswa/tasks/${taskId}`);
      if (!res.ok) throw new Error("Gagal memuat detail tugas");
      const data = await res.json();
      setTask(data);
    } catch (error: any) {
      showToast(error.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (proofType === "FILE" && !proofFile) {
      showToast("Upload file terlebih dahulu", "error");
      return;
    }
    
    if (proofType === "URL" && !proofUrl) {
      showToast("Masukkan link URL", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        taskId,
        proofType,
        proofUrl: proofType === "URL" ? proofUrl : proofFile,
        proofFile: proofType === "FILE" ? proofFile.split('/').pop() : undefined,
        notes,
      };

      const res = await fetch("/api/siswa/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal mengumpulkan tugas");
      }

      showToast("Tugas berhasil dikumpulkan!", "success");
      setProofUrl("");
      setProofFile("");
      setNotes("");
      fetchTask();
    } catch (err: any) {
      showToast(err.message, "error");
    } finally {
      setIsSubmitting(false);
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
        <p className="text-cherry font-bold mb-4">Tugas tidak ditemukan.</p>
        <Link href="/siswa" className="btn-primary inline-flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  const submission = task.submissions[0];
  const isSubmitted = !!submission;
  const canResubmit = submission?.status === "REJECTED";

  return (
    <div className="space-y-6 pb-20">
      <div className="flex items-center gap-3">
        <Link href="/siswa" className="p-2 rounded-xl border-2 border-ink hover:bg-ink/5 transition-all">
          <ArrowLeft className="w-5 h-5 text-ink" />
        </Link>
        <div>
          <h2 className="text-2xl font-black text-ink">Detail Tugas</h2>
          <p className="text-sm text-ink/60">
            {task.subject?.name || "Mapel"} • {task.targetClass?.level?.name || ""} {task.targetClass?.major?.name || ""} {task.targetClass?.name || ""}
          </p>
        </div>
      </div>

      {/* Info Tugas */}
      <div className="card-bold space-y-3">
        <h3 className="text-xl font-black text-ink">{task.title}</h3>
        <p className="text-sm text-ink/70 whitespace-pre-wrap">{task.instructions}</p>
        <div className="flex items-center gap-2 text-xs font-bold text-ink/60">
          <Clock className="w-4 h-4 text-cherry" />
          Deadline: {new Date(task.deadline).toLocaleString('id-ID')}
        </div>
        <div className="text-xs text-ink/60">
          Guru: {task.creator?.name || "Tidak diketahui"}
        </div>
      </div>

      {/* Status Pengumpulan */}
      {isSubmitted && (
        <div className="card-bold space-y-3">
          <h4 className="text-lg font-black text-ink">Status Pengumpulan</h4>
          <div className={`px-3 py-2 rounded-lg border-2 font-bold text-sm ${
            submission.status === "APPROVED" ? "bg-green-100 text-green-700 border-green-300" :
            submission.status === "REJECTED" ? "bg-red-100 text-red-700 border-red-300" :
            "bg-yellow-100 text-yellow-700 border-yellow-300"
          }`}>
            {submission.status === "APPROVED" ? "✓ Disetujui" : submission.status === "REJECTED" ? "✗ Perlu Revisi" : "⏳ Menunggu Review"}
          </div>

          {submission.proofUrl && (
            <div className="flex items-center gap-2 p-3 bg-ink/5 rounded-xl">
              <FileText className="w-4 h-4 text-cherry" />
              <a href={submission.proofUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-cherry font-bold hover:underline flex items-center gap-1">
                {submission.proofFile || "Lihat Bukti"} <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {submission.feedback && (
            <div className="p-3 bg-cherry/5 rounded-xl border border-cherry/20">
              <p className="text-xs font-bold text-cherry mb-1">Feedback dari Guru:</p>
              <p className="text-sm text-ink">{submission.feedback}</p>
              {submission.verifier && (
                <p className="text-xs text-ink/60 mt-1">- {submission.verifier.name}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Form Pengumpulan / Resubmission */}
      {(!isSubmitted || canResubmit) && (
        <div className="card-bold space-y-4">
          <h4 className="text-lg font-black text-ink">
            {canResubmit ? "Kumpulkan Ulang (Revisi)" : "Kumpulkan Tugas"}
          </h4>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-ink uppercase">Tipe Bukti</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setProofType("URL")}
                  className={`py-3 px-4 rounded-xl border-2 font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                    proofType === "URL" ? "bg-cherry text-white border-ink" : "bg-white text-ink border-ink/20 hover:border-ink"
                  }`}
                >
                  <Link2 className="w-4 h-4" /> Link URL
                </button>
                <button
                  type="button"
                  onClick={() => setProofType("FILE")}
                  className={`py-3 px-4 rounded-xl border-2 font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                    proofType === "FILE" ? "bg-cherry text-white border-ink" : "bg-white text-ink border-ink/20 hover:border-ink"
                  }`}
                >
                  <Upload className="w-4 h-4" /> Upload File
                </button>
              </div>
            </div>

            {proofType === "URL" ? (
              <div className="space-y-1">
                <label className="text-xs font-bold text-ink uppercase">Link URL</label>
                <input
                  required
                  type="url"
                  className="input-bold"
                  placeholder="https://drive.google.com/..."
                  value={proofUrl}
                  onChange={(e) => setProofUrl(e.target.value)}
                />
              </div>
            ) : (
              <div className="space-y-1">
                <label className="text-xs font-bold text-ink uppercase">Upload File</label>
                {proofFile ? (
                  <div className="p-4 border-2 border-ink rounded-xl bg-green-50 flex items-center gap-3">
                    <Check className="w-6 h-6 text-green-600" />
                    <div className="flex-1">
                      <p className="font-bold text-ink text-sm">{proofFile.split('/').pop()}</p>
                      <p className="text-xs text-ink/60">File berhasil diupload</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProofFile("")}
                      className="text-xs font-bold text-cherry hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                ) : (
                  <div className="p-6 border-2 border-dashed border-ink/30 rounded-xl text-center">
                    <UploadButton
                      endpoint="document"
                      onUploadBegin={() => setIsUploading(true)}
                      onUploadError={(error) => {
                        showToast(error.message, "error");
                        setIsUploading(false);
                      }}
                      onClientUploadComplete={(res) => {
                        if (res && res[0]) {
                          setProofFile(res[0].url);
                          showToast("File berhasil diupload!", "success");
                        }
                        setIsUploading(false);
                      }}
                      className="ut-button ut-button-primary"
                      content={{
                        button: "Pilih File",
                        ready: "Siap Upload",
                        upload: "Mengupload...",
                        complete: "Upload Selesai",
                      }}
                    />
                    {isUploading && (
                      <div className="mt-3 flex items-center justify-center gap-2 text-sm text-ink/60">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Sedang mengupload...
                      </div>
                    )}
                    <p className="text-xs text-ink/40 mt-2">Maksimal ukuran file: 16MB</p>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-ink uppercase">Catatan (Opsional)</label>
              <textarea
                rows={3}
                className="input-bold resize-none"
                placeholder="Tambahkan catatan untuk guru..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button 
              type="submit" 
              disabled={isSubmitting || (proofType === "FILE" && !proofFile)} 
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              {isSubmitting ? "Mengirim..." : "Kumpulkan Tugas"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}