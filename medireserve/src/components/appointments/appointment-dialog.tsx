// src/components/appointments/appointment-dialog.tsx
// Client Component: formulario para crear una cita con reserva por bloques.
// El usuario elige doctor y fecha; el servidor calcula los bloques libres
// (disponibilidad del doctor menos citas tomadas) y se elige uno tocándolo.
// La validación definitiva vive en el Server Action createAppointment.

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createAppointment,
  fetchSlots,
} from "@/app/o/[slug]/agenda/actions";
import type { Slot } from "@/lib/slots";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Option = { id: string; label: string };

type SlotsState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "closed" } // el doctor no atiende ese día
  | { kind: "full" } // atiende pero no quedan bloques
  | { kind: "ready"; slots: Slot[] };

const emptyForm = {
  doctorId: "",
  patientId: "",
  date: "",
  reason: "",
  symptoms: "",
};

export function AppointmentDialog({
  orgSlug,
  doctors,
  patients,
}: {
  orgSlug: string;
  doctors: Option[];
  patients: Option[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [slotsState, setSlotsState] = useState<SlotsState>({ kind: "idle" });
  const [error, setError] = useState("");
  const [loadingSlots, startLoadingSlots] = useTransition();
  const [submitting, startSubmitting] = useTransition();

  const doctorItems = Object.fromEntries(doctors.map((d) => [d.id, d.label]));
  const patientItems = Object.fromEntries(patients.map((p) => [p.id, p.label]));

  const todayISO = new Date().toLocaleDateString("sv-SE"); // "YYYY-MM-DD"

  const isValid = form.doctorId && form.patientId && form.date && slot;

  function loadSlots(doctorId: string, date: string) {
    setSlot(null);
    if (!doctorId || !date) {
      setSlotsState({ kind: "idle" });
      return;
    }
    setSlotsState({ kind: "loading" });
    startLoadingSlots(async () => {
      const result = await fetchSlots(orgSlug, doctorId, date);
      if (!result.ok) {
        setSlotsState({ kind: "idle" });
        setError(result.error);
        return;
      }
      if (!result.worksToday) {
        setSlotsState({ kind: "closed" });
      } else if (result.slots.length === 0) {
        setSlotsState({ kind: "full" });
      } else {
        setSlotsState({ kind: "ready", slots: result.slots });
      }
    });
  }

  function update(key: keyof typeof emptyForm, value: string | null) {
    const v = value ?? "";
    setForm((f) => ({ ...f, [key]: v }));
    setError("");
    if (key === "doctorId") loadSlots(v, form.date);
    if (key === "date") loadSlots(form.doctorId, v);
  }

  function resetAndClose() {
    setForm(emptyForm);
    setSlot(null);
    setSlotsState({ kind: "idle" });
    setError("");
    setOpen(false);
  }

  function handleSubmit() {
    if (!isValid || !slot) return;
    setError("");
    startSubmitting(async () => {
      const result = await createAppointment(orgSlug, {
        doctorId: form.doctorId,
        patientId: form.patientId,
        date: form.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        reason: form.reason,
        symptoms: form.symptoms,
      });
      if (!result.ok) {
        setError(result.error);
        // El bloque pudo haberse tomado en la carrera: refrescar la grilla.
        loadSlots(form.doctorId, form.date);
        return;
      }
      resetAndClose();
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? setOpen(true) : resetAndClose())}
    >
      <DialogTrigger render={<Button>Nueva cita</Button>} />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nueva cita</DialogTitle>
          <DialogDescription>
            Elegí doctor y fecha para ver los horarios disponibles. La cita se
            crea como pendiente de confirmación.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Doctor</Label>
            <Select
              items={doctorItems}
              value={form.doctorId}
              onValueChange={(v) => update("doctorId", v)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Seleccionar doctor" />
              </SelectTrigger>
              <SelectContent>
                {doctors.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Paciente</Label>
            <Select
              items={patientItems}
              value={form.patientId}
              onValueChange={(v) => update("patientId", v)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Seleccionar paciente" />
              </SelectTrigger>
              <SelectContent>
                {patients.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Fecha</Label>
            <Input
              id="date"
              type="date"
              min={todayISO}
              value={form.date}
              onChange={(e) => update("date", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Horario</Label>
            <div className="rounded-md border p-3">
              {slotsState.kind === "idle" && (
                <p className="text-sm text-muted-foreground">
                  Seleccioná doctor y fecha para ver los horarios.
                </p>
              )}
              {(slotsState.kind === "loading" || loadingSlots) &&
                slotsState.kind !== "ready" && (
                  <p className="text-sm text-muted-foreground">
                    Buscando horarios…
                  </p>
                )}
              {slotsState.kind === "closed" && !loadingSlots && (
                <p className="text-sm text-muted-foreground">
                  El doctor no atiende ese día.
                </p>
              )}
              {slotsState.kind === "full" && !loadingSlots && (
                <p className="text-sm text-muted-foreground">
                  No quedan horarios disponibles para ese día.
                </p>
              )}
              {slotsState.kind === "ready" && (
                <div className="grid grid-cols-3 gap-2">
                  {slotsState.slots.map((s) => {
                    const active =
                      slot?.startTime === s.startTime &&
                      slot?.endTime === s.endTime;
                    return (
                      <button
                        key={s.startTime}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSlot(active ? null : s)}
                        className={cn(
                          "rounded-md border px-2 py-1.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 outline-none",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "hover:bg-accent hover:text-accent-foreground"
                        )}
                      >
                        {s.startTime}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {slot && (
              <p className="text-sm text-muted-foreground">
                Bloque seleccionado: {slot.startTime} – {slot.endTime}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Motivo</Label>
            <Input
              id="reason"
              value={form.reason}
              onChange={(e) => update("reason", e.target.value)}
              placeholder="Consulta general…"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="symptoms">Síntomas</Label>
            <Textarea
              id="symptoms"
              value={form.symptoms}
              onChange={(e) => update("symptoms", e.target.value)}
              placeholder="Describir síntomas…"
            />
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleSubmit} disabled={!isValid || submitting}>
            {submitting ? "Guardando…" : "Guardar cita"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
