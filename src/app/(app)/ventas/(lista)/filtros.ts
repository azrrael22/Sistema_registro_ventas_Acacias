// Filtros de la lista de Ventas, en la URL: de quién son las ventas (?ver=) y de qué categoría
// (?categoria=). La categoría se valida con filtrarPorCategoria (lib/inventario).

// «Mis ventas» (undefined), «Mis categorías» o «Todas»
export type Vista = "categorias" | "todas" | undefined;

// "todas" es solo para admin; cualquier otro valor muestra «Mis ventas»
export function leerVista(ver: unknown, esAdmin: boolean): Vista {
  if (ver === "categorias") return ver;
  return ver === "todas" && esAdmin ? ver : undefined;
}

// El enlace a la lista con esos filtros
export function hrefVentas(vista: Vista, categoria?: number) {
  const params = new URLSearchParams();
  if (vista) params.set("ver", vista);
  if (categoria !== undefined) params.set("categoria", String(categoria));
  const consulta = params.toString();
  return consulta ? `/ventas?${consulta}` : "/ventas";
}
