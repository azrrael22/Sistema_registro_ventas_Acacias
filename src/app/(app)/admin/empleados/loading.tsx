import { Esqueleto, Tarjeta, Titulo, cx } from "@/components/ui";
import { AvisoCargando, Linea } from "@/components/esqueletos";

// Cada empleado: nombre, documento y correo, sus botones y «Editar documento»
export default function CargandoEmpleados() {
  return (
    <>
      <Titulo>Empleados</Titulo>
      <AvisoCargando texto="Cargando empleados…" />
      <Tarjeta aria-hidden className="p-0">
        <ul className="divide-y divide-stone-100 dark:divide-stone-700">
          {["w-48", "w-40", "w-56", "w-44"].map((ancho) => (
            <li key={ancho} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
              <div className="flex min-w-0 flex-col gap-2">
                <Esqueleto className={cx("h-5 max-w-full rounded", ancho)} />
                <Esqueleto className="h-3.5 w-64 max-w-full rounded" />
              </div>
              <div className="flex gap-2">
                <Esqueleto className="h-10 w-28 rounded-lg pointer-coarse:h-11" />
                <Esqueleto className="h-10 w-24 rounded-lg pointer-coarse:h-11" />
              </div>
              <div className="basis-full">
                <Linea className="w-32" />
              </div>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </>
  );
}
