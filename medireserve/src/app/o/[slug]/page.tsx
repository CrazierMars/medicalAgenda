// src/app/o/[slug]/page.tsx
// Home del portal de la organización: presentación + accesos a las secciones.

import Link from "next/link";
import { notFound } from "next/navigation";
import { Stethoscope, CalendarDays } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getOrgBySlug } from "@/lib/org";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function OrgHomePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const org = await getOrgBySlug(slug);
  if (!org) notFound();

  const [doctorCount, upcomingCount] = await Promise.all([
    prisma.doctor.count({ where: { organizationId: org.id } }),
    prisma.appointment.count({
      where: {
        organizationId: org.id,
        status: { not: "cancelled" },
        date: { gte: new Date() },
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-primary px-6 py-10 text-primary-foreground">
        <span className="text-xs font-medium uppercase tracking-wide opacity-80">
          Portal de citas
        </span>
        <h1 className="mt-2 text-3xl font-bold">
          {org.hospitalName ?? org.name}
        </h1>
        {org.address && <p className="mt-2 opacity-90">{org.address}</p>}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link href={`/o/${slug}/doctores`}>
          <Card className="h-full transition hover:shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Stethoscope className="h-5 w-5 text-primary" />
                Doctores
              </CardTitle>
              <CardDescription>
                {doctorCount === 0
                  ? "Aún no hay doctores registrados"
                  : `${doctorCount} doctor${doctorCount === 1 ? "" : "es"} disponible${doctorCount === 1 ? "" : "s"}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Conocé al equipo médico, sus especialidades y horarios de
              atención.
            </CardContent>
          </Card>
        </Link>

        <Link href={`/o/${slug}/agenda`}>
          <Card className="h-full transition hover:shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-primary" />
                Agenda
              </CardTitle>
              <CardDescription>
                {upcomingCount === 0
                  ? "Sin citas próximas"
                  : `${upcomingCount} cita${upcomingCount === 1 ? "" : "s"} próxima${upcomingCount === 1 ? "" : "s"}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Consultá las reservas y agendá una nueva cita médica.
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
