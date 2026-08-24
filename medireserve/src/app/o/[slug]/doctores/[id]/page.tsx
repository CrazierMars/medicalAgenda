// src/app/o/[slug]/doctores/[id]/page.tsx
// Perfil de un doctor de la organización. Un doctor de otra organización
// bajo este slug responde 404 (guard multi-tenant).

import Link from "next/link";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getOrgBySlug } from "@/lib/org";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const DAYS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

export default async function DoctorProfilePage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const org = await getOrgBySlug(slug);
  if (!org) notFound();

  const doctor = await prisma.doctor.findFirst({
    where: { id, organizationId: org.id },
    include: {
      specialties: true,
      availability: { orderBy: { dayOfWeek: "asc" } },
      reviews: {
        include: { patient: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!doctor) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={`/o/${slug}/doctores`}
        className="text-sm text-primary hover:underline"
      >
        ← Volver a doctores
      </Link>

      <div className="mt-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{doctor.fullName}</h1>
          <div className="mt-2 flex flex-wrap gap-1">
            {doctor.specialties.map((s) => (
              <Badge key={s.id} variant="secondary">
                {s.name}
              </Badge>
            ))}
          </div>
        </div>
        <div className="text-right">
          <span className="flex items-center justify-end gap-1 text-lg font-semibold">
            <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
            {doctor.ratingAvg > 0 ? doctor.ratingAvg.toFixed(1) : "—"}
          </span>
          {doctor.consultationFee != null && (
            <p className="text-sm text-muted-foreground">
              ₡{doctor.consultationFee.toLocaleString("es-CR")}
            </p>
          )}
        </div>
      </div>

      {doctor.bio && (
        <>
          <Separator className="my-6" />
          <section>
            <h2 className="mb-2 text-lg font-semibold">Biografía</h2>
            <p className="text-sm text-muted-foreground">{doctor.bio}</p>
          </section>
        </>
      )}

      <Separator className="my-6" />
      <section>
        <h2 className="mb-2 text-lg font-semibold">Horas de visita</h2>
        {doctor.availability.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Sin disponibilidad registrada.
          </p>
        ) : (
          <ul className="space-y-1 text-sm">
            {doctor.availability.map((a) => (
              <li key={a.id}>
                <span className="font-medium">{DAYS[a.dayOfWeek]}</span>:{" "}
                {a.startTime} – {a.endTime}{" "}
                <span className="text-muted-foreground">
                  (bloques de {a.slotMinutes} min)
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Separator className="my-6" />
      <section>
        <h2 className="mb-3 text-lg font-semibold">
          Reseñas ({doctor.reviews.length})
        </h2>
        {doctor.reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aún no hay reseñas.</p>
        ) : (
          <div className="space-y-3">
            {doctor.reviews.map((r) => (
              <Card key={r.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <span className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      {r.rating}
                    </span>
                    <span className="font-normal text-muted-foreground">
                      {r.patient.fullName}
                    </span>
                  </CardTitle>
                </CardHeader>
                {r.comment && (
                  <CardContent className="pt-0 text-sm text-muted-foreground">
                    {r.comment}
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      <Separator className="my-6" />
      <Button
        nativeButton={false}
        render={<Link href={`/o/${slug}/agenda`}>Agendar cita</Link>}
      />
    </div>
  );
}
