import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (session?.user?.role !== "TEACHER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const teacher = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { 
        taughtSubjects: { 
          select: { id: true, name: true } 
        } 
      },
    });

    return NextResponse.json(teacher?.taughtSubjects || []);
  } catch (error) {
    console.error("Error fetching subjects:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}