// src/lib/org.ts
// Resolución de la organización a partir del slug de la URL.
// cache() dedupe la consulta entre layout, generateMetadata y páginas
// dentro de un mismo request.

import { cache } from "react";
import { prisma } from "@/lib/prisma";

export const getOrgBySlug = cache(async (slug: string) =>
  prisma.organization.findUnique({
    where: { slug },
    include: { settings: true },
  })
);
