import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createTaskSchema = z.object({
  title: z.string().min(3, "Judul minimal 3 karakter"),
  instructions: z.string().min(10, "Instruksi terlalu pendek"),
  subjectId: z.string().min(1, "Mata pelajaran wajib dipilih"),
  targetClassId: z.string().min(1, "Kelas target wajib dipilih"), // ✅ Ditambahkan karena wajib di schema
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
    const validatedData = createTaskSchema.parse(body);

    const task = await prisma.task.create({
      data: {
        title: validatedData.title,
        instructions: validatedData.instructions,
        deadline: new Date(validatedData.deadline),
        subjectId: validatedData.subjectId,
        targetClassId: validatedData.targetClassId, // ✅ Sesuai schema
        creatorId: session.user.id, // ✅ Sesuai schema (bukan guruId/teacherId)
        targetStudentIds: validatedData.targetStudentIds,
        status: "ACTIVE",
      },
      include: {
        subject: true,
        targetClass: true, // ✅ Menampilkan info kelas target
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

    const tasks = await prisma.task.findMany({
      where: { 
        creatorId: session.user.id
      },
      include: {
        subject: true,
        targetClass: {
          include: {
            level: true,
            major: true,
          },
        },
        submissions: {
          select: {
            id: true,
            status: true,
          },
        },
        _count: { select: { submissions: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const now = new Date();
    const total = tasks.length;
    const active = tasks.filter((t) => new Date(t.deadline) > now && t.status === "ACTIVE").length;
    let pendingReview = 0;
    let approved = 0;

    tasks.forEach((task) => {
      task.submissions?.forEach((sub) => {
        if (sub.status === "PENDING") pendingReview++;
        if (sub.status === "APPROVED") approved++;
      });
    });

    return NextResponse.json({
      tasks,
      stats: {
        total,
        active,
        pendingReview,
        approved,
      },
    });
  } catch (error) {
    console.error("Error fetching tasks:", error);
    return NextResponse.json({ error: "Gagal mengambil data tugas" }, { status: 500 });
  }
}