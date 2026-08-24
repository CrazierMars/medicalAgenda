// src/app/o/[slug]/doctores/page.tsx
// Doctores de la organización con búsqueda: texto libre + filtros encadenados
// por categoría, especialidad, enfermedad y síntoma. Todo el estado vive en
// la URL (compartible); el filtrado real ocurre aquí, en el servidor.

import Link from "next/link";
import { notFound } from "next/navigation";
import { Users, HeartPulse } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getOrgBySlug } from "@/lib/org";
import { getCatalog } from "@/lib/catalog";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DoctorCard } from "@/components/doctors/doctor-card";
import { DoctorFilters } from "@/components/doctors/doctor-filters";

type SearchParams = {
  q?: string;
  cat?: string;
  esp?: string;
  enf?: string;
  sin?: string;
};

export default async function DoctoresPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const org = await getOrgBySlug(slug);
  if (!org) notFound();

  const q = sp.q?.trim() ?? "";
  const { cat, esp, enf, sin } = sp;
  const hasFilters = Boolean(q || cat || esp || enf || sin);

  // Cada filtro de catálogo produce una cláusula "specialties", así que se
  // combinan en un array AND (spreadearlas en un objeto las pisaría).
  const and: Prisma.DoctorWhereInput[] = [];
  if (q) {
    // SQLite: contains → LIKE, case-insensitive solo ASCII (no pliega acentos).
    and.push({ OR: [{ fullName: { contains: q } }, { bio: { contains: q } }] });
  }
  if (esp) and.push({ specialties: { some: { id: esp } } });
  if (cat) and.push({ specialties: { some: { categoryId: cat } } });
  if (enf) {
    and.push({ specialties: { some: { conditions: { some: { id: enf } } } } });
  }
  if (sin) {
    and.push({
      specialties: {
        some: { conditions: { some: { symptoms: { some: { id: sin } } } } },
      },
    });
  }

  const [doctors, catalog] = await Promise.all([
    prisma.doctor.findMany({
      where: { organizationId: org.id, AND: and },
      include: { specialties: true },
      orderBy: { ratingAvg: "desc" },
    }),
    getCatalog(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Doctores</h1>
        <p className="text-sm text-muted-foreground">
          {hasFilters
            ? `${doctors.length} doctor${doctors.length === 1 ? "" : "es"} encontrado${doctors.length === 1 ? "" : "s"}`
            : `${doctors.length} doctor${doctors.length === 1 ? "" : "es"} disponible${doctors.length === 1 ? "" : "s"}`}
        </p>
      </div>

      <Card className="bg-secondary">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3">
            <HeartPulse className="h-6 w-6 text-primary" />
            <div>
              <p className="font-medium text-secondary-foreground">
                ¿No sabés a quién consultar?
              </p>
              <p className="text-sm text-secondary-foreground/80">
                Contanos tus síntomas y te sugerimos el especialista indicado.
              </p>
            </div>
          </div>
          <Button
            nativeButton={false}
            render={<Link href={`/o/${slug}/doctores/guia`} />}
          >
            Iniciar guía de síntomas
          </Button>
        </CardContent>
      </Card>

      <DoctorFilters catalog={catalog} current={{ q, cat, esp, enf, sin }} />

      {doctors.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <Users className="h-8 w-8 text-muted-foreground" />
            {hasFilters ? (
              <>
                <p className="text-muted-foreground">
                  No encontramos doctores con esos criterios.
                </p>
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={<Link href={`/o/${slug}/doctores`} />}
                >
                  Limpiar filtros
                </Button>
              </>
            ) : (
              <p className="text-muted-foreground">
                Esta organización aún no tiene doctores registrados.
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {doctors.map((d) => (
            <DoctorCard key={d.id} doctor={d} slug={slug} />
          ))}
        </div>
      )}
    </div>
  );
}
