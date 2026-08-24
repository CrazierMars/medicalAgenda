// src/app/o/[slug]/config/page.tsx
// Configuración del portal: colores de marca de la organización.

import { notFound } from "next/navigation";
import { getOrgBySlug } from "@/lib/org";
import { DEFAULT_BRAND } from "@/lib/branding";
import { BrandConfigForm } from "@/components/org/brand-config-form";

export default async function ConfigPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const org = await getOrgBySlug(slug);
  if (!org) notFound();

  const initial = {
    brandPrimary: org.settings?.brandPrimary ?? DEFAULT_BRAND.brandPrimary,
    brandAccent: org.settings?.brandAccent ?? DEFAULT_BRAND.brandAccent,
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">Configuración</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Personalizá el portal de {org.hospitalName ?? org.name}.
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Colores de marca</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Elegí un color con buen contraste; el color del texto sobre el color
          primario se calcula automáticamente.
        </p>
        <div className="mt-4">
          <BrandConfigForm slug={slug} initial={initial} />
        </div>
      </section>
    </div>
  );
}
