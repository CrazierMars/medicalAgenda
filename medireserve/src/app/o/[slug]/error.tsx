// Error boundary del portal de la organización.
"use client";

import { Button } from "@/components/ui/button";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
      <h2 className="text-lg font-semibold">Algo salió mal</h2>
      <p className="max-w-md text-sm text-muted-foreground">
        Ocurrió un error al cargar esta sección. Podés intentar de nuevo; si el
        problema continúa, contactá al administrador del portal.
      </p>
      <Button onClick={reset}>Reintentar</Button>
    </div>
  );
}
