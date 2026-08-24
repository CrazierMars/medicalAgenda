// src/components/org/brand-config-form.tsx
// Formulario de colores de marca con preview en vivo y aviso de contraste.
// El preview usa un wrapper con las variables (aquí no hay portales).

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateBrandColors } from "@/app/o/[slug]/config/actions";
import {
  brandStyle,
  contrastForeground,
  contrastRatio,
  type OrgBrand,
} from "@/lib/branding";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export function BrandConfigForm({
  slug,
  initial,
}: {
  slug: string;
  initial: OrgBrand;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<OrgBrand>(initial);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, startSaving] = useTransition();

  const ratio = contrastRatio(
    draft.brandPrimary,
    contrastForeground(draft.brandPrimary)
  );
  const lowContrast = ratio < 4.5;

  function update(key: keyof OrgBrand, value: string) {
    setDraft((d) => ({ ...d, [key]: value }));
    setSaved(false);
    setError("");
  }

  function handleSave() {
    setError("");
    startSaving(async () => {
      const result = await updateBrandColors(slug, draft);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="brandPrimary">Color primario</Label>
          <div className="flex items-center gap-3">
            <input
              id="brandPrimary"
              type="color"
              value={draft.brandPrimary}
              onChange={(e) => update("brandPrimary", e.target.value)}
              className="h-10 w-16 cursor-pointer rounded-md border"
              aria-describedby="brandPrimaryHint"
            />
            <code className="text-sm text-muted-foreground">
              {draft.brandPrimary}
            </code>
          </div>
          <p id="brandPrimaryHint" className="text-xs text-muted-foreground">
            Botones, enlaces y encabezado.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="brandAccent">Color de acento</Label>
          <div className="flex items-center gap-3">
            <input
              id="brandAccent"
              type="color"
              value={draft.brandAccent}
              onChange={(e) => update("brandAccent", e.target.value)}
              className="h-10 w-16 cursor-pointer rounded-md border"
              aria-describedby="brandAccentHint"
            />
            <code className="text-sm text-muted-foreground">
              {draft.brandAccent}
            </code>
          </div>
          <p id="brandAccentHint" className="text-xs text-muted-foreground">
            Insignias y detalles secundarios.
          </p>
        </div>
      </div>

      {lowContrast && (
        <p
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          Este color puede dificultar la lectura (contraste{" "}
          {ratio.toFixed(1)}:1, se recomienda al menos 4.5:1 — WCAG AA).
        </p>
      )}

      <div>
        <p className="mb-2 text-sm font-medium">Vista previa</p>
        <div
          style={brandStyle(draft)}
          className="space-y-4 rounded-xl border bg-background p-5"
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button>Nueva cita</Button>
            <Badge variant="secondary">Medicina General</Badge>
            <Badge variant="secondary">Pediatría</Badge>
            <a href="#" onClick={(e) => e.preventDefault()} className="text-sm text-primary hover:underline">
              Ver agenda →
            </a>
          </div>
          <Input placeholder="Campo de ejemplo (probá el foco)" />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {saved && !error && (
        <p role="status" className="text-sm text-muted-foreground">
          Colores guardados. El portal ya usa la nueva marca.
        </p>
      )}

      <Button onClick={handleSave} disabled={saving}>
        {saving ? "Guardando…" : "Guardar"}
      </Button>
    </div>
  );
}
