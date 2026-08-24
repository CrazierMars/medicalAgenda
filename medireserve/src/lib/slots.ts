// src/lib/slots.ts
// Cálculo de bloques disponibles para reservar con un doctor en una fecha:
// disponibilidad semanal del doctor menos las citas ya tomadas ese día.
// Solo servidor (usa Prisma).

import { prisma } from "@/lib/prisma";

export type Slot = { startTime: string; endTime: string };

// "HH:mm" → minutos desde medianoche
function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

// minutos desde medianoche → "HH:mm"
function toTime(minutes: number): string {
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && aEnd > bStart;
}

// dateISO: "YYYY-MM-DD". Devuelve los bloques libres del doctor ese día,
// en pasos de slotMinutes. Si la fecha es hoy, descarta bloques ya pasados.
export async function getAvailableSlots(
  doctorId: string,
  dateISO: string
): Promise<Slot[]> {
  const date = new Date(`${dateISO}T00:00:00`);
  if (isNaN(date.getTime())) return [];

  const dayOfWeek = date.getDay();

  const [availability, taken] = await Promise.all([
    prisma.availability.findMany({
      where: { doctorId, dayOfWeek },
      orderBy: { startTime: "asc" },
    }),
    prisma.appointment.findMany({
      where: {
        doctorId,
        date,
        status: { not: "cancelled" },
      },
      select: { startTime: true, endTime: true },
    }),
  ]);

  const takenRanges = taken.map((t) => ({
    start: toMinutes(t.startTime),
    end: toMinutes(t.endTime),
  }));

  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const slots: Slot[] = [];
  for (const a of availability) {
    const step = a.slotMinutes > 0 ? a.slotMinutes : 30;
    const windowEnd = toMinutes(a.endTime);

    for (
      let start = toMinutes(a.startTime);
      start + step <= windowEnd;
      start += step
    ) {
      const end = start + step;
      if (isToday && start <= nowMinutes) continue;
      if (takenRanges.some((t) => overlaps(start, end, t.start, t.end))) {
        continue;
      }
      slots.push({ startTime: toTime(start), endTime: toTime(end) });
    }
  }

  return slots;
}

// ¿Atiende el doctor ese día de la semana? (para distinguir "no atiende"
// de "no quedan horarios" en la UI)
export async function doctorWorksOn(
  doctorId: string,
  dateISO: string
): Promise<boolean> {
  const date = new Date(`${dateISO}T00:00:00`);
  if (isNaN(date.getTime())) return false;
  const count = await prisma.availability.count({
    where: { doctorId, dayOfWeek: date.getDay() },
  });
  return count > 0;
}
