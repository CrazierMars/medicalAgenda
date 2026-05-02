"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"

export type AppointmentFormData = {
  patientName: string
  identification: string
  phone: string
  email: string
  doctor: string
  specialty: string
  date: string
  status: string
  startTime: string
  endTime: string
  reason: string
}

type AppointmentDialogProps = {
  onCreateAppointment: (appointment: AppointmentFormData) => void
}

const initialFormData: AppointmentFormData = {
  patientName: "",
  identification: "",
  phone: "",
  email: "",
  doctor: "",
  specialty: "",
  date: "",
  status: "confirmada",
  startTime: "",
  endTime: "",
  reason: "",
}

export function AppointmentDialog({
  onCreateAppointment,
}: AppointmentDialogProps) {
  const [open, setOpen] = useState(false)
  const [formData, setFormData] =
    useState<AppointmentFormData>(initialFormData)

  function handleInputChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { id, value } = event.target

    setFormData((currentData) => ({
      ...currentData,
      [id]: value,
    }))
  }

  function handleSelectChange(field: keyof AppointmentFormData, value: string) {
    setFormData((currentData) => ({
      ...currentData,
      [field]: value,
    }))
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    onCreateAppointment(formData)

    setFormData(initialFormData)
    setOpen(false)
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>Nueva cita</Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle>Nueva cita médica</DialogTitle>
            <DialogDescription>
              Complete la información para registrar una nueva reserva en la agenda.
            </DialogDescription>
          </DialogHeader>

          <form className="grid gap-6 py-4" onSubmit={handleSubmit}>
            <section>
              <h3 className="mb-4 text-sm font-semibold text-slate-900">
                Información del paciente
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="patientName">Paciente</Label>
                  <Input
                    id="patientName"
                    value={formData.patientName}
                    onChange={handleInputChange}
                    placeholder="Ej. María Rodríguez"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="identification">Identificación</Label>
                  <Input
                    id="identification"
                    value={formData.identification}
                    onChange={handleInputChange}
                    placeholder="Ej. 1-1111-1111"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="phone">Teléfono</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="Ej. 8888-8888"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="email">Correo</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="paciente@email.com"
                  />
                </div>
              </div>
            </section>

            <section>
              <h3 className="mb-4 text-sm font-semibold text-slate-900">
                Información de la cita
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-2">
                  <Label>Médico</Label>
                  <Select
                    value={formData.doctor}
                    onValueChange={(value) =>
                      handleSelectChange("doctor", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccione un médico" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dr-carlos-vargas">
                        Dr. Carlos Vargas
                      </SelectItem>
                      <SelectItem value="dra-maria-solano">
                        Dra. María Solano
                      </SelectItem>
                      <SelectItem value="dr-jose-mora">
                        Dr. José Mora
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label>Especialidad</Label>
                  <Select
                    value={formData.specialty}
                    onValueChange={(value) =>
                      handleSelectChange("specialty", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccione una especialidad" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="medicina-general">
                        Medicina General
                      </SelectItem>
                      <SelectItem value="pediatria">Pediatría</SelectItem>
                      <SelectItem value="ginecologia">Ginecología</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="date">Fecha</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="grid gap-2">
                  <Label>Estado</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) =>
                      handleSelectChange("status", value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccione un estado" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pendiente">Pendiente</SelectItem>
                      <SelectItem value="confirmada">Confirmada</SelectItem>
                      <SelectItem value="reprogramada">Reprogramada</SelectItem>
                      <SelectItem value="cancelada">Cancelada</SelectItem>
                      <SelectItem value="completada">Completada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="startTime">Hora inicio</Label>
                  <Input
                    id="startTime"
                    type="time"
                    value={formData.startTime}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="endTime">Hora fin</Label>
                  <Input
                    id="endTime"
                    type="time"
                    value={formData.endTime}
                    onChange={handleInputChange}
                  />
                </div>

                <div className="grid gap-2 md:col-span-2">
                  <Label htmlFor="reason">Motivo</Label>
                  <Textarea
                    id="reason"
                    value={formData.reason}
                    onChange={handleInputChange}
                    placeholder="Ej. Consulta general, control, valoración médica..."
                  />
                </div>
              </div>
            </section>

            <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancelar
              </Button>

              <Button type="submit">Guardar cita</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}