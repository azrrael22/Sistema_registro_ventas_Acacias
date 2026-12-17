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

// El aviso cuando no hay ventas que mostrar. `sinSociedades`: en «Mis categorías», quien no es
// socio de ninguna; `categoria`: el nombre de la elegida, si hay una.
export function textoVacio(sinSociedades: boolean, categoria?: string) {
  if (sinSociedades) return "Aún no eres socio de ninguna categoría";
  return categoria ? `No hay ventas registradas de ${categoria}` : "No hay ventas registradas";
}
