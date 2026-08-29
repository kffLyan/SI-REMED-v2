import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const session = await auth();

  // Jika belum login, lempar ke login
  if (!session?.user) {
    redirect("/login");
  }

  // Arahkan berdasarkan role
  const role = session.user.role;
  if (role === "ADMIN") {
    redirect("/admin");
  } else if (role === "TEACHER") {
    redirect("/guru");
  } else if (role === "STUDENT") {
    redirect("/siswa");
  }

  // Fallback jika role tidak dikenali
  redirect("/login");
}