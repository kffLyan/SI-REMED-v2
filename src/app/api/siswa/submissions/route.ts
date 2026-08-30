import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const submissionSchema = z.object({
  taskId: z.string().min(1, "Task ID wajib diisi"),
  proofType: z.enum(["URL", "FILE", "TEXT"], { message: "Tipe pengumpulan tidak valid" }),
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

    // PERBAIKAN: Menggunakan "" (string kosong) alih-alih null untuk memenuhi tipe data string wajib
    const submission = await prisma.submission.create({
      data: {
        taskId: validatedData.taskId,
        studentId: session.user.id,
        proofType: validatedData.proofType,
        proofUrl: validatedData.proofType === "URL" ? validatedData.content : "",
        proofFile: validatedData.proofType === "FILE" ? validatedData.content : "",
        notes: validatedData.notes || "",
        status: "PENDING",
      },
      include: {
        task: { select: { title: true } },
        student: { 
          select: { 
            id: true, 
            name: true,
            nis: true // Jika ini masih error, hapus baris 'nis: true' ini
          } 
        },
      },
    });

    return NextResponse.json(submission, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0].message }, { status: 400 });
    }
    console.error("Error creating submission:", error);
    return NextResponse.json({ error: "Gagal mengumpulkan tugas" }, { status: 500 });
  }
}