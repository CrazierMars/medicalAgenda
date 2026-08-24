// src/lib/branding.ts
// Colores de marca por organización. Funciones puras, importables desde
// Server y Client Components (el preview del config las usa en el cliente).
//
// Nota: la app no tiene toggle de dark mode (.dark nunca se aplica), así que
// los overrides de marca solo cubren el tema claro. Si en una fase futura se
// agrega dark mode, habrá que derivar también una variante .dark.

import type { CSSProperties } from "react";

export const HEX_RE = /^#[0-9a-f]{6}$/i;

export const DEFAULT_BRAND = {
  brandPrimary: "#155dfc",
  brandAccent: "#00a63e",
};

export type OrgBrand = {
  brandPrimary: string;
  brandAccent: string;
};

function sanitize(brand: OrgBrand): OrgBrand {
  return {
    brandPrimary: HEX_RE.test(brand.brandPrimary)
      ? brand.brandPrimary
      : DEFAULT_BRAND.brandPrimary,
    brandAccent: HEX_RE.test(brand.brandAccent)
      ? brand.brandAccent
      : DEFAULT_BRAND.brandAccent,
  };
}

// Luminancia relativa WCAG de un color #rrggbb (0 = negro, 1 = blanco)
function relativeLuminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

// Texto negro o blanco según qué contrasta mejor sobre el color dado
export function contrastForeground(hex: string): string {
  return relativeLuminance(hex) > 0.45 ? "#171717" : "#ffffff";
}

// Razón de contraste WCAG entre dos colores hex (1..21)
export function contrastRatio(hexA: string, hexB: string): number {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  const [light, dark] = la >= lb ? [la, lb] : [lb, la];
  return (light + 0.05) / (dark + 0.05);
}

// Variables CSS que sobreescriben el tema base. Los neutros (background,
// card, muted, border, input) se dejan intactos para garantizar legibilidad.
export function brandCssVars(brand: OrgBrand): Record<string, string> {
  const { brandPrimary: p, brandAccent: a } = sanitize(brand);
  return {
    "--primary": p,
    "--primary-foreground": contrastForeground(p),
    "--ring": p,
    "--accent": `color-mix(in oklab, ${p} 10%, white)`,
    "--accent-foreground": `color-mix(in oklab, ${p} 60%, black)`,
    "--secondary": `color-mix(in oklab, ${a} 14%, white)`,
    "--secondary-foreground": `color-mix(in oklab, ${a} 55%, black)`,
  };
}

// String ":root{...}" para el <style> del layout de la organización.
// Debe ir en :root (no en un wrapper) porque Dialog y Select se portalizan
// a document.body, fuera de cualquier contenedor del layout.
export function brandStyleTag(brand: OrgBrand): string {
  const vars = brandCssVars(brand);
  const body = Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(";");
  return `:root{${body}}`;
}

// Las mismas variables como objeto de estilo, para el preview en vivo del
// formulario de configuración (ahí no hay portales, un wrapper alcanza).
export function brandStyle(brand: OrgBrand): CSSProperties {
  return brandCssVars(brand) as CSSProperties;
}
