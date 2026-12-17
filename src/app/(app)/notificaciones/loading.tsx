import { Esqueleto, Tarjeta, Titulo } from "@/components/ui";
import { AvisoCargando, Linea } from "@/components/esqueletos";

// Cada notificación: su ícono, el título, el mensaje y la fecha
export default function CargandoNotificaciones() {
  return (
    <>
      <Titulo>Notificaciones</Titulo>
      <AvisoCargando texto="Cargando notificaciones…" />
      <Tarjeta aria-hidden className="overflow-hidden p-0">
        <ul className="divide-y divide-stone-100 dark:divide-stone-700">
          {["w-40", "w-32", "w-48", "w-36", "w-44"].map((ancho) => (
            <li key={ancho} className="flex gap-3 px-4 py-4 sm:px-5">
              <Esqueleto className="size-9 shrink-0 rounded-lg" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Linea className={ancho} />
                <Linea className="w-full max-w-sm" />
                <Esqueleto className="h-3 w-24 rounded" />
              </div>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </>
  );
}
