// src/app/o/[slug]/config/actions.ts
// Server Action para guardar los colores de marca de la organización.
// TODO Fase 2 (auth): exigir rol org_admin antes de permitir cambios.

"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { HEX_RE } from "@/lib/branding";

export type UpdateBrandResult = { ok: true } | { ok: false; error: string };

export async function updateBrandColors(
  orgSlug: string,
  colors: { brandPrimary: string; brandAccent: string }
): Promise<UpdateBrandResult> {
  if (!HEX_RE.test(colors.brandPrimary) || !HEX_RE.test(colors.brandAccent)) {
    return { ok: false, error: "Color inválido. Usá el formato #rrggbb." };
  }

  const org = await prisma.organization.findUnique({
    where: { slug: orgSlug },
  });
  if (!org) return { ok: false, error: "Organización no encontrada." };

  // upsert: cubre organizaciones que aún no tienen fila de settings.
  await prisma.orgSettings.upsert({
    where: { organizationId: org.id },
    update: colors,
    create: { organizationId: org.id, ...colors },
  });

  // "layout" para refrescar el <style> del layout en todo el subárbol.
  revalidatePath(`/o/${orgSlug}`, "layout");
  return { ok: true };
}
