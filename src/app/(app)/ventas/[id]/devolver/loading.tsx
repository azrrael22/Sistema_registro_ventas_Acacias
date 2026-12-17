import { Esqueleto, Tarjeta } from "@/components/ui";
import { AvisoCargando, EsqueletoCampos, Linea } from "@/components/esqueletos";

// El título lleva el número de la venta, que aquí no se conoce: va en gris como lo demás
export default function CargandoDevolucion() {
  return (
    <>
      <AvisoCargando texto="Cargando la venta…" />
      <Esqueleto className="mb-6 h-8 w-72 max-w-full rounded" />
      <Tarjeta aria-hidden>
        <Linea className="w-full max-w-md" />
        <ul className="mt-4 divide-y divide-stone-100 border-y border-stone-100 dark:divide-stone-700 dark:border-stone-700">
          {["w-32", "w-40"].map((ancho) => (
            <li key={ancho} className="flex items-center justify-between gap-4 py-3">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Linea className={ancho} />
                <Esqueleto className="h-3 w-48 max-w-full rounded" />
              </div>
              <Esqueleto className="h-10 w-20 shrink-0 rounded-lg pointer-coarse:h-11" />
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <EsqueletoCampos campos={1} botonCorto />
        </div>
      </Tarjeta>
    </>
  );
}
