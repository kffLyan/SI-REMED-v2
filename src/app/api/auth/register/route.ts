import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter"),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  role: z.enum(["ADMIN", "TEACHER", "STUDENT"]),
  // Field opsional untuk Siswa/Guru
  studentClass: z.string().optional(),
  major: z.string().optional(),
  graduationYear: z.string().optional(),
  subjectName: z.string().optional(), // Untuk Guru
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validatedData = registerSchema.parse(body);

    // Cek apakah email sudah ada
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email },
    });

    if (existingUser) {
      return NextResponse.json({ error: "Email sudah terdaftar" }, { status: 400 });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(validatedData.password, 10);

    // Buat user baru
    await prisma.user.create({
      data: {
        name: validatedData.name,
        email: validatedData.email,
        password: hashedPassword,
        role: validatedData.role,
        studentClass: validatedData.studentClass,
        major: validatedData.major,
        graduationYear: validatedData.graduationYear,
      },
    });

    // Jika role Guru, buat relasi mata pelajaran (sederhana untuk sekarang)
    if (validatedData.role === "TEACHER" && validatedData.subjectName) {
      await prisma.teacherSubject.create({
        data: {
          teacherId: (await prisma.user.findUnique({ where: { email: validatedData.email } }))!.id,
          subjectName: validatedData.subjectName,
        },
      });
    }

    return NextResponse.json({ message: "Registrasi berhasil" }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Data tidak valid", details: error.issues }, { status: 400 });
    }
    return NextResponse.json({ error: "Terjadi kesalahan server" }, { status: 500 });
  }
}