import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const updateSubmissionSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  feedback: z.string().optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (session?.user?.role !== "TEACHER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const validatedData = updateSubmissionSchema.parse(body);

    // Verifikasi submission ada dan milik task guru ini
    const submission = await prisma.submission.findFirst({
      where: { id, task: { creatorId: session.user.id } },
    });

    if (!submission) {
      return NextResponse.json({ error: "Submission tidak ditemukan" }, { status: 404 });
    }

    // Update status dan feedback
    const updatedSubmission = await prisma.submission.update({
      where: { id },
      data: {
        status: validatedData.status,
        feedback: validatedData.feedback,
        verifiedAt: new Date(),
        verifierId: session.user.id,
      },
    });

    return NextResponse.json(updatedSubmission);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Data tidak valid", details: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Gagal memperbarui submission" }, { status: 500 });
  }
}