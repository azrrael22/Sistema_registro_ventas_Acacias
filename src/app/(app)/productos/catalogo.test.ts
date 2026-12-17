import { describe, expect, test } from "vitest";
import { advertenciaEliminarCategoria, separarEliminados } from "./catalogo";

const ayer = "2026-12-09T15:00:00Z";
const producto = (id: number, eliminado_en: string | null = null) => ({ id, eliminado_en });
const snacks = { id: 1, eliminado_en: null, productos: [producto(10), producto(11, ayer)] };
const bebidas = { id: 2, eliminado_en: null, productos: [producto(20, ayer)] };
const dulces = { id: 3, eliminado_en: ayer, productos: [producto(30, ayer)] };
const catalogo = [snacks, bebidas, dulces];
const todo = () => true;

describe("separarEliminados", () => {
  test("lo vigente sin nada eliminado", () => {
    expect(separarEliminados(catalogo, todo).vigentes).toEqual([
      { ...snacks, productos: [producto(10)] },
      { ...bebidas, productos: [] },
    ]);
  });

  test("las categorías eliminadas, con sus productos", () => {
    expect(separarEliminados(catalogo, todo).eliminadas).toEqual([dulces]);
  });

  test("los productos eliminados de las categorías vigentes, agrupados", () => {
    expect(separarEliminados(catalogo, todo).conProductosEliminados).toEqual([
      { ...snacks, productos: [producto(11, ayer)] },
      { ...bebidas, productos: [producto(20, ayer)] },
    ]);
  });

  test("lo eliminado solo de las categorías que puede restaurar", () => {
    const { vigentes, eliminadas, conProductosEliminados } = separarEliminados(catalogo, (id) => id === 2);
    expect(vigentes).toHaveLength(2);
    expect(eliminadas).toEqual([]);
    expect(conProductosEliminados.map((c) => c.id)).toEqual([2]);
  });

  test("sin nada eliminado", () => {
    expect(separarEliminados([{ ...snacks, productos: [producto(10)] }], todo)).toMatchObject({ eliminadas: [], conProductosEliminados: [] });
  });
});

describe("advertenciaEliminarCategoria", () => {
  const resto =
    "Si la categoría ya tiene ventas, inventario o retiros, queda en Eliminados y se puede restaurar; si no, se borra para siempre. " +
    "Si aún tiene saldo, retíralo antes. Los demás socios recibirán un aviso.";

  test("sin productos no los menciona", () => {
    expect(advertenciaEliminarCategoria(0)).toBe(resto);
  });

  test("con un producto, en singular", () => {
    expect(advertenciaEliminarCategoria(1)).toBe(`Se elimina también su producto. ${resto}`);
  });

  test("con varios productos, cuántos", () => {
    expect(advertenciaEliminarCategoria(3)).toBe(`Se eliminan también sus 3 productos. ${resto}`);
  });
});
