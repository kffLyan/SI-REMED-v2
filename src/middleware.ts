import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function middleware(request: NextRequest) {
  const isSecure = process.env.NODE_ENV === "production" || request.url.startsWith("https://");
  const token = await getToken({ 
    req: request, 
    secret: process.env.AUTH_SECRET,
    secureCookie: isSecure,
  });
  const { pathname } = request.nextUrl;

  // 1. Jika belum login dan bukan di halaman login, redirect ke login
  if (!token && pathname !== "/login") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // 2. Jika sudah login tapi di halaman login, redirect ke dashboard sesuai role
  if (token && pathname === "/login") {
    const role = token.role as string;
    const dashboard = role === "ADMIN" ? "/admin" : role === "TEACHER" ? "/guru" : "/siswa";
    return NextResponse.redirect(new URL(dashboard, request.url));
  }

  // 3. Proteksi rute berdasarkan role
  if (token) {
    const role = token.role as string;
    
    if (pathname.startsWith("/admin") && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    
    if (pathname.startsWith("/guru") && role !== "TEACHER") {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    
    if (pathname.startsWith("/siswa") && role !== "STUDENT") {
      return NextResponse.redirect(new URL("/login", request.url));
    }
  }

  return NextResponse.next();
}

// PENTING: Jangan include API routes agar tidak berat.
// CATATAN PERBAIKAN: sebelumnya "login" ikut dikecualikan di sini, sehingga
// rule #2 di atas (redirect user yang sudah login menjauh dari /login)
// tidak pernah benar-benar jalan. /login sekarang ikut diproses middleware.
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};