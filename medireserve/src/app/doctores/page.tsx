// Ruta antigua sin organización: redirige al selector de portales.
import { redirect } from "next/navigation";

export default function Page() {
  redirect("/");
}
