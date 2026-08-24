// src/app/o/[slug]/agenda/page.tsx
// Agenda de la organización: citas filtrables por doctor + creación de citas.

import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getOrgBySlug } from "@/lib/org";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AppointmentDialog } from "@/components/appointments/appointment-dialog";
import { AgendaFilter } from "@/components/appointments/agenda-filter";

const statusNames: Record<string, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  cancelled: "Cancelada",
  rescheduled: "Reprogramada",
  completed: "Completada",
};

function statusVariant(
  status: string
): "default" | "secondary" | "destructive" {
  if (status === "cancelled") return "destructive";
  if (status === "pending") return "secondary";
  return "default";
}

export default async function AgendaPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ doctor?: string }>;
}) {
  const [{ slug }, { doctor: doctorFilter }] = await Promise.all([
    params,
    searchParams,
  ]);
  const org = await getOrgBySlug(slug);
  if (!org) notFound();

  const [appointments, doctors, patients] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        organizationId: org.id,
        ...(doctorFilter ? { doctorId: doctorFilter } : {}),
      },
      include: { patient: true, doctor: true },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
    }),
    prisma.doctor.findMany({
      where: { organizationId: org.id },
      orderBy: { fullName: "asc" },
    }),
    prisma.patient.findMany({
      where: { organizationId: org.id },
      orderBy: { fullName: "asc" },
    }),
  ]);

  const doctorOptions = doctors.map((d) => ({ id: d.id, label: d.fullName }));
  const patientOptions = patients.map((p) => ({ id: p.id, label: p.fullName }));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Agenda de citas</h1>
          <p className="text-sm text-muted-foreground">
            {appointments.length} cita{appointments.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <AgendaFilter doctors={doctorOptions} selected={doctorFilter ?? ""} />
          <AppointmentDialog
            orgSlug={slug}
            doctors={doctorOptions}
            patients={patientOptions}
          />
        </div>
      </div>

      {appointments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <CalendarDays className="h-8 w-8 text-muted-foreground" />
            <p className="text-muted-foreground">
              {doctorFilter
                ? "Este doctor no tiene citas registradas."
                : "No hay citas todavía. Creá una con el botón “Nueva cita”."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {appointments.map((a) => (
            <article key={a.id} className="rounded-lg border p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-semibold">{a.patient.fullName}</h2>
                  <p className="text-sm text-muted-foreground">
                    con {a.doctor.fullName}
                  </p>
                </div>
                <Badge variant={statusVariant(a.status)}>
                  {statusNames[a.status] ?? a.status}
                </Badge>
              </div>
              <div className="mt-2 text-sm text-muted-foreground">
                <span>
                  {a.date.toLocaleDateString("es-CR", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </span>
                {" · "}
                <span>
                  {a.startTime} – {a.endTime}
                </span>
              </div>
              {/* Fase 2 (auth): mostrar detalle clínico (síntomas) solo a
                  roles clínicos. En la lista pública solo un motivo breve. */}
              {a.reason && (
                <p className="mt-2 line-clamp-1 text-sm text-muted-foreground">
                  {a.reason}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
