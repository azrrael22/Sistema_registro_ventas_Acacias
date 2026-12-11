import "server-only";
import { createClient } from "@/server/supabase";

// Ids de las categorías vigentes (no eliminadas) donde el empleado es socio activo.
export async function misCategorias(empleadoId: string) {
  const supabase = await createClient();
  const { data: socios } = await supabase
    .from("socios")
    .select("categoria_id, categorias!inner(eliminado_en)")
    .eq("empleado_id", empleadoId)
    .eq("activo", true)
    .is("categorias.eliminado_en", null)
    .throwOnError();
  return socios.map((s) => s.categoria_id);
}

// Productos vigentes (no eliminados) de las categorías donde el empleado es socio activo.
export async function misProductos(empleadoId: string) {
  const categorias = await misCategorias(empleadoId);
  if (!categorias.length) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("productos")
    .select("id, nombre, precio, activo, maneja_inventario, categoria_id, categorias(nombre)")
    .in("categoria_id", categorias)
    .is("eliminado_en", null)
    .order("nombre")
    .throwOnError();
  return data;
}
