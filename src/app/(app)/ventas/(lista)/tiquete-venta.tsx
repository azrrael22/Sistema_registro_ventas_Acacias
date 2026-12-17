import Link from "next/link";
import { horaDe } from "@/lib/formato";
import { Monto, Tiquete, cx } from "@/components/ui";

// Lo que trae la consulta de la lista de Ventas para cada venta y cada ítem
type ItemLista = { id: number; cantidad: number; precio_unitario: number; precio_lista: number; productos: { nombre: string } | null };
export type VentaLista = {
  id: number;
  tipo: string;
  fecha: string;
  nota: string | null;
  empleado_id: string;
  venta_origen_id: number | null;
  empleados: { nombre: string } | null;
  venta_items: ItemLista[];
};

// En una devolución las líneas y el total salen en negativo, como en una nota crédito
const VENTA = { titulo: "Venta", signo: 1, claseTotal: "text-stone-900 dark:text-stone-50" };
const DEVOLUCION = { titulo: "Devolución", signo: -1, claseTotal: "text-amber-800 dark:text-amber-400" };

// Cada venta es su tiquete, como el que se ve al ingresar: encabezado, líneas, punteado y total.
// `empleadoId`: quien mira la lista; sus ventas dicen «tú».
export function TiqueteVenta({ venta, empleadoId }: { venta: VentaLista; empleadoId: string }) {
  const esDevolucion = venta.tipo === "devolucion";
  const { titulo, signo, claseTotal } = esDevolucion ? DEVOLUCION : VENTA;
  const total = venta.venta_items.reduce((t, i) => t + i.cantidad * Number(i.precio_unitario), 0);
  return (
    <Tiquete>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-stone-900 dark:text-stone-50">
            {titulo} #{venta.id}
            {venta.venta_origen_id && <span className="font-normal text-stone-500 dark:text-stone-400"> de #{venta.venta_origen_id}</span>}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {horaDe(venta.fecha)} · {venta.empleado_id === empleadoId ? "tú" : venta.empleados?.nombre}
          </p>
        </div>
        {/* La acción no es parte del tiquete: va en la letra de la app */}
        {!esDevolucion && (
          <Link
            href={`/ventas/${venta.id}/devolver`}
            className="-my-2 -mr-2 shrink-0 rounded-md p-2 font-sans text-sm text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-emerald-700 pointer-coarse:-my-3 pointer-coarse:py-3 dark:text-stone-400 dark:hover:bg-stone-700 dark:hover:text-stone-50 dark:focus-visible:outline-emerald-500"
          >
            Registrar devolución
          </Link>
        )}
      </div>

      <ul className="mt-3 flex flex-col gap-1 border-t border-dashed border-stone-300 pt-3 dark:border-stone-600">
        {venta.venta_items.map((i) => (
          <LineaVenta key={i.id} item={i} signo={signo} />
        ))}
      </ul>
      <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-stone-300 pt-3 dark:border-stone-600">
        <span className="text-stone-600 dark:text-stone-400">Total</span>
        <Monto valor={signo * total} className={cx("text-base font-medium", claseTotal)} />
      </div>
      {venta.nota && <p className="mt-3 text-stone-500 dark:text-stone-400">“{venta.nota}”</p>}
    </Tiquete>
  );
}

// Un producto de la venta: cantidad × nombre y su monto; con descuento, antes el precio de lista tachado
function LineaVenta({ item, signo }: { item: ItemLista; signo: number }) {
  return (
    <li className="flex justify-between gap-3">
      <span className="min-w-0 text-stone-700 dark:text-stone-300">
        {item.cantidad} × {item.productos?.nombre}
      </span>
      <span className="shrink-0 text-right text-stone-900 dark:text-stone-50">
        {Number(item.precio_lista) > Number(item.precio_unitario) && (
          <>
            <s className="text-stone-500 dark:text-stone-400">
              <span className="sr-only">antes </span>
              <Monto valor={signo * item.cantidad * Number(item.precio_lista)} />
            </s>{" "}
          </>
        )}
        <Monto valor={signo * item.cantidad * Number(item.precio_unitario)} />
      </span>
    </li>
  );
}
