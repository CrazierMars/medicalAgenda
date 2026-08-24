// src/components/appointments/agenda-filter.tsx
// Filtro de la agenda por doctor, vía query string (?doctor=id) para que la
// vista filtrada sea compartible por URL.

"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Option = { id: string; label: string };

const ALL = "__all__";

export function AgendaFilter({
  doctors,
  selected,
}: {
  doctors: Option[];
  selected: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const items: Record<string, string> = {
    [ALL]: "Todos los doctores",
    ...Object.fromEntries(doctors.map((d) => [d.id, d.label])),
  };

  function handleChange(value: string | null) {
    const id = value ?? ALL;
    router.push(id === ALL ? pathname : `${pathname}?doctor=${id}`);
  }

  return (
    <Select
      items={items}
      value={selected || ALL}
      onValueChange={handleChange}
    >
      <SelectTrigger aria-label="Filtrar por doctor">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>Todos los doctores</SelectItem>
        {doctors.map((d) => (
          <SelectItem key={d.id} value={d.id}>
            {d.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
