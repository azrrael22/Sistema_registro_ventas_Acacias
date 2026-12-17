import Link from "next/link";
import { Esqueleto, Tarjeta, claseBoton } from "@/components/ui";
import { AvisoCargando, Linea } from "@/components/esqueletos";
import { IconoMas } from "@/components/iconos";

// Inicio vive en su grupo (inicio) para que este esqueleto no envuelva las demás pantallas: sin
// PPR, el prefetch se corta en el primer loading.tsx y las de adentro no se precargarían.
// «Registrar venta» ya va real: no depende de los datos.
export default function CargandoInicio() {
  return (
    <div className="flex flex-col gap-8">
      <AvisoCargando texto="Cargando tus sociedades…" />
      <Link href="/ventas/nueva" className={claseBoton("primario", "h-16 rounded-xl text-lg")}>
        <IconoMas /> Registrar venta
      </Link>

      <section>
        <h2 className="mb-3 text-lg font-medium text-stone-900 dark:text-stone-50">Mis sociedades</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <Tarjeta key={i} aria-hidden>
              <Esqueleto className="h-5 w-32 rounded" />
              <Linea className="mt-5 w-20" />
              <Esqueleto className="mt-2 h-8 w-40 rounded" />
              {/* El renglón del libro de cuentas: producto, puntos y stock */}
              <ul className="mt-5 flex flex-col border-t border-dashed border-stone-300 pt-2 dark:border-stone-600">
                {["w-28", "w-36", "w-24"].map((ancho) => (
                  <li key={ancho} className="flex items-center gap-2 py-2">
                    <Linea className={ancho} />
                    <span className="min-w-4 flex-1 border-b border-dotted border-stone-300 dark:border-stone-600" />
                    <Linea className="w-8" />
                  </li>
                ))}
              </ul>
            </Tarjeta>
          ))}
        </div>
      </section>
    </div>
  );
}
