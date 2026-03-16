"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ClipboardList, CircleDot, Settings } from "lucide-react";
import { clsx } from "clsx";

const navItems = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Formulários", href: "/formularios", icon: ClipboardList },
  { label: "Eventos", href: "/eventos", icon: CircleDot },
  { label: "Configurações", href: "/configuracoes", icon: Settings },
];

export function SideNav() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 flex h-screen w-64 flex-col border-r border-mb-border bg-mb-surface/70 px-4 py-6 backdrop-blur-xl xl:w-72">
      <div className="mb-8 px-2">
        <div className="font-serif text-2xl font-bold text-mb-text">MeBetter</div>
        <div className="mt-1 font-mono text-[10px] uppercase tracking-widest text-mb-text-faint">Desktop Workspace</div>
      </div>

      <nav className="flex flex-col gap-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          return (
            <Link
              key={item.label}
              href={item.href}
              className={clsx(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 no-underline transition-colors",
                isActive
                  ? "bg-mb-accent/[0.15] text-mb-accent"
                  : "text-mb-text-faint hover:bg-mb-surface-hover hover:text-mb-text"
              )}
            >
              <Icon size={18} strokeWidth={isActive ? 2.4 : 1.8} />
              <span className="font-mono text-[11px] uppercase tracking-wider">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
