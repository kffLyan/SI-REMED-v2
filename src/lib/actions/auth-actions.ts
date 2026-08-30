"use server";

import { signIn } from "@/lib/auth";
import { AuthError } from "next-auth";

type LoginResult = { error: string } | undefined;

/**
 * AKAR MASALAH SEBELUMNYA:
 * Login page memakai `signIn` dari "next-auth/react" (client) lalu menunggu
 * `useSession()` berubah untuk baru melakukan `router.replace(...)`.
 * Masalahnya, middleware.ts dan (dashboard)/layout.tsx memvalidasi sesi
 * lewat cookie di SERVER (getToken() / auth()), bukan lewat context client.
 * Keduanya bisa tidak sinkron saat navigasi App Router, sehingga user
 * dilempar balik ke /login walau baru saja berhasil login.
 *
 * FIX: Panggil signIn versi SERVER (export dari @/lib/auth) lewat Server
 * Action. Dengan begini, Auth.js men-set cookie session DAN melakukan
 * redirect (lewat next/navigation redirect()) dalam satu request/response
 * yang sama, sehingga saat browser sampai di halaman tujuan, cookie sudah
 * pasti terpasang dan middleware/layout pasti mengenalinya.
 */
export async function loginAction(
  email: string,
  password: string
): Promise<LoginResult> {
  try {
    await signIn("credentials", {
      email,
      password,
      // redirectTo "/" -> src/app/page.tsx sudah menangani redirect
      // sesuai role (ADMIN/TEACHER/STUDENT) secara server-side.
      redirectTo: "/",
    });
  } catch (error) {
    // signIn() yang berhasil akan melempar NEXT_REDIRECT (mekanisme
    // internal Next.js untuk redirect()) — itu HARUS dilempar ulang,
    // jangan ditangkap sebagai error.
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { error: "Email atau password salah" };
        default:
          return { error: "Terjadi kesalahan pada server" };
      }
    }
    throw error;
  }
}