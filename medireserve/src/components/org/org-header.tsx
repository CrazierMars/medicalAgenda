// src/components/org/org-header.tsx
// Header del portal de la organización: identidad de marca + navegación.

import Link from "next/link";
import { OrgNav } from "@/components/org/org-nav";

export function OrgHeader({
  orgName,
  slug,
}: {
  orgName: string;
  slug: string;
}) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 pt-3">
        <Link
          href={`/o/${slug}`}
          className="flex items-center gap-2 font-semibold"
        >
          <span
            aria-hidden
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground"
          >
            {orgName.charAt(0).toUpperCase()}
          </span>
          {orgName}
        </Link>
        <Link
          href="/"
          className="ml-auto text-xs text-muted-foreground hover:text-foreground"
        >
          MediReserve
        </Link>
      </div>
      <div className="mx-auto w-full max-w-5xl px-4">
        <OrgNav slug={slug} />
      </div>
    </header>
  );
}
