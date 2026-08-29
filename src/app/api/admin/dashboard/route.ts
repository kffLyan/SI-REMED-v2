import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Statistik utama
    const [totalGuru, totalSiswa, totalKelas, totalMapel, totalTugas] = await Promise.all([
      prisma.user.count({ where: { role: "TEACHER" } }),
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.class.count(),
      prisma.subject.count(),
      prisma.task.count(),
    ]);

    // Distribusi siswa per jurusan
    const siswaPerJurusan = await prisma.class.groupBy({
      by: ["majorId"],
      _count: { students: true },
      include: {
        major: { select: { name: true } },
      },
    });

    // Distribusi siswa per tingkat
    const siswaPerTingkat = await prisma.class.groupBy({
      by: ["levelId"],
      _count: { students: true },
      include: {
        level: { select: { name: true } },
      },
    });

    // 5 user terbaru
    const recentUsers = await prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        class: {
          select: {
            name: true,
            level: { select: { name: true } },
            major: { select: { name: true } },
          },
        },
      },
    });

    // 5 tugas terbaru
    const recentTasks = await prisma.task.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        subject: { select: { name: true } },
        targetClass: {
          select: {
            name: true,
            level: { select: { name: true } },
            major: { select: { name: true } },
          },
        },
        creator: { select: { name: true } },
      },
    });

    // Statistik pengumpulan tugas
    const submissionStats = await prisma.submission.groupBy({
      by: ["status"],
      _count: true,
    });

    const approvedCount = submissionStats.find(s => s.status === "APPROVED")?._count || 0;
    const pendingCount = submissionStats.find(s => s.status === "PENDING")?._count || 0;
    const rejectedCount = submissionStats.find(s => s.status === "REJECTED")?._count || 0;

    return NextResponse.json({
      stats: {
        totalGuru,
        totalSiswa,
        totalKelas,
        totalMapel,
        totalTugas,
        approvedCount,
        pendingCount,
        rejectedCount,
      },
      distribusi: {
        perJurusan: siswaPerJurusan,
        perTingkat: siswaPerTingkat,
      },
      recentUsers,
      recentTasks,
    });
  } catch (error) {
    console.error("Error fetching admin dashboard:", error);
    return NextResponse.json({ error: "Gagal memuat dashboard" }, { status: 500 });
  }
}