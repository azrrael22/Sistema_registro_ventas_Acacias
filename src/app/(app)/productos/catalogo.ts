// Lo vigente y lo eliminado (archivado) del catálogo de «Productos y socios».

type ConEliminado = { eliminado_en: string | null };
type Categoria<P extends ConEliminado> = ConEliminado & { id: number; productos: P[] };

// `puedeRestaurar`: si el empleado puede restaurar lo de esa categoría (socio o admin).
// - vigentes: las categorías no eliminadas, cada una solo con sus productos no eliminados.
// - eliminadas: las categorías eliminadas que puede restaurar. Sus productos vuelven con ella.
// - conProductosEliminados: las categorías vigentes que puede restaurar y que tienen productos
//   eliminados, cada una solo con esos productos.
export function separarEliminados<P extends ConEliminado, C extends Categoria<P>>(
  categorias: C[],
  puedeRestaurar: (categoriaId: number) => boolean,
) {
  const vigentes = categorias.filter((c) => !c.eliminado_en);
  return {
    vigentes: vigentes.map((c) => ({ ...c, productos: c.productos.filter((p) => !p.eliminado_en) })),
    eliminadas: categorias.filter((c) => c.eliminado_en && puedeRestaurar(c.id)),
    conProductosEliminados: vigentes
      .filter((c) => puedeRestaurar(c.id))
      .map((c) => ({ ...c, productos: c.productos.filter((p) => p.eliminado_en) }))
      .filter((c) => c.productos.length),
  };
}

// Lo que pasa al eliminar una categoría (eliminar_categoria), dicho antes de confirmar.
// `productos`: cuántos productos vigentes tiene; se van con ella.
export function advertenciaEliminarCategoria(productos: number) {
  const conProductos =
    productos === 1 ? "Se elimina también su producto. " : productos > 1 ? `Se eliminan también sus ${productos} productos. ` : "";
  return (
    conProductos +
    "Si la categoría ya tiene ventas, inventario o retiros, queda en Eliminados y se puede restaurar; si no, se borra para siempre. " +
    "Si aún tiene saldo, retíralo antes. Los demás socios recibirán un aviso."
  );
}
