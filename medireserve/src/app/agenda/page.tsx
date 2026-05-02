"use client"

import { useState } from "react"

import {
  AppointmentDialog,
  type AppointmentFormData,
} from "@/components/appointments/appointment-dialog"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type Appointment = AppointmentFormData & {
  id: number
}

const initialAppointments: Appointment[] = [
  {
    id: 1,
    patientName: "María Rodríguez",
    identification: "1-1111-1111",
    phone: "8888-8888",
    email: "maria@email.com",
    doctor: "dr-carlos-vargas",
    specialty: "medicina-general",
    date: "2026-05-06",
    status: "confirmada",
    startTime: "09:00",
    endTime: "09:30",
    reason: "Consulta general",
  },
  {
    id: 2,
    patientName: "Luis Fernández",
    identification: "2-2222-2222",
    phone: "8777-7777",
    email: "luis@email.com",
    doctor: "dra-maria-solano",
    specialty: "pediatria",
    date: "2026-05-06",
    status: "pendiente",
    startTime: "10:00",
    endTime: "10:30",
    reason: "Control pediátrico",
  },
]

const doctorNames: Record<string, string> = {
  "dr-carlos-vargas": "Dr. Carlos Vargas",
  "dra-maria-solano": "Dra. María Solano",
  "dr-jose-mora": "Dr. José Mora",
}

const specialtyNames: Record<string, string> = {
  "medicina-general": "Medicina General",
  pediatria: "Pediatría",
  ginecologia: "Ginecología",
}

const statusNames: Record<string, string> = {
  pendiente: "Pendiente",
  confirmada: "Confirmada",
  reprogramada: "Reprogramada",
  cancelada: "Cancelada",
  completada: "Completada",
}

function getStatusBadgeVariant(status: string) {
  if (status === "cancelada") return "destructive"
  if (status === "pendiente") return "secondary"

  return "default"
}

export default function AgendaPage() {
  const [appointments, setAppointments] =
    useState<Appointment[]>(initialAppointments)

  function handleCreateAppointment(appointment: AppointmentFormData) {
    const newAppointment: Appointment = {
      ...appointment,
      id: Date.now(),
    }

    setAppointments((currentAppointments) => [
      ...currentAppointments,
      newAppointment,
    ])
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-8">
      <section className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-medium text-blue-600">
              Gestión de citas
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Agenda médica
            </h1>

            <p className="mt-2 text-slate-600">
              Visualice, filtre y administre reservas médicas desde una agenda
              funcional.
            </p>
          </div>

          <AppointmentDialog onCreateAppointment={handleCreateAppointment} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Filtros</CardTitle>
              <CardDescription>
                Refine la vista de la agenda.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <p className="text-sm text-slate-500">
                Aquí colocaremos los filtros por médico y estado.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Agenda del día</CardTitle>
              <CardDescription>
                Citas registradas temporalmente en memoria.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="space-y-4">
                {appointments.length === 0 ? (
                  <div className="grid min-h-[400px] place-items-center rounded-xl border border-dashed border-slate-300 bg-slate-50">
                    <p className="text-sm text-slate-500">
                      No hay citas registradas.
                    </p>
                  </div>
                ) : (
                  appointments.map((appointment) => (
                    <article
                      key={appointment.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                    >
                      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-semibold text-slate-900">
                              {appointment.patientName}
                            </h3>

                            <Badge
                              variant={getStatusBadgeVariant(
                                appointment.status
                              )}
                            >
                              {statusNames[appointment.status] ??
                                appointment.status}
                            </Badge>
                          </div>

                          <p className="mt-1 text-sm text-slate-500">
                            {appointment.reason}
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700">
                          {appointment.startTime} - {appointment.endTime}
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 text-sm text-slate-600 md:grid-cols-3">
                        <div>
                          <p className="font-medium text-slate-900">Médico</p>
                          <p>
                            {doctorNames[appointment.doctor] ??
                              appointment.doctor}
                          </p>
                        </div>

                        <div>
                          <p className="font-medium text-slate-900">
                            Especialidad
                          </p>
                          <p>
                            {specialtyNames[appointment.specialty] ??
                              appointment.specialty}
                          </p>
                        </div>

                        <div>
                          <p className="font-medium text-slate-900">Fecha</p>
                          <p>{appointment.date}</p>
                        </div>

                        <div>
                          <p className="font-medium text-slate-900">
                            Teléfono
                          </p>
                          <p>{appointment.phone}</p>
                        </div>

                        <div>
                          <p className="font-medium text-slate-900">Correo</p>
                          <p>{appointment.email}</p>
                        </div>

                        <div>
                          <p className="font-medium text-slate-900">
                            Identificación
                          </p>
                          <p>{appointment.identification}</p>
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  )
}