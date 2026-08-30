import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function RootPage() {
  const session = await auth();

  // DEBUG: Ini akan muncul di Vercel Function Logs jika ada masalah
  console.log("🔍 ROOT PAGE SESSION CHECK:", { 
    hasSession: !!session, 
    role: session?.user?.role,
    userId: session?.user?.id
  });

  if (session?.user?.role === "ADMIN") {
    redirect("/admin");
  } 
  
  if (session?.user?.role === "TEACHER") {
    redirect("/guru");
  } 
  
  if (session?.user?.role === "STUDENT") {
    redirect("/siswa");
  }

  // Jika role tidak dikenali ATAU belum login, lempar ke login
  redirect("/login");
}