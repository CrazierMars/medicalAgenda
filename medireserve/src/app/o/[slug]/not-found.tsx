// 404 dentro del portal: organización o recurso inexistente.
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
      <h2 className="text-lg font-semibold">
        No encontramos esta página u organización
      </h2>
      <p className="max-w-md text-sm text-muted-foreground">
        El enlace puede estar vencido o pertenecer a otro centro médico.
      </p>
      <Link href="/" className="text-sm text-primary hover:underline">
        Ir al inicio de MediReserve
      </Link>
    </div>
  );
}
