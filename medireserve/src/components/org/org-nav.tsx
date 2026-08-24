// src/components/org/org-nav.tsx
// Navegación del portal con estado activo según la ruta.

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "doctores", label: "Doctores" },
  { href: "agenda", label: "Agenda" },
  { href: "config", label: "Configuración" },
];

export function OrgNav({ slug }: { slug: string }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Secciones del portal" className="flex gap-1 overflow-x-auto">
      {LINKS.map((link) => {
        const href = `/o/${slug}/${link.href}`;
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={link.href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm transition-colors",
              active
                ? "border-primary font-medium text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
