import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (session?.user?.role !== "STUDENT") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        subject: {
          select: { name: true },
        },
        targetClass: {
          select: {
            name: true,
            level: { select: { name: true } }, // PERBAIKAN: Tambahkan level
            major: { select: { name: true } },  // PERBAIKAN: Tambahkan major
          },
        },
        creator: {
          select: { name: true },
        },
        submissions: {
          where: { studentId: session.user.id },
          include: {
            verifier: {
              select: { name: true },
            },
          },
        },
      },
    });

    if (!task) {
      return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });
    }

    // Cek apakah siswa ini memang ditugaskan
    if (!task.targetStudentIds.includes(session.user.id)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses ke tugas ini" }, { status: 403 });
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error("Error fetching student task detail:", error);
    return NextResponse.json({ error: "Gagal memuat detail tugas" }, { status: 500 });
  }
}