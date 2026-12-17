import { describe, expect, test } from "vitest";
import { hrefVentas, leerVista } from "./filtros";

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
