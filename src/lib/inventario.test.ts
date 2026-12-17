import { describe, expect, test } from "vitest";
import { filtrarPorCategoria, leerMovimiento, mensajeConteo } from "@/lib/inventario";
import { formulario } from "@/test/formularios";

const movimiento = (campos: Record<string, string>) => leerMovimiento(formulario({ producto_id: "7", ...campos }));

describe("leerMovimiento: conteo físico", () => {
  test.each(["0", "12"])("cuenta %s unidades", (cantidad) => {
    expect(movimiento({ tipo: "conteo", cantidad, nota: " " })).toEqual({ tipo: "conteo", producto_id: 7, contadas: Number(cantidad), nota: null });
  });

  test.each(["-1", "2.5", "", "abc"])("«%s» no es un conteo", (cantidad) => {
    expect(movimiento({ tipo: "conteo", cantidad })).toEqual({ error: "Escribe cuántas unidades contaste (0 o más)" });
  });
});

describe("leerMovimiento: entrada y ajuste", () => {
  test("una entrada positiva, con nota", () => {
    expect(movimiento({ tipo: "entrada", cantidad: "24", nota: " pedido del lunes " })).toEqual({
      tipo: "entrada",
      producto_id: 7,
      cantidad: 24,
      nota: "pedido del lunes",
    });
  });

  test("sin tipo es una entrada", () => {
    expect(movimiento({ cantidad: "3" })).toEqual({ tipo: "entrada", producto_id: 7, cantidad: 3, nota: null });
  });

  test("un ajuste puede restar", () => {
    expect(movimiento({ tipo: "ajuste", cantidad: "-2" })).toEqual({ tipo: "ajuste", producto_id: 7, cantidad: -2, nota: null });
  });

  test("una entrada no puede restar", () => {
    expect(movimiento({ tipo: "entrada", cantidad: "-2" })).toEqual({ error: "Una entrada debe ser positiva. Usa un ajuste para restar." });
  });

  test.each([
    ["entrada", "0"],
    ["ajuste", "0"],
    ["ajuste", "1.5"],
    ["entrada", ""],
  ])("un %s de «%s» no es válido", (tipo, cantidad) => {
    expect(movimiento({ tipo, cantidad })).toEqual({ error: "La cantidad debe ser un número entero distinto de 0" });
  });
});

describe("filtrarPorCategoria", () => {
  const snacks = { categoria_id: 2, categorias: { nombre: "Snacks" } };
  const bebidas = { categoria_id: 1, categorias: { nombre: "Bebidas" } };
  const productos = [
    { id: 1, nombre: "Agua", ...bebidas },
    { id: 2, nombre: "Papas", ...snacks },
    { id: 3, nombre: "Ñame frito", categoria_id: 3, categorias: { nombre: "Ñapas" } },
    { id: 4, nombre: "Gaseosa", ...bebidas },
  ];

  test("las categorías sin repetir y por nombre", () => {
    expect(filtrarPorCategoria(productos, undefined).categorias).toEqual([
      { id: 1, nombre: "Bebidas" },
      { id: 3, nombre: "Ñapas" },
      { id: 2, nombre: "Snacks" },
    ]);
  });

  test("una categoría sin nombre queda primero, con nombre vacío", () => {
    expect(filtrarPorCategoria([{ id: 9, categoria_id: 9, categorias: null }, productos[0]], undefined).categorias).toEqual([
      { id: 9, nombre: "" },
      { id: 1, nombre: "Bebidas" },
    ]);
  });

  test("el id de una de ellas deja solo sus productos", () => {
    const { elegida, visibles } = filtrarPorCategoria(productos, "1");
    expect(elegida).toBe(1);
    expect(visibles.map((p) => p.nombre)).toEqual(["Agua", "Gaseosa"]);
  });

  test.each([
    ["sin filtro", undefined],
    ["un id ajeno", "99"],
    ["un texto cualquiera", "mias"],
    ["un id repetido en la URL", ["1", "2"]],
    ["un número en vez de texto", 1],
  ])("%s muestra todos", (_, valor) => {
    const { elegida, visibles } = filtrarPorCategoria(productos, valor);
    expect(elegida).toBeUndefined();
    expect(visibles).toBe(productos);
  });
});

describe("mensajeConteo", () => {
  test.each([
    [0, "El conteo cuadra con el sistema"],
    [-1, "Falta 1 unidad: queda registrada como perdida"],
    [-3, "Faltan 3 unidades: quedan registradas como perdidas"],
    [1, "Sobra 1 unidad: se sumó al stock"],
    [4, "Sobran 4 unidades: se sumaron al stock"],
  ])("diferencia %s → «%s»", (diferencia, mensaje) => {
    expect(mensajeConteo(diferencia)).toBe(mensaje);
  });
});
