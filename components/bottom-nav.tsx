"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Plus, ClipboardList, CircleDot, Settings } from "lucide-react";
import { clsx } from "clsx";

const navItems = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Log Evento", href: "/log", icon: Plus },
  { label: "Formulários", href: "/formularios", icon: ClipboardList },
  { label: "Eventos", href: "/eventos", icon: CircleDot },
  { label: "Config", href: "/configuracoes", icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-mb-border bg-mb-surface/95 backdrop-blur-md safe-bottom">
      <div className="mx-auto flex max-w-lg justify-around px-2 py-3 pb-[max(20px,env(safe-area-inset-bottom))]">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.label}
              href={item.href}
              className={clsx(
                "flex flex-col items-center gap-1 no-underline transition-colors",
                isActive ? "text-mb-accent" : "text-mb-text-faint hover:text-mb-text-muted"
              )}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 1.5} />
              <span className="font-mono text-[9px] uppercase tracking-widest">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
