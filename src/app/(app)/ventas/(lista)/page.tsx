import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/server/supabase";
import { requerirEmpleadoActivo } from "@/server/sesion";
import { misProductos } from "@/server/consultas";
import { horaDe, porDia, tituloDia } from "@/lib/formato";
import { filtrarPorCategoria } from "@/lib/inventario";
import { Monto, Pestanas, Tiquete, Titulo, Vacio, claseBoton, cx } from "@/components/ui";
import { IconoMas } from "@/components/iconos";
import { hrefVentas, leerVista } from "./filtros";

export const metadata: Metadata = { title: "Ventas" };

export default async function VentasPage({ searchParams }: PageProps<"/ventas">) {
  const empleado = await requerirEmpleadoActivo();
  const { ver, categoria } = await searchParams;
  const vista = leerVista(ver, empleado.es_admin);
  const supabase = await createClient();

  // Las categorías del filtro salen de los productos vigentes: en «Mis categorías», los de sus
  // sociedades; si no, los de todo el catálogo (un producto vigente está en una categoría vigente).
  const productos: { id: number; categoria_id: number; categorias: { nombre: string } | null }[] =
    vista === "categorias"
      ? await misProductos(empleado.id)
      : (await supabase.from("productos").select("id, categoria_id, categorias(nombre)").is("eliminado_en", null).throwOnError()).data;
  const { categorias, elegida, visibles } = filtrarPorCategoria(productos, categoria);
  const ids = visibles.map((p) => p.id);
  const porProducto = vista === "categorias" || elegida !== undefined;

  // Filtro explícito: la RLS deja ver todas las ventas a un admin.
  // Con !inner solo llegan las ventas con ítems que pasan el filtro, y solo esos ítems.
  let consulta = supabase
    .from("ventas")
    .select("id, tipo, fecha, nota, empleado_id, venta_origen_id, empleados(nombre), venta_items!inner(id, cantidad, precio_unitario, precio_lista, productos(nombre))")
    .order("fecha", { ascending: false })
    .limit(100);
  if (!vista) consulta = consulta.eq("empleado_id", empleado.id);
  if (porProducto) consulta = consulta.in("venta_items.producto_id", ids);
  const { data: ventas } = porProducto && !ids.length ? { data: [] } : await consulta.throwOnError();
  const nombreElegida = categorias.find((c) => c.id === elegida)?.nombre;

  // Agrupadas por día, de la más reciente a la más antigua. Sin total diario: con el
  // límite de 100 ventas, el día más antiguo de la lista puede llegar incompleto.
  const dias = porDia(ventas ?? []);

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
      <Pestanas
        etiqueta="Ventas que se muestran"
        opciones={[
          // Al cambiar de vista se conserva la categoría; si la vista no la ofrece, se ven todas
          { href: hrefVentas(undefined, elegida), texto: "Mis ventas", activa: !vista },
          { href: hrefVentas("categorias", elegida), texto: "Mis categorías", activa: vista === "categorias" },
          ...(empleado.es_admin ? [{ href: hrefVentas("todas", elegida), texto: "Todas", activa: vista === "todas" }] : []),
        ]}
      />
      {/* Con una sola categoría, «Todas las categorías» y ella mostrarían lo mismo. No dice solo
          «Todas»: el admin ya tiene una pestaña «Todas» arriba. */}
      {categorias.length > 1 && (
        <Pestanas
          etiqueta="Categorías que se muestran"
          opciones={[
            { href: hrefVentas(vista), texto: "Todas las categorías", activa: elegida === undefined },
            ...categorias.map((c) => ({ href: hrefVentas(vista, c.id), texto: c.nombre, activa: elegida === c.id })),
          ]}
        />
      )}

      {!ventas?.length ? (
        <Vacio>
          {vista === "categorias" && !productos.length
            ? "Aún no eres socio de ninguna categoría"
            : `No hay ventas registradas${nombreElegida ? ` de ${nombreElegida}` : ""}`}
        </Vacio>
      ) : (
        <div className="flex flex-col gap-6">
          {dias.map(([dia, delDia]) => (
            <div key={dia}>
              <h2 className="mb-3 text-sm font-medium text-stone-600 dark:text-stone-400">{tituloDia(dia)}</h2>
              {/* Cada venta es su tiquete, como el que se ve al ingresar: encabezado, líneas, punteado y total */}
              <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {delDia.map((v) => {
                  const esDevolucion = v.tipo === "devolucion";
                  // En una devolución las líneas y el total salen en negativo, como en una nota crédito
                  const signo = esDevolucion ? -1 : 1;
                  const total = v.venta_items.reduce((t, i) => t + i.cantidad * Number(i.precio_unitario), 0);
                  return (
                    <li key={v.id}>
                      <Tiquete>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-medium text-stone-900 dark:text-stone-50">
                              {esDevolucion ? "Devolución" : "Venta"} #{v.id}
                              {v.venta_origen_id && <span className="font-normal text-stone-500 dark:text-stone-400"> de #{v.venta_origen_id}</span>}
                            </p>
                            <p className="text-xs text-stone-500 dark:text-stone-400">
                              {horaDe(v.fecha)} · {v.empleado_id === empleado.id ? "tú" : v.empleados?.nombre}
                            </p>
                          </div>
                          {/* La acción no es parte del tiquete: va en la letra de la app */}
                          {!esDevolucion && (
                            <Link
                              href={`/ventas/${v.id}/devolver`}
                              className="-my-2 -mr-2 shrink-0 rounded-md p-2 font-sans text-sm text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-emerald-700 pointer-coarse:-my-3 pointer-coarse:py-3 dark:text-stone-400 dark:hover:bg-stone-700 dark:hover:text-stone-50 dark:focus-visible:outline-emerald-500"
                            >
                              Registrar devolución
                            </Link>
                          )}
                        </div>

                        <ul className="mt-3 flex flex-col gap-1 border-t border-dashed border-stone-300 pt-3 dark:border-stone-600">
                          {v.venta_items.map((i) => (
                            <li key={i.id} className="flex justify-between gap-3">
                              <span className="min-w-0 text-stone-700 dark:text-stone-300">
                                {i.cantidad} × {i.productos?.nombre}
                              </span>
                              <span className="shrink-0 text-right text-stone-900 dark:text-stone-50">
                                {Number(i.precio_lista) > Number(i.precio_unitario) && (
                                  <>
                                    <s className="text-stone-500 dark:text-stone-400">
                                      <span className="sr-only">antes </span>
                                      <Monto valor={signo * i.cantidad * Number(i.precio_lista)} />
                                    </s>{" "}
                                  </>
                                )}
                                <Monto valor={signo * i.cantidad * Number(i.precio_unitario)} />
                              </span>
                            </li>
                          ))}
                        </ul>
                        <div className="mt-3 flex items-baseline justify-between border-t border-dashed border-stone-300 pt-3 dark:border-stone-600">
                          <span className="text-stone-600 dark:text-stone-400">Total</span>
                          <Monto
                            valor={signo * total}
                            className={cx("text-base font-medium", esDevolucion ? "text-amber-800 dark:text-amber-400" : "text-stone-900 dark:text-stone-50")}
                          />
                        </div>
                        {v.nota && <p className="mt-3 text-stone-500 dark:text-stone-400">“{v.nota}”</p>}
                      </Tiquete>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
