import Link from "next/link";
import { Esqueleto, Tiquete, Titulo, claseBoton } from "@/components/ui";
import { AvisoCargando, EsqueletoPestanas, Linea } from "@/components/esqueletos";
import { IconoMas } from "@/components/iconos";

// La lista va en su grupo (lista) para que este esqueleto no envuelva Vender ni Devolución, que
// tienen el suyo. Cada venta es su tiquete, con las líneas en gris.
export default function CargandoVentas() {
  return (
    <>
      <Titulo
        accion={
          <Link href="/ventas/nueva" className={claseBoton("primario")}>
            <IconoMas /> Registrar venta
          </Link>
        }
      >
        Ventas
      </Titulo>
      <AvisoCargando texto="Cargando ventas…" />
      <EsqueletoPestanas className="w-64" />
      {/* La fila de categorías, que casi siempre está (se oculta con una sola) */}
      <EsqueletoPestanas className="w-96" />

      <div aria-hidden>
        <Linea className="mb-3 w-24" />
        <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {["w-32", "w-40", "w-28"].map((ancho) => (
            <li key={ancho}>
              <Tiquete>
                <Linea className="w-24" />
                <Esqueleto className="mt-1.5 h-3 w-20 rounded" />
                <div className="mt-3 flex flex-col gap-2 border-t border-dashed border-stone-300 pt-3 dark:border-stone-600">
                  {[ancho, "w-24"].map((a) => (
                    <div key={a} className="flex justify-between gap-3">
                      <Linea className={a} />
                      <Linea className="w-16" />
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex justify-between border-t border-dashed border-stone-300 pt-3 dark:border-stone-600">
                  <Linea className="w-10" />
                  <Linea className="w-20" />
                </div>
              </Tiquete>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
