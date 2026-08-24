// src/app/o/[slug]/agenda/actions.ts
// Server Actions de la agenda del portal. Todas las validaciones de negocio
// viven aquí (el cliente solo mejora la experiencia, no es confiable).

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAvailableSlots, doctorWorksOn, type Slot } from "@/lib/slots";

export type CreateAppointmentInput = {
  doctorId: string;
  patientId: string;
  date: string; // "YYYY-MM-DD"
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
  reason: string;
  symptoms: string;
};

export type ActionResult = { ok: true } | { ok: false; error: string };

export type SlotsResult =
  | { ok: true; worksToday: boolean; slots: Slot[] }
  | { ok: false; error: string };

// Bloques disponibles para el diálogo (doctor + fecha elegidos).
export async function fetchSlots(
  orgSlug: string,
  doctorId: string,
  date: string
): Promise<SlotsResult> {
  const org = await prisma.organization.findUnique({
    where: { slug: orgSlug },
  });
  if (!org) return { ok: false, error: "Organización no encontrada." };

  const doctor = await prisma.doctor.findFirst({
    where: { id: doctorId, organizationId: org.id },
  });
  if (!doctor) return { ok: false, error: "Doctor no encontrado." };

  const [worksToday, slots] = await Promise.all([
    doctorWorksOn(doctorId, date),
    getAvailableSlots(doctorId, date),
  ]);

  return { ok: true, worksToday, slots };
}

export async function createAppointment(
  orgSlug: string,
  input: CreateAppointmentInput
): Promise<ActionResult> {
  const org = await prisma.organization.findUnique({
    where: { slug: orgSlug },
  });
  if (!org) return { ok: false, error: "Organización no encontrada." };

  // Anti-tampering multi-tenant: doctor Y paciente deben ser de esta org.
  const [doctor, patient] = await Promise.all([
    prisma.doctor.findFirst({
      where: { id: input.doctorId, organizationId: org.id },
    }),
    prisma.patient.findFirst({
      where: { id: input.patientId, organizationId: org.id },
    }),
  ]);
  if (!doctor) {
    return { ok: false, error: "El doctor no pertenece a esta organización." };
  }
  if (!patient) {
    return {
      ok: false,
      error: "El paciente no pertenece a esta organización.",
    };
  }

  const date = new Date(`${input.date}T00:00:00`);
  if (isNaN(date.getTime())) {
    return { ok: false, error: "La fecha no es válida." };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date < today) {
    return { ok: false, error: "No se pueden agendar citas en fechas pasadas." };
  }

  if (input.startTime >= input.endTime) {
    return {
      ok: false,
      error: "La hora de inicio debe ser anterior a la de finalización.",
    };
  }

  // El bloque debe existir dentro de la disponibilidad del doctor y no
  // solapar citas tomadas: getAvailableSlots ya combina ambas reglas, así
  // que re-chequear aquí cubre también la carrera entre dos reservas.
  const slots = await getAvailableSlots(input.doctorId, input.date);
  const isFree = slots.some(
    (s) => s.startTime === input.startTime && s.endTime === input.endTime
  );
  if (!isFree) {
    return {
      ok: false,
      error:
        "Ese horario ya no está disponible. Elegí otro bloque, por favor.",
    };
  }

  // Toda cita nace pendiente; los demás estados son transiciones posteriores
  // (confirmación del asistente, cancelación, etc.).
  await prisma.appointment.create({
    data: {
      organizationId: org.id,
      doctorId: input.doctorId,
      patientId: input.patientId,
      date,
      startTime: input.startTime,
      endTime: input.endTime,
      status: "pending",
      reason: input.reason || null,
      symptoms: input.symptoms || null,
    },
  });

  revalidatePath(`/o/${orgSlug}/agenda`);
  return { ok: true };
}
