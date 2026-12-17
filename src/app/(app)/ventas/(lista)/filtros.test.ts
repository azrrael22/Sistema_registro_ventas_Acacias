import { describe, expect, test } from "vitest";
import { hrefVentas, leerVista, textoVacio } from "./filtros";

describe("leerVista", () => {
  test("«Mis categorías» para cualquiera", () => {
    expect(leerVista("categorias", false)).toBe("categorias");
    expect(leerVista("categorias", true)).toBe("categorias");
  });

  test("«Todas» solo para el admin", () => {
    expect(leerVista("todas", true)).toBe("todas");
    expect(leerVista("todas", false)).toBeUndefined();
  });

  test("cualquier otro valor es «Mis ventas»", () => {
    expect(leerVista(undefined, true)).toBeUndefined();
    expect(leerVista("otra", true)).toBeUndefined();
    expect(leerVista(["categorias", "todas"], true)).toBeUndefined();
  });
});

describe("hrefVentas", () => {
  test("sin filtros", () => {
    expect(hrefVentas(undefined)).toBe("/ventas");
  });

  test("solo la vista", () => {
    expect(hrefVentas("categorias")).toBe("/ventas?ver=categorias");
  });

  test("solo la categoría", () => {
    expect(hrefVentas(undefined, 3)).toBe("/ventas?categoria=3");
  });

  test("la vista y la categoría", () => {
    expect(hrefVentas("todas", 3)).toBe("/ventas?ver=todas&categoria=3");
  });
});

describe("textoVacio", () => {
  test("quien no es socio de ninguna categoría", () => {
    expect(textoVacio(true)).toBe("Aún no eres socio de ninguna categoría");
  });

  test("sin ventas de la categoría elegida", () => {
    expect(textoVacio(false, "Alfajores")).toBe("No hay ventas registradas de Alfajores");
  });

  test("sin ventas y sin categoría elegida", () => {
    expect(textoVacio(false)).toBe("No hay ventas registradas");
  });
});
