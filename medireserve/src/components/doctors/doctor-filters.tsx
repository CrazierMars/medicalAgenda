// src/components/doctors/doctor-filters.tsx
// Barra de filtros de doctores. Los cuatro selects se encadenan: cada uno
// solo ofrece opciones compatibles con lo ya elegido, y al cambiar una
// selección se podan las que quedaron incompatibles. Todo va a la URL.

"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import type { Catalog } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Current = {
  q: string;
  cat?: string;
  esp?: string;
  enf?: string;
  sin?: string;
};

type Params = { q: string; cat: string; esp: string; enf: string; sin: string };

const ALL = "__all__";

function computeOptions(catalog: Catalog, p: Params) {
  const specialties = p.cat
    ? catalog.specialties.filter((s) => s.categoryId === p.cat)
    : catalog.specialties;

  // Enfermedades compatibles con especialidad/categoría y con el síntoma.
  const specialtyScope = p.esp
    ? catalog.specialties.filter((s) => s.id === p.esp)
    : specialties;
  const scopeIds = new Set(specialtyScope.map((s) => s.id));
  let conditions = catalog.conditions.filter((c) =>
    c.specialtyIds.some((id) => scopeIds.has(id))
  );
  if (p.sin) {
    conditions = conditions.filter((c) => c.symptomIds.includes(p.sin));
  }

  // Síntomas: los de la enfermedad elegida, o la unión de las enfermedades
  // visibles (así categoría/especialidad también acotan los síntomas).
  const symptomSource = p.enf
    ? catalog.conditions.filter((c) => c.id === p.enf)
    : conditions;
  const symptomIds = new Set(symptomSource.flatMap((c) => c.symptomIds));
  const symptoms = catalog.symptoms.filter((s) => symptomIds.has(s.id));

  return { specialties, conditions, symptoms };
}

// Poda determinista: toda selección que ya no esté entre sus opciones se
// borra, en orden esp → enf → sin (cada borrado re-habilita a los siguientes).
function prune(catalog: Catalog, p: Params): Params {
  const next = { ...p };
  let opts = computeOptions(catalog, next);
  if (next.esp && !opts.specialties.some((s) => s.id === next.esp)) {
    next.esp = "";
    opts = computeOptions(catalog, next);
  }
  if (next.enf && !opts.conditions.some((c) => c.id === next.enf)) {
    next.enf = "";
    opts = computeOptions(catalog, next);
  }
  if (next.sin && !opts.symptoms.some((s) => s.id === next.sin)) {
    next.sin = "";
  }
  return next;
}

function toUrl(pathname: string, p: Params): string {
  const sp = new URLSearchParams();
  if (p.q) sp.set("q", p.q);
  if (p.cat) sp.set("cat", p.cat);
  if (p.esp) sp.set("esp", p.esp);
  if (p.enf) sp.set("enf", p.enf);
  if (p.sin) sp.set("sin", p.sin);
  const qs = sp.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function DoctorFilters({
  catalog,
  current,
}: {
  catalog: Catalog;
  current: Current;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const params: Params = {
    q: current.q,
    cat: current.cat ?? "",
    esp: current.esp ?? "",
    enf: current.enf ?? "",
    sin: current.sin ?? "",
  };

  const options = useMemo(
    () => computeOptions(catalog, params),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalog, params.cat, params.esp, params.enf, params.sin]
  );

  // Texto libre con debounce; replace para no llenar el historial.
  // syncedQ = el q que la URL tiene ahora mismo (adoptado durante el render).
  const [text, setText] = useState(current.q);
  const [syncedQ, setSyncedQ] = useState(current.q);
  if (syncedQ !== current.q) {
    // La URL cambió (back/forward o navegación propia completada). Solo se
    // pisa el texto si el usuario no está a mitad de edición.
    if (text === syncedQ) setText(current.q);
    setSyncedQ(current.q);
  }
  useEffect(() => {
    if (text === syncedQ) return;
    const timer = setTimeout(() => {
      router.replace(toUrl(pathname, { ...params, q: text.trim() }), {
        scroll: false,
      });
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, syncedQ]);

  function applyChange(key: "cat" | "esp" | "enf" | "sin", value: string) {
    const next = prune(catalog, { ...params, [key]: value });
    router.push(toUrl(pathname, next), { scroll: false });
  }

  const hasFilters = Boolean(
    params.q || params.cat || params.esp || params.enf || params.sin
  );

  const selectDefs = [
    {
      key: "cat" as const,
      label: "Categoría",
      all: "Todas las categorías",
      value: params.cat,
      options: catalog.categories,
    },
    {
      key: "esp" as const,
      label: "Especialidad",
      all: "Todas las especialidades",
      value: params.esp,
      options: options.specialties,
    },
    {
      key: "enf" as const,
      label: "Enfermedad",
      all: "Todas las enfermedades",
      value: params.enf,
      options: options.conditions,
    },
    {
      key: "sin" as const,
      label: "Síntoma",
      all: "Todos los síntomas",
      value: params.sin,
      options: options.symptoms,
    },
  ];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-full sm:w-64">
          <Label htmlFor="doctor-search" className="sr-only">
            Buscar doctor
          </Label>
          <Input
            id="doctor-search"
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Buscar por nombre o descripción…"
          />
        </div>

        {selectDefs.map((def) => {
          const items: Record<string, string> = {
            [ALL]: def.all,
            ...Object.fromEntries(def.options.map((o) => [o.id, o.name])),
          };
          return (
            <Select
              key={def.key}
              items={items}
              value={items[def.value] ? def.value || ALL : ALL}
              onValueChange={(v) =>
                applyChange(def.key, v && v !== ALL ? v : "")
              }
            >
              <SelectTrigger aria-label={`Filtrar por ${def.label.toLowerCase()}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{def.all}</SelectItem>
                {def.options.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        })}

        {hasFilters && (
          <Button
            variant="ghost"
            onClick={() => router.push(pathname, { scroll: false })}
          >
            <X data-icon="inline-start" />
            Limpiar filtros
          </Button>
        )}
      </div>
    </div>
  );
}
