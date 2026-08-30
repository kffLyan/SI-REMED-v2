import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const submissionSchema = z.object({
  taskId: z.string().min(1, "Task ID wajib diisi"),
  type: z.enum(["URL", "FILE", "TEXT"], {
    errorMap: () => ({ message: "Tipe pengumpulan tidak valid" }),
  }),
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

    // 1. Ambil data tugas untuk validasi
    const task = await prisma.task.findUnique({
      where: { id: validatedData.taskId },
      select: { 
        targetStudentIds: true, 
        deadline: true,
        status: true 
      }
    });

    if (!task) {
      return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });
    }

    // 2. Validasi IDOR: Apakah siswa ini target dari tugas ini?
    if (!task.targetStudentIds.includes(session.user.id)) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses untuk mengumpulkan tugas ini" }, 
        { status: 403 }
      );
    }

    // 3. Validasi Deadline
    if (new Date() > new Date(task.deadline)) {
      return NextResponse.json(
        { error: "Maaf, batas waktu pengumpulan tugas telah berakhir" }, 
        { status: 400 }
      );
    }

    // 4. Cek apakah sudah pernah submit
    const existingSubmission = await prisma.submission.findFirst({
      where: {
        taskId: validatedData.taskId,
        studentId: session.user.id,
      },
    });

    if (existingSubmission) {
      return NextResponse.json(
        { error: "Anda sudah mengumpulkan tugas ini" }, 
        { status: 400 }
      );
    }

    // 5. Buat submission
    const submission = await prisma.submission.create({
      data: {
        taskId: validatedData.taskId,
        studentId: session.user.id,
        type: validatedData.type,
        content: validatedData.content,
        notes: validatedData.notes || null,
        status: "PENDING",
      },
      include: {
        task: true,
        student: {
          select: {
            id: true,
            name: true,
            nis: true,
          },
        },
      },
    });

    return NextResponse.json(submission, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message }, 
        { status: 400 }
      );
    }
    console.error("Error creating submission:", error);
    return NextResponse.json(
      { error: "Gagal mengumpulkan tugas" }, 
      { status: 500 }
    );
  }
}