// Indicador de carga del portal de la organización.
export default function Loading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-3 text-muted-foreground">
      <span
        aria-hidden
        className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent"
      />
      Cargando…
    </div>
  );
}
