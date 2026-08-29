import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Sidebar } from "@/components/layout/sidebar";
import { PageTransition } from "@/components/layout/page-transition";
import Providers from "@/components/providers/session-provider"; // <-- IMPORT INI

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <Providers> {/* <-- BUNGKUS DENGAN PROVIDER DI SINI */}
      <div className="min-h-screen bg-cream">
        {/* Sidebar - Fixed di kiri, hanya muncul di desktop */}
        <Sidebar role={session.user.role as "ADMIN" | "TEACHER" | "STUDENT"} userName={session.user.name || "User"} />

        {/* Header Mobile - Hanya muncul di mobile */}
        <header className="md:hidden sticky top-0 z-40 bg-cream border-b-2 border-ink px-4 py-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-black text-ink">
                Sistem <span className="text-cherry">Remedial</span>
              </h1>
              <p className="text-xs text-ink/60">Halo, {session.user.name}!</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-cherry border-2 border-ink flex items-center justify-center text-white font-bold">
              {session.user.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="md:ml-64 min-h-screen p-4 md:p-8 pb-24 md:pb-8">
          <PageTransition>
            {children}
          </PageTransition>
        </main>

        {/* Bottom Navigation - Hanya muncul di mobile */}
        <div className="md:hidden">
          <BottomNav role={session.user.role as "ADMIN" | "TEACHER" | "STUDENT"} />
        </div>
      </div>
    </Providers>
  );
}