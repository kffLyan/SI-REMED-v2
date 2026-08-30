import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Users, GraduationCap, BookOpen, CheckCircle, TrendingUp, UserPlus, FileText, AlertCircle } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import { redirect } from "next/navigation";

export default async function AdminDashboard() {
  const session = await auth();
  
  if (!session?.user) {
    redirect("/login");
  }
  
  if (session.user.role !== "ADMIN") {
    redirect("/login"); // Atau redirect ke halaman yang sesuai
  }
  const userName = session?.user?.name || "Administrator";

  // 1. Statistik Utama
  const [totalGuru, totalSiswa, totalKelas, totalMapel, totalTugas] = await Promise.all([
    prisma.user.count({ where: { role: "TEACHER" } }),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.class.count(),
    prisma.subject.count(),
    prisma.task.count(),
  ]);

  // PERBAIKAN 1: Gunakan findMany + agregasi JS untuk menghindari limitasi groupBy Prisma
  const classes = await prisma.class.findMany({
    select: {
      major: { select: { name: true } },
      _count: { select: { students: true } },
    },
  });

  const jurusanMap = new Map<string, number>();
  for (const cls of classes) {
    const name = cls.major.name;
    jurusanMap.set(name, (jurusanMap.get(name) || 0) + cls._count.students);
  }

  const siswaPerJurusan = Array.from(jurusanMap.entries()).map(([name, count]) => ({
    major: { name },
    _count: { students: count },
  }));

  // PERBAIKAN 2: Gunakan count terpisah agar lebih aman dan cepat daripada groupBy
  const [approvedCount, pendingCount, rejectedCount] = await Promise.all([
    prisma.submission.count({ where: { status: "APPROVED" } }),
    prisma.submission.count({ where: { status: "PENDING" } }),
    prisma.submission.count({ where: { status: "REJECTED" } }),
  ]);
  const totalSubmission = approvedCount + pendingCount + rejectedCount;

  // 3. Data Terbaru
  const recentUsers = await prisma.user.findMany({
    take: 5,
    orderBy: { createdAt: "desc" },
    select: {
      id: true, name: true, email: true, role: true, createdAt: true,
      class: { select: { name: true, level: { select: { name: true } }, major: { select: { name: true } } } },
    },
  });

  const recentTasks = await prisma.task.findMany({
    take: 5,
    orderBy: { createdAt: "desc" },
    select: {
      id: true, title: true, createdAt: true,
      subject: { select: { name: true } },
      targetClass: { select: { name: true, level: { select: { name: true } }, major: { select: { name: true } } } },
      creator: { select: { name: true } },
    },
  });

  const stats = [
    { label: "Total Guru", value: totalGuru, icon: Users, color: "bg-cherry text-white" },
    { label: "Total Siswa", value: totalSiswa, icon: GraduationCap, color: "bg-ink text-cream" },
    { label: "Total Kelas", value: totalKelas, icon: BookOpen, color: "bg-cream text-ink" },
    { label: "Total Mapel", value: totalMapel, icon: BookOpen, color: "bg-cherry-dark text-white" },
  ];

  const maxJurusan = Math.max(...siswaPerJurusan.map((j) => j._count.students), 1);

  return (
    <div className="space-y-6 pb-20">
      {/* Welcome Card */}
      <div className="bg-cherry text-white border-2 border-ink rounded-2xl p-6 shadow-[var(--shadow-bold)] animate-slide-up">
        <h2 className="text-2xl md:text-3xl font-black mb-2">Selamat Datang, {userName}!</h2>
        <p className="text-white/90 text-sm md:text-base">Kelola data sekolah, pengguna, dan pantau aktivitas sistem dari sini.</p>
      </div>

      {/* Statistik Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {stats.map((stat, index) => (
          <div key={stat.label} className="card-bold flex flex-col gap-3 animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
            <div className={`w-10 h-10 rounded-xl ${stat.color} border-2 border-ink flex items-center justify-center shadow-[var(--shadow-bold-sm)]`}>
              <stat.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl md:text-3xl font-black text-ink">{stat.value}</p>
              <p className="text-xs font-bold text-ink/60 uppercase tracking-wider">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Status Pengumpulan Tugas */}
      <div className="card-bold">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-black text-ink flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-cherry" />
            Status Pengumpulan Tugas
          </h3>
          <span className="text-xs font-bold text-ink/60">Total: {totalSubmission}</span>
        </div>
        
        {totalSubmission > 0 ? (
          <>
            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="text-center p-3 bg-green-50 border-2 border-green-300 rounded-xl">
                <p className="text-2xl font-black text-green-700">{approvedCount}</p>
                <p className="text-xs font-bold text-green-600">Disetujui</p>
              </div>
              <div className="text-center p-3 bg-yellow-50 border-2 border-yellow-300 rounded-xl">
                <p className="text-2xl font-black text-yellow-700">{pendingCount}</p>
                <p className="text-xs font-bold text-yellow-600">Menunggu</p>
              </div>
              <div className="text-center p-3 bg-red-50 border-2 border-red-300 rounded-xl">
                <p className="text-2xl font-black text-red-700">{rejectedCount}</p>
                <p className="text-xs font-bold text-red-600">Ditolak</p>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-ink/60 w-20">Disetujui</span>
                <div className="flex-1 h-3 bg-ink/5 rounded-full overflow-hidden border border-ink/10">
                  <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${(approvedCount / totalSubmission) * 100}%` }} />
                </div>
                <span className="text-xs font-bold text-ink w-10 text-right">{Math.round((approvedCount / totalSubmission) * 100)}%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-ink/60 w-20">Menunggu</span>
                <div className="flex-1 h-3 bg-ink/5 rounded-full overflow-hidden border border-ink/10">
                  <div className="h-full bg-yellow-500 rounded-full transition-all" style={{ width: `${(pendingCount / totalSubmission) * 100}%` }} />
                </div>
                <span className="text-xs font-bold text-ink w-10 text-right">{Math.round((pendingCount / totalSubmission) * 100)}%</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-ink/60 w-20">Ditolak</span>
                <div className="flex-1 h-3 bg-ink/5 rounded-full overflow-hidden border border-ink/10">
                  <div className="h-full bg-red-500 rounded-full transition-all" style={{ width: `${(rejectedCount / totalSubmission) * 100}%` }} />
                </div>
                <span className="text-xs font-bold text-ink w-10 text-right">{Math.round((rejectedCount / totalSubmission) * 100)}%</span>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-6 text-ink/50">
            <FileText className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p className="text-sm font-bold">Belum ada pengumpulan tugas</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Distribusi Siswa per Jurusan */}
        <div className="card-bold">
          <h3 className="text-lg font-black text-ink mb-4 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-cherry" />
            Distribusi Siswa per Jurusan
          </h3>
          
          {siswaPerJurusan.length > 0 ? (
            <div className="space-y-3">
              {siswaPerJurusan.map((jurusan) => {
                const percentage = totalSiswa > 0 ? (jurusan._count.students / totalSiswa) * 100 : 0;
                const barWidth = (jurusan._count.students / maxJurusan) * 100;
                return (
                  <div key={jurusan.major.name}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold text-ink">{jurusan.major.name}</span>
                      <span className="text-xs font-bold text-ink/60">{jurusan._count.students} siswa ({percentage.toFixed(0)}%)</span>
                    </div>
                    <div className="h-4 bg-ink/5 rounded-full overflow-hidden border border-ink/10">
                      <div 
                        className="h-full bg-cherry rounded-full transition-all duration-500"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-6 text-ink/50">
              <p className="text-sm font-bold">Belum ada data siswa</p>
            </div>
          )}
        </div>

        {/* Aktivitas Terbaru - User */}
        <div className="card-bold">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-black text-ink flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-cherry" />
              User Terbaru
            </h3>
            <Link href="/admin/users" className="text-xs font-bold text-cherry hover:underline">
              Lihat Semua →
            </Link>
          </div>
          
          <div className="space-y-2">
            {recentUsers.length > 0 ? recentUsers.map((user) => (
              <div key={user.id} className="flex items-center gap-3 p-2 bg-ink/5 rounded-lg">
                <div className="w-8 h-8 rounded-full bg-cherry border-2 border-ink flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-ink truncate">{user.name}</p>
                  <p className="text-xs text-ink/60 truncate">
                    {user.role === "STUDENT" && user.class 
                      ? `${user.class.level?.name} ${user.class.major.name} ${user.class.name}`
                      : user.role}
                  </p>
                </div>
                <span className="text-[10px] text-ink/40 whitespace-nowrap">
                  {format(new Date(user.createdAt), "dd MMM", { locale: id })}
                </span>
              </div>
            )) : (
              <div className="text-center py-6 text-ink/50">
                <p className="text-sm font-bold">Belum ada user</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tugas Terbaru */}
      <div className="card-bold">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-black text-ink flex items-center gap-2">
            <FileText className="w-5 h-5 text-cherry" />
            Tugas Terbaru
          </h3>
          <Link href="/admin/master" className="text-xs font-bold text-cherry hover:underline">
            Kelola Mapel →
          </Link>
        </div>
        
        <div className="space-y-2">
          {recentTasks.length > 0 ? recentTasks.map((task) => (
            <div key={task.id} className="flex items-center gap-3 p-3 bg-ink/5 rounded-lg border border-ink/10">
              <div className="w-10 h-10 rounded-lg bg-cherry/10 border-2 border-cherry/20 flex items-center justify-center flex-shrink-0">
                <FileText className="w-5 h-5 text-cherry" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-ink truncate">{task.title}</p>
                <p className="text-xs text-ink/60">
                  {task.subject.name} • {task.targetClass.level.name} {task.targetClass.major.name} {task.targetClass.name}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-xs font-bold text-ink">{task.creator.name}</p>
                <p className="text-[10px] text-ink/40">
                  {format(new Date(task.createdAt), "dd MMM yyyy", { locale: id })}
                </p>
              </div>
            </div>
          )) : (
            <div className="text-center py-6 text-ink/50">
              <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-bold">Belum ada tugas yang dibuat</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card-bold">
        <h3 className="text-lg font-black text-ink mb-4">Aksi Cepat</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Link href="/admin/users" className="btn-primary w-full justify-center text-sm">
            <UserPlus className="w-4 h-4" /> Tambah User
          </Link>
          <Link href="/admin/master" className="btn-secondary w-full justify-center text-sm">
            <BookOpen className="w-4 h-4" /> Master Data
          </Link>
          <Link href="/settings" className="btn-secondary w-full justify-center text-sm">
            <Users className="w-4 h-4" /> Pengaturan
          </Link>
          <Link href="/admin/users" className="btn-secondary w-full justify-center text-sm">
            <GraduationCap className="w-4 h-4" /> Lihat Siswa
          </Link>
        </div>
      </div>
    </div>
  );
}