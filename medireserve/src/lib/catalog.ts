// src/lib/catalog.ts
// Catálogo médico compartido (Categoría / Especialidad / Enfermedad / Síntoma)
// en una estructura compacta y serializable para que el cliente pueda
// encadenar los filtros sin más queries. Son ~37 filas en total.
// cache() dedupe la carga dentro de un mismo request.

import { cache } from "react";
import { prisma } from "@/lib/prisma";

export type Catalog = {
  categories: { id: string; name: string }[];
  specialties: {
    id: string;
    name: string;
    categoryId: string | null;
    conditionIds: string[];
  }[];
  conditions: {
    id: string;
    name: string;
    specialtyIds: string[];
    symptomIds: string[];
  }[];
  symptoms: { id: string; name: string }[];
};

export const getCatalog = cache(async (): Promise<Catalog> => {
  const [categories, specialties, conditions, symptoms] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.specialty.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        categoryId: true,
        conditions: { select: { id: true } },
      },
    }),
    prisma.condition.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        specialties: { select: { id: true } },
        symptoms: { select: { id: true } },
      },
    }),
    prisma.symptom.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return {
    categories,
    specialties: specialties.map((s) => ({
      id: s.id,
      name: s.name,
      categoryId: s.categoryId,
      conditionIds: s.conditions.map((c) => c.id),
    })),
    conditions: conditions.map((c) => ({
      id: c.id,
      name: c.name,
      specialtyIds: c.specialties.map((s) => s.id),
      symptomIds: c.symptoms.map((s) => s.id),
    })),
    symptoms,
  };
});
