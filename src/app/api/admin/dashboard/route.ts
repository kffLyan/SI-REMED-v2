import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const [totalGuru, totalSiswa, totalKelas, totalMapel, totalTugas] = await Promise.all([
      prisma.user.count({ where: { role: "TEACHER" } }),
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.class.count(),
      prisma.subject.count(),
      prisma.task.count(),
    ]);

    // PERBAIKAN: Gunakan findMany + JS Map untuk menghindari error groupBy Prisma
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

    const [approvedCount, pendingCount, rejectedCount] = await Promise.all([
      prisma.submission.count({ where: { status: "APPROVED" } }),
      prisma.submission.count({ where: { status: "PENDING" } }),
      prisma.submission.count({ where: { status: "REJECTED" } }),
    ]);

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

    return NextResponse.json({
      stats: { totalGuru, totalSiswa, totalKelas, totalMapel, totalTugas, approvedCount, pendingCount, rejectedCount },
      distribusi: { perJurusan: siswaPerJurusan },
      recentUsers,
      recentTasks,
    });
  } catch (error) {
    console.error("Error fetching admin dashboard:", error);
    return NextResponse.json({ error: "Gagal memuat dashboard" }, { status: 500 });
  }
}