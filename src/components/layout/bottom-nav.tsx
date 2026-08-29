"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, BookOpen, Settings, Plus } from "lucide-react";

type BottomNavProps = {
  role: "ADMIN" | "TEACHER" | "STUDENT";
};

export function BottomNav({ role }: BottomNavProps) {
  const pathname = usePathname();

  const adminMenu = [
    { name: "Home", href: "/admin", icon: LayoutDashboard },
    { name: "Master", href: "/admin/master", icon: BookOpen },
    { name: "User", href: "/admin/users", icon: BookOpen },
    { name: "Setting", href: "/settings", icon: Settings },
  ];

  const teacherMenu = [
    { name: "Home", href: "/guru", icon: LayoutDashboard },
    { name: "Buat", href: "/guru/create", icon: Plus },
    { name: "Tugas", href: "/guru/tugas", icon: BookOpen },
    { name: "Setting", href: "/settings", icon: Settings },
  ];

  const studentMenu = [
    { name: "Home", href: "/siswa", icon: LayoutDashboard },
    { name: "Tugas", href: "/siswa/tugas", icon: BookOpen },
    { name: "Setting", href: "/settings", icon: Settings },
  ];

  const menu = role === "ADMIN" ? adminMenu : role === "TEACHER" ? teacherMenu : studentMenu;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-cream border-t-2 border-ink px-2 py-2 z-50 safe-area-pb">
      <div className={`grid ${menu.length === 3 ? 'grid-cols-3' : 'grid-cols-4'} gap-1`}>
        {menu.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg transition-all ${
                isActive ? "bg-cherry text-white" : "text-ink/60 hover:bg-ink/5"
              }`}
            >
              <item.icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] font-bold truncate w-full text-center">
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}