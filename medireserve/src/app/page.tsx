// src/app/page.tsx
// Landing de MediReserve: presentación + selector de organizaciones.
// Cada organización tiene su propio portal con su marca en /o/[slug].

import Link from "next/link";
import { MapPin, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { HEX_RE, DEFAULT_BRAND } from "@/lib/branding";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function Home() {
  const organizations = await prisma.organization.findMany({
    include: {
      settings: true,
      _count: { select: { doctors: true } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <main className="flex-1 bg-muted/40">
      <section className="mx-auto max-w-5xl px-6 pt-20 pb-12 text-center">
        <span className="rounded-full bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground">
          Sistema de reservas médicas
        </span>
        <h1 className="mt-6 text-4xl font-bold tracking-tight md:text-6xl">
          MediReserve
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
          Cada hospital y clínica tiene su propio portal para visualizar,
          organizar y gestionar citas médicas.
        </p>
      </section>

      <section className="mx-auto max-w-5xl px-6 pb-20">
        <h2 className="mb-4 text-lg font-semibold">
          Elegí tu centro médico
        </h2>

        {organizations.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No hay organizaciones registradas. Corré el seed con{" "}
              <code>npx tsx prisma/seed.ts</code>.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {organizations.map((org) => {
              const raw = org.settings?.brandPrimary ?? "";
              const dotColor = HEX_RE.test(raw)
                ? raw
                : DEFAULT_BRAND.brandPrimary;
              return (
                <Link key={org.id} href={`/o/${org.slug}`}>
                  <Card className="h-full transition hover:shadow-md">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <span
                          aria-hidden
                          className="h-4 w-4 rounded-full"
                          style={{ backgroundColor: dotColor }}
                        />
                        {org.hospitalName ?? org.name}
                      </CardTitle>
                      {org.address && (
                        <CardDescription className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {org.address}
                        </CardDescription>
                      )}
                    </CardHeader>
                    <CardContent className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Users className="h-4 w-4" />
                      {org._count.doctors} doctor
                      {org._count.doctors === 1 ? "" : "es"}
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
