import { Esqueleto, Tarjeta } from "@/components/ui";
import { AvisoCargando, EsqueletoPestanas, Linea } from "@/components/esqueletos";
import { TituloProductos } from "./titulo-productos";

// Cada categoría con su encabezado (nombre, resumen, socios y el botón) y sus productos con foto
export default function CargandoProductos() {
  return (
    <>
      <TituloProductos />
      <AvisoCargando texto="Cargando productos…" />
      <EsqueletoPestanas className="w-96" />
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        {[0, 1].map((i) => (
          <Tarjeta key={i} aria-hidden>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 sm:flex-1">
                <Esqueleto className="h-5 w-32 rounded" />
                <Esqueleto className="mt-2 h-3.5 w-52 max-w-full rounded" />
                <div className="mt-3 flex items-center gap-1.5">
                  <Linea className="w-12" />
                  <Esqueleto className="h-5 w-16 rounded-md" />
                  <Esqueleto className="h-5 w-20 rounded-md" />
                </div>
              </div>
              <Esqueleto className="h-10 w-28 rounded-lg pointer-coarse:h-11 max-sm:w-full" />
            </div>
            <ul className="mt-4 divide-y divide-stone-100 border-t border-stone-100 dark:divide-stone-700 dark:border-stone-700">
              {["w-32", "w-40", "w-28"].map((ancho) => (
                <li key={ancho} className="flex items-center gap-3 py-3">
                  <Esqueleto className="size-10 shrink-0 rounded-lg" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <Linea className={ancho} />
                    <Esqueleto className="h-3 w-16 rounded" />
                  </div>
                  <Linea className="w-16 shrink-0" />
                </li>
              ))}
            </ul>
          </Tarjeta>
        ))}
      </div>
    </>
  );
}
