import type { Metadata } from "next";
import { createClient } from "@/server/supabase";
import { requerirEmpleadoActivo } from "@/server/sesion";
import { misProductos } from "@/server/consultas";
import { filtrarPorCategoria } from "@/lib/inventario";
import { Pestanas, Titulo } from "@/components/ui";
import { VistaInventario } from "./vista-inventario";

export const metadata: Metadata = { title: "Inventario" };

export default async function InventarioPage({ searchParams }: PageProps<"/inventario">) {
  const empleado = await requerirEmpleadoActivo();
  const { categoria } = await searchParams;
  const mios = await misProductos(empleado.id);
  // Los productos que no llevan inventario no tienen stock ni movimientos
  const { categorias, elegida, visibles } = filtrarPorCategoria(
    mios.filter((p) => p.maneja_inventario),
    categoria,
  );
  const ids = visibles.map((p) => p.id);
  const supabase = await createClient();
  const [{ data: stock }, { data: movimientos }] = await Promise.all([
    supabase.from("stock_producto").select("producto_id, stock").in("producto_id", ids).throwOnError(),
    supabase
      .from("inventario_movimientos")
      .select("id, tipo, cantidad, fecha, nota, productos(nombre), empleados(nombre)")
      .in("producto_id", ids)
      .order("fecha", { ascending: false })
      .limit(30)
      .throwOnError(),
  ]);

  return (
    <>
      <Titulo>Inventario</Titulo>
      {/* Con una sola categoría, «Todas» y ella mostrarían lo mismo */}
      {categorias.length > 1 && (
        <Pestanas
          etiqueta="Categorías que se muestran"
          opciones={[
            { href: "/inventario", texto: "Todas", activa: elegida === undefined },
            ...categorias.map((c) => ({ href: `/inventario?categoria=${c.id}`, texto: c.nombre, activa: elegida === c.id })),
          ]}
        />
      )}
      <VistaInventario esSocio={mios.length > 0} productos={visibles} stock={stock} movimientos={movimientos} />
    </>
  );
}
