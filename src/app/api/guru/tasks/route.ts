import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// Schema yang diperketat - targetStudentIds WAJIB dan minimal 1
const createTaskSchema = z.object({
  title: z.string().min(3, "Judul minimal 3 karakter"),
  instruction: z.string().min(10, "Instruksi terlalu pendek"),
  subjectId: z.string().min(1, "Mata pelajaran wajib dipilih"),
  classId: z.string().min(1, "Kelas wajib dipilih"),
  deadline: z.string().refine((date) => new Date(date) > new Date(), {
    message: "Deadline harus di masa depan",
  }),
  targetStudentIds: z.array(z.string()).min(1, "Minimal pilih 1 siswa sebagai target"),
});

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "TEACHER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    
    // Validasi dengan schema yang sudah diperketat
    const validatedData = createTaskSchema.parse(body);

    // Ambil data guru
    const teacher = await prisma.teacher.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });

    if (!teacher) {
      return NextResponse.json({ error: "Guru tidak ditemukan" }, { status: 404 });
    }

    // Buat tugas
    const task = await prisma.task.create({
      data: {
        title: validatedData.title,
        instruction: validatedData.instruction,
        deadline: new Date(validatedData.deadline),
        subjectId: validatedData.subjectId,
        classId: validatedData.classId,
        teacherId: teacher.id,
        targetStudentIds: validatedData.targetStudentIds,
        status: "ACTIVE",
      },
      include: {
        subject: true,
        class: true,
        targetStudents: {
          select: {
            id: true,
            name: true,
            nis: true,
          },
        },
      },
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message }, 
        { status: 400 }
      );
    }
    console.error("Error creating task:", error);
    return NextResponse.json(
      { error: "Gagal membuat tugas" }, 
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "TEACHER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const teacher = await prisma.teacher.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });

    if (!teacher) {
      return NextResponse.json({ error: "Guru tidak ditemukan" }, { status: 404 });
    }

    const tasks = await prisma.task.findMany({
      where: { teacherId: teacher.id },
      include: {
        subject: true,
        class: true,
        _count: {
          select: { submissions: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error("Error fetching tasks:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data tugas" }, 
      { status: 500 }
    );
  }
}