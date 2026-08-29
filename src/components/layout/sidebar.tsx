"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Database, Users, BookOpen, Settings, LogOut } from "lucide-react";
import { signOut } from "next-auth/react";

type SidebarProps = {
  role: "ADMIN" | "TEACHER" | "STUDENT";
  userName: string;
};

export function Sidebar({ role, userName }: SidebarProps) {
  const pathname = usePathname();

  const adminMenu = [
    { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { name: "Master Data", href: "/admin/master", icon: Database },
    { name: "Pengguna", href: "/admin/users", icon: Users },
    { name: "Pengaturan", href: "/settings", icon: Settings },
  ];

  const teacherMenu = [
    { name: "Dashboard", href: "/guru", icon: LayoutDashboard },
    { name: "Buat Tugas", href: "/guru/create", icon: BookOpen },
    { name: "Pengaturan", href: "/settings", icon: Settings },
  ];

  const studentMenu = [
    { name: "Dashboard", href: "/siswa", icon: LayoutDashboard },
    { name: "Pengaturan", href: "/settings", icon: Settings },
  ];

  const menu = role === "ADMIN" ? adminMenu : role === "TEACHER" ? teacherMenu : studentMenu;

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-cream border-r-2 border-ink z-50 hidden md:flex md:flex-col">
      <div className="p-6 border-b-2 border-ink">
        <h1 className="text-2xl font-black text-ink">
          Sistem <span className="text-cherry">Remedial</span>
        </h1>
        <p className="text-xs text-ink/60 mt-1">
          Panel {role === "ADMIN" ? "Administrator" : role === "TEACHER" ? "Guru" : "Siswa"}
        </p>
      </div>

      <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
        {menu.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all border-2 ${
                isActive
                  ? "bg-cherry text-white border-ink shadow-[var(--shadow-bold-sm)]"
                  : "text-ink border-transparent hover:border-ink hover:bg-ink/5"
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t-2 border-ink">
        <div className="flex items-center gap-3 px-4 py-3 mb-2">
          <div className="w-10 h-10 rounded-full bg-cherry border-2 border-ink flex items-center justify-center text-white font-bold flex-shrink-0">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-ink text-sm truncate">{userName}</p>
            <p className="text-xs text-ink/60">Online</p>
          </div>
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-bold text-sm text-cherry border-2 border-cherry hover:bg-cherry hover:text-white transition-all"
        >
          <LogOut className="w-5 h-5" />
          Keluar
        </button>
      </div>
    </aside>
  );
}