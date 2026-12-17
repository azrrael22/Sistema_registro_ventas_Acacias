import { Tarjeta, Titulo } from "@/components/ui";
import { AvisoCargando, EsqueletoCampos, EsqueletoFilas, Linea } from "@/components/esqueletos";

// Los títulos de las tarjetas van en gris: quien no es socio no las ve (ve un aviso en su lugar)
export default function CargandoInventario() {
  return (
    <>
      <Titulo>Inventario</Titulo>
      <AvisoCargando texto="Cargando inventario…" />
      <div className="grid gap-4 md:grid-cols-2 md:items-start">
        <Tarjeta aria-hidden>
          <Linea className="mb-5 w-40" />
          <EsqueletoCampos campos={4} />
        </Tarjeta>
        <Tarjeta aria-hidden>
          <Linea className="mb-2 w-28" />
          <EsqueletoFilas filas={4} />
        </Tarjeta>
        <Tarjeta aria-hidden className="md:col-span-2">
          <Linea className="mb-4 w-36" />
          <Linea className="w-20" />
          <EsqueletoFilas filas={3} detalle />
        </Tarjeta>
      </div>
    </>
  );
}
