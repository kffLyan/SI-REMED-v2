import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createTaskSchema = z.object({
  title: z.string().min(2, "Judul minimal 2 karakter"),
  instructions: z.string().min(10, "Instruksi minimal 10 karakter"),
  deadline: z.string(),
  subjectId: z.string(),
  targetClassId: z.string(),
  targetStudentIds: z.array(z.string()).optional(), // Tambahan baru
});

export async function GET() {
  const session = await auth();
  if (session?.user?.role !== "TEACHER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const tasks = await prisma.task.findMany({
    where: { creatorId: session.user.id },
    include: {
      subject: { select: { name: true } },
      targetClass: { 
        select: { 
          name: true, 
          level: { select: { name: true } }, // PERBAIKAN: Tambahkan level
          major: { select: { name: true } } 
        } 
      },
      submissions: { select: { id: true, status: true } }
    },
    orderBy: { createdAt: "desc" },
  });

  const stats = {
    total: tasks.length,
    active: tasks.filter(t => t.status === "ACTIVE").length,
    pendingReview: tasks.reduce((acc, task) => acc + task.submissions.filter(s => s.status === "PENDING").length, 0),
  };

  return NextResponse.json({ tasks, stats });
}

export async function POST(request: Request) {
  const session = await auth();
  if (session?.user?.role !== "TEACHER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const validatedData = createTaskSchema.parse(body);

    const taskSchema = z.object({
      title: z.string().min(1, "Judul wajib diisi"),
      instructions: z.string().min(1, "Instruksi wajib diisi"),
      // PERBAIKAN: z.coerce.date() otomatis menangani format string dari datetime-local
      deadline: z.coerce.date(), 
      subjectId: z.string().min(1, "Mata pelajaran wajib dipilih"),
      targetClassId: z.string().min(1, "Kelas wajib dipilih"),
      targetStudentIds: z.array(z.string()).min(1, "Pilih minimal 1 siswa"),
    });

    const newTask = await prisma.task.create({
      data: {
        title: validatedData.title,
        instructions: validatedData.instructions,
        deadline: new Date(validatedData.deadline),
        subjectId: validatedData.subjectId,
        targetClassId: validatedData.targetClassId,
        targetStudentIds: validatedData.targetStudentIds || [], // Simpan array ID siswa
        creatorId: session.user.id,
      },
    });

    return NextResponse.json(newTask, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Data tidak valid", details: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Gagal membuat tugas" }, { status: 500 });
  }
}