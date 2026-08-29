import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";

const createUserSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter"),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  role: z.enum(["TEACHER", "STUDENT"]),
  classId: z.string().optional(), 
  subjectIds: z.array(z.string()).optional(), // Diubah menjadi array untuk multi-select
});

export async function GET(request: Request) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";

  const users = await prisma.user.findMany({
    where: { 
      role: { not: "ADMIN" },
      // Fitur Search: Cari berdasarkan nama ATAU email
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ]
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, name: true, email: true, role: true,
      class: { select: { id: true, name: true, major: { select: { name: true } } } },
      taughtSubjects: { select: { id: true, name: true } },
      createdAt: true,
    },
  });

  return NextResponse.json(users);
}

export async function POST(request: Request) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const validatedData = createUserSchema.parse(body);

    const existingUser = await prisma.user.findUnique({ where: { email: validatedData.email } });
    if (existingUser) {
      return NextResponse.json({ error: "Email sudah terdaftar" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(validatedData.password, 10);

    if (validatedData.role === "STUDENT") {
      if (!validatedData.classId) throw new Error("Kelas wajib dipilih untuk siswa");
      await prisma.user.create({
        data: {
          name: validatedData.name, email: validatedData.email,
          password: hashedPassword, role: "STUDENT", classId: validatedData.classId,
        },
      });
    } else {
      if (!validatedData.subjectIds || validatedData.subjectIds.length === 0) {
        throw new Error("Minimal 1 mata pelajaran wajib dipilih untuk guru");
      }
      await prisma.user.create({
        data: {
          name: validatedData.name, email: validatedData.email,
          password: hashedPassword, role: "TEACHER",
          taughtSubjects: { connect: validatedData.subjectIds.map(id => ({ id })) }, // Connect multiple subjects
        },
      });
    }

    return NextResponse.json({ message: "User berhasil ditambahkan" }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Data tidak valid", details: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : "Terjadi kesalahan server" }, { status: 500 });
  }
}