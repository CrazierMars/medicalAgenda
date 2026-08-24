// src/app/o/[slug]/layout.tsx
// Layout del portal de una organización: resuelve la org por slug, inyecta
// sus colores de marca como variables CSS en :root y renderiza el header
// con navegación. Todo lo que cuelga de /o/[slug] hereda esto.

import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { getOrgBySlug } from "@/lib/org";
import { DEFAULT_BRAND, brandStyleTag } from "@/lib/branding";
import { OrgHeader } from "@/components/org/org-header";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const org = await getOrgBySlug(slug);
  if (!org) return {};
  return { title: org.hospitalName ?? org.name };
}

export default async function OrgLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const org = await getOrgBySlug(slug);
  if (!org) notFound();

  const brand = {
    brandPrimary: org.settings?.brandPrimary ?? DEFAULT_BRAND.brandPrimary,
    brandAccent: org.settings?.brandAccent ?? DEFAULT_BRAND.brandAccent,
  };

  return (
    <>
      {/* En :root (no en un wrapper) porque Dialog y Select se portalizan
          a document.body. brandStyleTag sanitiza los hex antes de emitir. */}
      <style>{brandStyleTag(brand)}</style>
      <OrgHeader orgName={org.hospitalName ?? org.name} slug={slug} />
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {children}
      </div>
    </>
  );
}
