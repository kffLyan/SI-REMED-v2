import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// Schema untuk validasi edit tugas
const editTaskSchema = z.object({
  title: z.string().min(1, "Judul wajib diisi").optional(),
  instructions: z.string().min(1, "Instruksi wajib diisi").optional(),
  deadline: z.coerce.date().optional(),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (session?.user?.role !== "TEACHER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;

    const task = await prisma.task.findUnique({
      where: { id, creatorId: session.user.id },
      include: {
        subject: { select: { name: true } },
        targetClass: {
          select: {
            name: true,
            level: { select: { name: true } },
            major: { select: { name: true } }
          }
        },
        submissions: {
          include: {
            student: {
              select: {
                id: true, name: true, email: true,
                class: {
                  select: {
                    name: true,
                    level: { select: { name: true } },
                    major: { select: { name: true } }
                  }
                }
              }
            }
          },
          orderBy: { createdAt: "desc" }
        }
      }
    });

    if (!task) {
      return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error("Error fetching task detail:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// PATCH: Edit Tugas
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (session?.user?.role !== "TEACHER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const validatedData = editTaskSchema.parse(body);

    // Cek kepemilikan tugas
    const existingTask = await prisma.task.findUnique({
      where: { id, creatorId: session.user.id }
    });

    if (!existingTask) {
      return NextResponse.json({ error: "Tugas tidak ditemukan atau bukan milik Anda" }, { status: 404 });
    }

    const updatedTask = await prisma.task.update({
      where: { id },
      data: validatedData,
    });

    return NextResponse.json(updatedTask);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Data tidak valid", details: error.issues }, { status: 400 });
    }
    console.error("Error updating task:", error);
    return NextResponse.json({ error: "Gagal memperbarui tugas" }, { status: 500 });
  }
}

// DELETE: Hapus Tugas
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (session?.user?.role !== "TEACHER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;

    // Cek kepemilikan tugas
    const existingTask = await prisma.task.findUnique({
      where: { id, creatorId: session.user.id }
    });

    if (!existingTask) {
      return NextResponse.json({ error: "Tugas tidak ditemukan atau bukan milik Anda" }, { status: 404 });
    }

    // Hapus tugas (Submissions akan terhapus otomatis karena cascade di schema)
    await prisma.task.delete({ where: { id } });

    return NextResponse.json({ message: "Tugas berhasil dihapus" });
  } catch (error) {
    console.error("Error deleting task:", error);
    return NextResponse.json({ error: "Gagal menghapus tugas" }, { status: 500 });
  }
}