import { Monto, Tarjeta, Vacio } from "@/components/ui";
import { BotonEnvio } from "@/components/boton-envio";
import { FormAccion } from "@/components/form-accion";
import { FotoProducto } from "@/components/foto-producto";
import { fecha } from "@/lib/formato";
import { urlFoto } from "@/lib/fotos";
import { restaurarCategoria, restaurarProducto } from "./actions";

type Producto = { id: number; nombre: string; precio: number; foto: string | null; eliminado_en: string | null };
type Categoria = { id: number; nombre: string; eliminado_en: string | null; productos: Producto[] };

// Botón de restaurar: no pide confirmación porque no borra nada
function Restaurar({ accion, id, children }: { accion: typeof restaurarProducto; id: number; children: React.ReactNode }) {
  return (
    <FormAccion accion={accion} className="shrink-0 max-sm:w-full" claseAviso="mt-2">
      <input type="hidden" name="id" value={id} />
      <BotonEnvio variante="secundario" pendiente="Restaurando…">
        {children}
      </BotonEnvio>
    </FormAccion>
  );
}

// Pestaña «Eliminados» de Productos y socios: lo archivado que el empleado puede restaurar.
// Vuelve tal como estaba (activo o inactivo, con su precio y su stock).
export function Eliminados({ eliminadas, conProductosEliminados }: { eliminadas: Categoria[]; conProductosEliminados: Categoria[] }) {
  if (!eliminadas.length && !conProductosEliminados.length) return <Vacio>No hay productos ni categorías eliminados</Vacio>;
  return (
    <>
      {eliminadas.map((cat) => {
        // Los que se eliminaron con la categoría vuelven con ella
        const conElla = cat.productos.filter((p) => p.eliminado_en === cat.eliminado_en).length;
        return (
          <Tarjeta key={cat.id} className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-medium text-stone-900 dark:text-stone-50">{cat.nombre}</h2>
              <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">
                Categoría eliminada el {fecha(cat.eliminado_en!)}
                {conElla > 0 && ` · vuelve con ${conElla === 1 ? "1 producto" : `${conElla} productos`}`}
              </p>
            </div>
            <Restaurar accion={restaurarCategoria} id={cat.id}>
              Restaurar categoría
            </Restaurar>
          </Tarjeta>
        );
      })}
      {conProductosEliminados.map((cat) => (
        <Tarjeta key={cat.id}>
          <h2 className="font-medium text-stone-900 dark:text-stone-50">{cat.nombre}</h2>
          <ul className="mt-3 divide-y divide-stone-100 border-t border-stone-100 dark:divide-stone-700 dark:border-stone-700">
            {cat.productos.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                <FotoProducto src={urlFoto(p.foto)} className="opacity-60" />
                <span className="min-w-0 flex-1">
                  <span className="block text-stone-900 dark:text-stone-50">{p.nombre}</span>
                  <span className="block text-xs text-stone-500 dark:text-stone-400">Eliminado el {fecha(p.eliminado_en!)}</span>
                </span>
                <Monto valor={p.precio} className="shrink-0 text-stone-900 dark:text-stone-50" />
                <Restaurar accion={restaurarProducto} id={p.id}>
                  Restaurar
                </Restaurar>
              </li>
            ))}
          </ul>
        </Tarjeta>
      ))}
    </>
  );
}
