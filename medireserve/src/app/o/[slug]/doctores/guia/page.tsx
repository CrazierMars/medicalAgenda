// src/app/o/[slug]/doctores/guia/page.tsx
// Guía de síntomas: el paciente marca lo que siente, la guía muestra las
// condiciones probables (ordenadas por coincidencias) y los doctores de la
// organización que atienden las especialidades correspondientes.

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getOrgBySlug } from "@/lib/org";
import { getCatalog } from "@/lib/catalog";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { DoctorCard } from "@/components/doctors/doctor-card";
import { SymptomChips } from "@/components/doctors/symptom-chips";

export const metadata = { title: "Guía de síntomas" };

export default async function GuiaPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sin?: string }>;
}) {
  const [{ slug }, { sin }] = await Promise.all([params, searchParams]);
  const org = await getOrgBySlug(slug);
  if (!org) notFound();

  const catalog = await getCatalog();
  const selectedIds = [...new Set((sin ?? "").split(",").filter(Boolean))];

  let conditions: {
    id: string;
    name: string;
    matched: number;
    specialties: { id: string; name: string }[];
  }[] = [];
  let doctors: Awaited<ReturnType<typeof findDoctors>> = [];
  let specialtyNames: string[] = [];

  if (selectedIds.length > 0) {
    const raw = await prisma.condition.findMany({
      where: { symptoms: { some: { id: { in: selectedIds } } } },
      include: {
        symptoms: { select: { id: true } },
        specialties: { select: { id: true, name: true } },
      },
    });

    conditions = raw
      .map((c) => ({
        id: c.id,
        name: c.name,
        matched: c.symptoms.filter((s) => selectedIds.includes(s.id)).length,
        specialties: c.specialties,
      }))
      .sort((a, b) => b.matched - a.matched || a.name.localeCompare(b.name));

    const specialtyIds = [
      ...new Set(conditions.flatMap((c) => c.specialties.map((s) => s.id))),
    ];
    specialtyNames = [
      ...new Set(conditions.flatMap((c) => c.specialties.map((s) => s.name))),
    ];

    doctors = await findDoctors(org.id, specialtyIds);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <Link
          href={`/o/${slug}/doctores`}
          className="text-sm text-primary hover:underline"
        >
          ← Volver a doctores
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Guía de síntomas</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Seleccioná los síntomas que tenés y te mostramos con quién consultar.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">1. ¿Qué sentís?</h2>
        <SymptomChips symptoms={catalog.symptoms} selected={selectedIds} />
        {selectedIds.length === 0 && (
          <p className="mt-3 text-sm text-muted-foreground">
            Seleccioná al menos un síntoma para continuar.
          </p>
        )}
      </section>

      {selectedIds.length > 0 && (
        <>
          <Separator />
          <section>
            <h2 className="mb-1 text-lg font-semibold">
              2. Posibles condiciones
            </h2>
            <p className="mb-3 text-xs text-muted-foreground">
              Esta guía es orientativa y no sustituye un diagnóstico médico.
            </p>
            {conditions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No encontramos condiciones para esos síntomas.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {conditions.map((c) => (
                  <Card key={c.id}>
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center justify-between gap-2 text-base">
                        {c.name}
                        <Badge variant="secondary">
                          {c.matched} de {selectedIds.length}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-1 pt-0">
                      {c.specialties.map((s) => (
                        <Badge key={s.id} variant="outline">
                          {s.name}
                        </Badge>
                      ))}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <Separator />
          <section>
            <h2 className="mb-3 text-lg font-semibold">
              3. Doctores que te pueden atender
            </h2>
            {doctors.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                  <p className="text-muted-foreground">
                    {specialtyNames.length > 0
                      ? `Por ahora no hay doctores de ${specialtyNames.join(", ")} en esta organización.`
                      : "No encontramos doctores para esos síntomas."}
                  </p>
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={`/o/${slug}/doctores`} />}
                  >
                    Ver todos los doctores
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <>
                <p className="mb-3 text-sm text-muted-foreground">
                  Especialidades sugeridas: {specialtyNames.join(", ")}.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {doctors.map((d) => (
                    <DoctorCard key={d.id} doctor={d} slug={slug} />
                  ))}
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function findDoctors(organizationId: string, specialtyIds: string[]) {
  if (specialtyIds.length === 0) {
    return Promise.resolve([]);
  }
  return prisma.doctor.findMany({
    where: {
      organizationId,
      specialties: { some: { id: { in: specialtyIds } } },
    },
    include: { specialties: true },
    orderBy: { ratingAvg: "desc" },
  });
}
