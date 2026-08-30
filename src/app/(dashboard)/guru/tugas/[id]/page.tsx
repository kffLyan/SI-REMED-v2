"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
  ArrowLeft, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Loader2,
  FileText,
  ExternalLink,
  MessageSquare
} from "lucide-react";
import Link from "next/link";
import { useToast } from "@/context/toast-context";

interface Submission {
  id: string;
  student: {
    id: string;
    name: string;
    nis: string;
  };
  type: string;
  content: string;
  notes: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  feedback: string | null;
  submittedAt: string;
}

export default function TaskDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const { showToast } = useToast();
  const [task, setTask] = useState<any>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  
  // PERBAIKAN: Gunakan Record<string, string> untuk isolasi feedback per submission
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    if (session?.user?.role !== "TEACHER") {
      router.push("/login");
      return;
    }

    fetchTaskData();
  }, [session, router, params.id]);

  const fetchTaskData = async () => {
    try {
      setLoading(true);
      const [taskRes, submissionsRes] = await Promise.all([
        fetch(`/api/guru/tasks/${params.id}`),
        fetch(`/api/guru/submissions/${params.id}`),
      ]);

      if (!taskRes.ok || !submissionsRes.ok) {
        throw new Error("Gagal mengambil data");
      }

      const taskData = await taskRes.json();
      const submissionsData = await submissionsRes.json();

      setTask(taskData);
      setSubmissions(submissionsData);
    } catch (error) {
      showToast("Gagal memuat data tugas", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (submissionId: string) => {
    if (!confirm("Setujui pengumpulan tugas siswa ini?")) return;

    try {
      setProcessingId(submissionId);
      const res = await fetch(`/api/guru/submissions/${submissionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          status: "APPROVED",
          feedback: null 
        }),
      });

      if (!res.ok) throw new Error("Gagal menyetujui");

      showToast("Pengumpulan disetujui", "success");
      fetchTaskData(); // Refresh data
    } catch (error) {
      showToast("Gagal menyetujui pengumpulan", "error");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (submissionId: string) => {
    // PERBAIKAN: Ambil feedback berdasarkan submission ID
    const feedbackText = feedbacks[submissionId]?.trim() || "";
    
    if (!feedbackText) {
      showToast("Wajib memberikan alasan revisi", "error");
      return;
    }

    if (!confirm("Minta revisi untuk pengumpulan ini?")) return;

    try {
      setProcessingId(submissionId);
      const res = await fetch(`/api/guru/submissions/${submissionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          status: "REJECTED",
          feedback: feedbackText 
        }),
      });

      if (!res.ok) throw new Error("Gagal menolak");

      showToast("Revisi diminta", "success");
      setFeedbacks(prev => ({ ...prev, [submissionId]: "" })); // Clear feedback
      fetchTaskData(); // Refresh data
    } catch (error) {
      showToast("Gagal meminta revisi", "error");
    } finally {
      setProcessingId(null);
    }
  };

  // PERBAIKAN: Handler untuk update feedback per submission
  const handleFeedbackChange = (submissionId: string, value: string) => {
    setFeedbacks(prev => ({ ...prev, [submissionId]: value }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-cherry" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border-2 border-red-300 rounded-xl p-6 text-center">
          <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-red-700 mb-2">Tugas Tidak Ditemukan</h2>
          <Link href="/guru/tugas" className="text-cherry hover:underline">
            ← Kembali ke Daftar Tugas
          </Link>
        </div>
      </div>
    );
  }

  const pendingCount = submissions.filter(s => s.status === "PENDING").length;
  const approvedCount = submissions.filter(s => s.status === "APPROVED").length;
  const rejectedCount = submissions.filter(s => s.status === "REJECTED").length;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <Link 
          href="/guru/tugas" 
          className="inline-flex items-center gap-2 text-ink/60 hover:text-cherry mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </Link>
        
        <h1 className="text-3xl font-black text-ink mb-2">{task.title}</h1>
        <p className="text-ink/60 mb-4">{task.instructions || task.instruction}</p>

        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-2 bg-white border-2 border-ink rounded-xl px-4 py-2">
            <Clock className="w-4 h-4 text-cherry" />
            <span className="font-bold text-ink">
              Deadline: {new Date(task.deadline).toLocaleDateString("id-ID")}
            </span>
          </div>
          <div className="flex items-center gap-2 bg-white border-2 border-ink rounded-xl px-4 py-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <span className="font-bold text-ink">{task.subject.name}</span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mt-6">
          <div className="bg-yellow-50 border-2 border-yellow-400 rounded-xl p-4">
            <p className="text-2xl font-black text-yellow-700">{pendingCount}</p>
            <p className="text-sm font-bold text-yellow-600">Menunggu Review</p>
          </div>
          <div className="bg-green-50 border-2 border-green-400 rounded-xl p-4">
            <p className="text-2xl font-black text-green-700">{approvedCount}</p>
            <p className="text-sm font-bold text-green-600">Disetujui</p>
          </div>
          <div className="bg-red-50 border-2 border-red-400 rounded-xl p-4">
            <p className="text-2xl font-black text-red-700">{rejectedCount}</p>
            <p className="text-sm font-bold text-red-600">Perlu Revisi</p>
          </div>
        </div>
      </div>

      {/* Submissions List */}
      <div className="bg-white border-2 border-ink rounded-2xl p-6">
        <h2 className="text-xl font-black text-ink mb-4">Pengumpulan Siswa</h2>
        
        {submissions.length === 0 ? (
          <div className="text-center py-12 text-ink/40">
            <p className="font-bold">Belum ada pengumpulan</p>
          </div>
        ) : (
          <div className="space-y-4">
            {submissions.map((submission) => (
              <div 
                key={submission.id}
                className="border-2 border-ink/10 rounded-xl p-4 hover:border-ink/30 transition-colors"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-ink text-lg">{submission.student.name}</h3>
                    <p className="text-sm text-ink/60">NIS: {submission.student.nis}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {submission.status === "PENDING" && (
                      <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold">
                        PENDING
                      </span>
                    )}
                    {submission.status === "APPROVED" && (
                      <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        DISETUJUI
                      </span>
                    )}
                    {submission.status === "REJECTED" && (
                      <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        REVISI
                      </span>
                    )}
                  </div>
                </div>

                {/* Submission Content */}
                <div className="bg-cream/50 rounded-lg p-3 mb-3">
                  {submission.type === "URL" ? (
                    <a 
                      href={submission.content} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-cherry hover:underline flex items-center gap-2 text-sm"
                    >
                      <ExternalLink className="w-4 h-4" />
                      {submission.content}
                    </a>
                  ) : submission.type === "TEXT" ? (
                    <p className="text-sm text-ink whitespace-pre-wrap">{submission.content}</p>
                  ) : (
                    <p className="text-sm text-ink/60">File: {submission.content}</p>
                  )}
                </div>

                {submission.notes && (
                  <p className="text-sm text-ink/60 mb-3 italic">Catatan: {submission.notes}</p>
                )}

                {/* Feedback Input - PERBAIKAN: Setiap submission punya feedback sendiri */}
                {submission.status === "PENDING" && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-ink">
                      <MessageSquare className="w-4 h-4" />
                      Feedback untuk Revisi:
                    </div>
                    <textarea
                      value={feedbacks[submission.id] || ""}
                      onChange={(e) => handleFeedbackChange(submission.id, e.target.value)}
                      placeholder="Berikan alasan jika meminta revisi..."
                      className="w-full p-3 border-2 border-ink/20 rounded-lg focus:outline-none focus:border-cherry text-sm"
                      rows={2}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApprove(submission.id)}
                        disabled={processingId === submission.id}
                        className="flex-1 py-2 bg-green-500 text-white rounded-lg font-bold text-sm hover:bg-green-600 disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {processingId === submission.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle className="w-4 h-4" />
                        )}
                        Setujui
                      </button>
                      <button
                        onClick={() => handleReject(submission.id)}
                        disabled={processingId === submission.id}
                        className="flex-1 py-2 bg-red-500 text-white rounded-lg font-bold text-sm hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {processingId === submission.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        Minta Revisi
                      </button>
                    </div>
                  </div>
                )}

                {/* Show existing feedback if rejected */}
                {submission.status === "REJECTED" && submission.feedback && (
                  <div className="bg-red-50 border-2 border-red-200 rounded-lg p-3">
                    <p className="text-sm font-bold text-red-700 mb-1">Feedback Guru:</p>
                    <p className="text-sm text-red-600">{submission.feedback}</p>
                  </div>
                )}

                <p className="text-xs text-ink/40 mt-2">
                  Dikumpulkan: {new Date(submission.submittedAt).toLocaleString("id-ID")}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}