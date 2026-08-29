import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const masterSchema = z.object({
  type: z.enum(["level", "major", "class", "subject"]),
  name: z.string().min(1, "Nama minimal 1 karakter"),
  levelId: z.string().optional(),
  majorId: z.string().optional(),
});

export async function GET(request: Request) {
  const session = await auth();
  
  // Izinkan ADMIN dan TEACHER untuk membaca master data
  if (session?.user?.role !== "ADMIN" && session?.user?.role !== "TEACHER") {
    return NextResponse.json({ error: "Unauthorized - Anda harus login sebagai Admin atau Guru" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") as "level" | "major" | "class" | "subject";

  if (!type || !["level", "major", "class", "subject"].includes(type)) {
    return NextResponse.json({ error: "Tipe tidak valid. Gunakan: level, major, class, atau subject" }, { status: 400 });
  }

  try {
    let data;
    if (type === "level") {
      data = await prisma.level.findMany({ orderBy: { name: "asc" } });
    } else if (type === "major") {
      data = await prisma.major.findMany({ orderBy: { name: "asc" } });
    } else if (type === "class") {
      data = await prisma.class.findMany({ 
        orderBy: { name: "asc" },
        select: { 
          id: true, 
          name: true, 
          levelId: true,
          majorId: true, 
          level: { select: { name: true } },
          major: { select: { name: true } } 
        } 
      });
    } else {
      data = await prisma.subject.findMany({ orderBy: { name: "asc" } });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error(`Error fetching ${type}:`, error);
    return NextResponse.json({ error: "Gagal mengambil data dari database" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized - Hanya Admin yang bisa menambah data" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const validatedData = masterSchema.parse(body);

    let newData;
    if (validatedData.type === "level") {
      newData = await prisma.level.create({ data: { name: validatedData.name } });
    } else if (validatedData.type === "major") {
      newData = await prisma.major.create({ data: { name: validatedData.name } });
    } else if (validatedData.type === "class") {
      if (!validatedData.levelId || !validatedData.majorId) 
        throw new Error("Tingkat dan Jurusan wajib dipilih");
      newData = await prisma.class.create({ 
        data: { 
          name: validatedData.name, 
          levelId: validatedData.levelId,
          majorId: validatedData.majorId 
        } 
      });
    } else {
      newData = await prisma.subject.create({ data: { name: validatedData.name } });
    }

    return NextResponse.json(newData, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Data tidak valid", details: error.issues }, { status: 400 });
    }
    console.error("Error creating master data:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Gagal menyimpan data" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const type = searchParams.get("type") as "level" | "major" | "class" | "subject";

  if (!id || !type) {
    return NextResponse.json({ error: "ID dan Tipe wajib diisi" }, { status: 400 });
  }

  try {
    if (type === "level") await prisma.level.delete({ where: { id } });
    else if (type === "major") await prisma.major.delete({ where: { id } });
    else if (type === "class") await prisma.class.delete({ where: { id } });
    else await prisma.subject.delete({ where: { id } });
    return NextResponse.json({ message: "Berhasil dihapus" });
  } catch (error) {
    console.error("Error deleting master data:", error);
    return NextResponse.json({ error: "Gagal menghapus. Mungkin data sedang digunakan." }, { status: 500 });
  }
}