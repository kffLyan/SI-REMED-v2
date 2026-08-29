import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const submitSchema = z.object({
  taskId: z.string(),
  proofType: z.enum(["URL", "FILE"]),
  proofUrl: z.string().min(1, "Bukti wajib diisi"),
  proofFile: z.string().optional(),
  notes: z.string().optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (session?.user?.role !== "STUDENT") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const validatedData = submitSchema.parse(body);

    // Cek apakah sudah pernah submit
    const existing = await prisma.submission.findUnique({
      where: {
        taskId_studentId: {
          taskId: validatedData.taskId,
          studentId: session.user.id,
        },
      },
    });

    // PERBAIKAN: Jika sudah ada submission dengan status REJECTED, izinkan update (resubmit)
    if (existing) {
      if (existing.status === "REJECTED") {
        // Update submission yang ada dengan data baru, kembalikan status ke PENDING
        const updatedSubmission = await prisma.submission.update({
          where: { id: existing.id },
          data: {
            proofType: validatedData.proofType,
            proofUrl: validatedData.proofUrl,
            proofFile: validatedData.proofFile,
            notes: validatedData.notes,
            status: "PENDING", // Reset status ke PENDING
            feedback: null, // Hapus feedback lama
            verifiedAt: null, // Reset waktu verifikasi
          },
        });
        return NextResponse.json(updatedSubmission, { status: 200 });
      } else {
        // Jika statusnya PENDING atau APPROVED, tolak resubmission
        return NextResponse.json(
          { error: "Anda sudah mengumpulkan tugas ini" },
          { status: 400 }
        );
      }
    }

    // Jika belum pernah submit, buat submission baru
    const submission = await prisma.submission.create({
      data: {
        taskId: validatedData.taskId,
        studentId: session.user.id,
        proofType: validatedData.proofType,
        proofUrl: validatedData.proofUrl,
        proofFile: validatedData.proofFile,
        notes: validatedData.notes,
      },
    });

    return NextResponse.json(submission, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Data tidak valid", details: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Gagal mengumpulkan tugas" }, { status: 500 });
  }
}