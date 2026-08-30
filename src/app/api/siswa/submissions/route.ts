import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const submissionSchema = z.object({
  taskId: z.string().min(1, "Task ID wajib diisi"),
  tipe: z.enum(["URL", "FILE", "TEXT"], { message: "Tipe pengumpulan tidak valid" }), // ✅ Perbaiki sintaks Zod enum
  content: z.string().min(1, "Konten wajib diisi"),
  notes: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const validatedData = submissionSchema.parse(body);

    const task = await prisma.task.findUnique({
      where: { id: validatedData.taskId },
      select: { targetStudentIds: true, deadline: true },
    });

    if (!task) {
      return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });
    }

    if (!task.targetStudentIds.includes(session.user.id)) {
      return NextResponse.json({ error: "Anda tidak memiliki akses untuk mengumpulkan tugas ini" }, { status: 403 });
    }

    if (new Date() > new Date(task.deadline)) {
      return NextResponse.json({ error: "Maaf, batas waktu pengumpulan tugas telah berakhir" }, { status: 400 });
    }

    const existingSubmission = await prisma.submission.findFirst({
      where: { taskId: validatedData.taskId, studentId: session.user.id },
    });

    if (existingSubmission) {
      return NextResponse.json({ error: "Anda sudah mengumpulkan tugas ini" }, { status: 400 });
    }

    const submission = await prisma.submission.create({
      data: {
        taskId: validatedData.taskId,
        studentId: session.user.id,
        tipe: validatedData.tipe, // ✅ Sesuaikan dengan field schema (tipe / submissionType)
        content: validatedData.content,
        notes: validatedData.notes || null,
        status: "PENDING",
      },
      include: {
        task: true,
        student: { // ✅ Ambil nis dari relasi student, bukan user
          select: {
            id: true,
            name: true,
            student: { select: { nis: true } } 
          },
        },
      },
    });

    // Flatten data student agar mudah dibaca frontend
    const responseData = {
      ...submission,
      student: {
        id: submission.student.id,
        name: submission.student.name,
        nis: (submission.student as any).student?.nis || "N/A",
      }
    };

    return NextResponse.json(responseData, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0].message }, { status: 400 }); // ✅ Gunakan issues
    }
    console.error("Error creating submission:", error);
    return NextResponse.json({ error: "Gagal mengumpulkan tugas" }, { status: 500 });
  }
}