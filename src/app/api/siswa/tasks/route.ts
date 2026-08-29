import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (session?.user?.role !== "STUDENT") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const tasks = await prisma.task.findMany({
      where: {
        targetStudentIds: {
          has: session.user.id,
        },
      },
      include: {
        subject: {
          select: { name: true },
        },
        targetClass: {
          select: {
            name: true,
            level: { select: { name: true } }, // PERBAIKAN: Tambahkan level agar tidak undefined
            major: { select: { name: true } },
          },
        },
        submissions: {
          where: { studentId: session.user.id },
          select: { id: true, status: true, feedback: true },
        },
      },
      orderBy: { deadline: "asc" },
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error("Error fetching student tasks:", error);
    return NextResponse.json({ error: "Gagal memuat tugas" }, { status: 500 });
  }
}