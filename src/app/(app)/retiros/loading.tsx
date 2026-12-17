import { Esqueleto, Tarjeta, Titulo } from "@/components/ui";
import { AvisoCargando, EsqueletoCampos, EsqueletoFilas, Linea } from "@/components/esqueletos";

// Los títulos de las tarjetas van en gris: quien no es socio no las ve (ve un aviso en su lugar)
export default function CargandoRetiros() {
  return (
    <>
      <Titulo>Retiros de dinero</Titulo>
      <AvisoCargando texto="Cargando saldos y retiros…" />
      <div className="grid gap-4 md:grid-cols-2 md:items-start">
        <Tarjeta aria-hidden>
          <Linea className="mb-5 w-36" />
          <EsqueletoCampos campos={3} />
        </Tarjeta>
        <Tarjeta aria-hidden>
          <Linea className="w-28" />
          <Esqueleto className="mt-2 h-8 w-40 rounded" />
          <EsqueletoFilas filas={2} punteada className="mt-4 border-t border-dashed border-stone-300 dark:border-stone-600" />
        </Tarjeta>
        <Tarjeta aria-hidden className="md:col-span-2">
          <Linea className="mb-4 w-32" />
          <Linea className="w-20" />
          <EsqueletoFilas filas={3} punteada detalle />
        </Tarjeta>
      </div>
    </>
  );
}
