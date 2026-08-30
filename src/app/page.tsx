import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

// Ini adalah Server Component, jadi kita bisa pakai await auth() secara aman
export default async function RootPage() {
  const session = await auth();

  if (session?.user) {
    // Jika sudah login, langsung lempar ke dashboard sesuai role
    if (session.user.role === "ADMIN") {
      redirect("/admin");
    } else if (session.user.role === "TEACHER") {
      redirect("/guru");
    } else {
      redirect("/siswa");
    }
  }

  // Jika BELUM login, langsung lempar ke halaman login
  redirect("/login");
}