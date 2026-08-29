import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET: Ambil semua submissions untuk task tertentu
export async function GET(request: Request) {
  const session = await auth();
  if (session?.user?.role !== "TEACHER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const taskId = searchParams.get("taskId");

  if (!taskId) {
    return NextResponse.json({ error: "taskId wajib diisi" }, { status: 400 });
  }

  // Verifikasi bahwa task ini milik guru yang login
  const task = await prisma.task.findFirst({
    where: { id: taskId, creatorId: session.user.id },
  });

  if (!task) {
    return NextResponse.json({ error: "Task tidak ditemukan" }, { status: 404 });
  }

  // Ambil semua submissions untuk task ini
  const submissions = await prisma.submission.findMany({
    where: { taskId },
    include: {
      student: { select: { id: true, name: true, class: { select: { name: true, major: { select: { name: true } } } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(submissions);
}