import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createTaskSchema = z.object({
  title: z.string().min(3, "Judul minimal 3 karakter"),
  instructions: z.string().min(10, "Instruksi terlalu pendek"),
  subjectId: z.string().min(1, "Mata pelajaran wajib dipilih"),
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

    // PERBAIKAN: Menggunakan 'guru' (sesuai seed data "5 Guru")
    const guru = await prisma.guru.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });

    if (!guru) {
      return NextResponse.json({ error: "Profil guru tidak ditemukan" }, { status: 404 });
    }

    const body = await req.json();
    const validatedData = createTaskSchema.parse(body);

    const task = await prisma.task.create({
      data: {
        title: validatedData.title,
        instructions: validatedData.instructions,
        deadline: new Date(validatedData.deadline),
        subjectId: validatedData.subjectId,
        guruId: guru.id, // PERBAIKAN: Menggunakan guruId
        targetStudentIds: validatedData.targetStudentIds,
        status: "ACTIVE",
      },
      include: {
        subject: true,
      },
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0].message }, { status: 400 });
    }
    console.error("Error creating task:", error);
    return NextResponse.json({ error: "Gagal membuat tugas" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "TEACHER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const guru = await prisma.guru.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });

    if (!guru) {
      return NextResponse.json({ error: "Profil guru tidak ditemukan" }, { status: 404 });
    }

    const tasks = await prisma.task.findMany({
      where: { guruId: guru.id }, // PERBAIKAN: Menggunakan guruId
      include: {
        subject: true,
        _count: { select: { submissions: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error("Error fetching tasks:", error);
    return NextResponse.json({ error: "Gagal mengambil data tugas" }, { status: 500 });
  }
}