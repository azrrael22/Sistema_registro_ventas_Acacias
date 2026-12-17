import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/server/supabase";
import { requerirEmpleadoActivo } from "@/server/sesion";
import { misProductos } from "@/server/consultas";
import { porDia, tituloDia } from "@/lib/formato";
import { filtrarPorCategoria } from "@/lib/inventario";
import { Pestanas, Titulo, Vacio, claseBoton } from "@/components/ui";
import { IconoMas } from "@/components/iconos";
import { type Vista, hrefVentas, leerVista, textoVacio } from "./filtros";
import { TiqueteVenta } from "./tiquete-venta";

export const metadata: Metadata = { title: "Ventas" };

// Las categorías del filtro salen de los productos vigentes: en «Mis categorías», los de sus
// sociedades; si no, los de todo el catálogo (un producto vigente está en una categoría vigente).
// `ids`: los productos cuyas ventas se muestran; undefined si no se filtra por producto («Mis
// ventas» y «Todas» sin categoría elegida), así ahí salen también las de productos eliminados.
async function filtroCategorias(vista: Vista, empleadoId: string, categoria: unknown) {
  const supabase = await createClient();
  const productos: { id: number; categoria_id: number; categorias: { nombre: string } | null }[] =
    vista === "categorias"
      ? await misProductos(empleadoId)
      : (await supabase.from("productos").select("id, categoria_id, categorias(nombre)").is("eliminado_en", null).throwOnError()).data;
  const { categorias, elegida, visibles } = filtrarPorCategoria(productos, categoria);
  return {
    categorias,
    elegida,
    nombreElegida: categorias.find((c) => c.id === elegida)?.nombre,
    ids: vista === "categorias" || elegida !== undefined ? visibles.map((p) => p.id) : undefined,
    sinSociedades: vista === "categorias" && !productos.length,
  };
}

// Las 100 ventas más recientes que se muestran.
// Filtro explícito: la RLS deja ver todas las ventas a un admin.
// Con !inner solo llegan las ventas con ítems que pasan el filtro, y solo esos ítems.
async function cargarVentas(vista: Vista, empleadoId: string, ids: number[] | undefined) {
  if (ids?.length === 0) return [];
  const supabase = await createClient();
  let consulta = supabase
    .from("ventas")
    .select("id, tipo, fecha, nota, empleado_id, venta_origen_id, empleados(nombre), venta_items!inner(id, cantidad, precio_unitario, precio_lista, productos(nombre))")
    .order("fecha", { ascending: false })
    .limit(100);
  if (!vista) consulta = consulta.eq("empleado_id", empleadoId);
  if (ids) consulta = consulta.in("venta_items.producto_id", ids);
  return (await consulta.throwOnError()).data;
}

export default async function VentasPage({ searchParams }: PageProps<"/ventas">) {
  const empleado = await requerirEmpleadoActivo();
  const { ver, categoria } = await searchParams;
  const vista = leerVista(ver, empleado.es_admin);
  const { categorias, elegida, nombreElegida, ids, sinSociedades } = await filtroCategorias(vista, empleado.id, categoria);
  const ventas = await cargarVentas(vista, empleado.id, ids);

  // Agrupadas por día, de la más reciente a la más antigua. Sin total diario: con el
  // límite de 100 ventas, el día más antiguo de la lista puede llegar incompleto.
  const dias = porDia(ventas);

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

      {!ventas.length ? (
        <Vacio>{textoVacio(sinSociedades, nombreElegida)}</Vacio>
      ) : (
        <div className="flex flex-col gap-6">
          {dias.map(([dia, delDia]) => (
            <div key={dia}>
              <h2 className="mb-3 text-sm font-medium text-stone-600 dark:text-stone-400">{tituloDia(dia)}</h2>
              <ul className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {delDia.map((v) => (
                  <li key={v.id}>
                    <TiqueteVenta venta={v} empleadoId={empleado.id} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
