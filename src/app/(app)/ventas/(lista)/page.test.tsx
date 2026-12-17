// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { usarSupabase } from "@/test/supabase-falso";
import VentasPage from "./page";

vi.mock("@/server/supabase", async () => (await import("@/test/supabase-falso")).moduloSupabase);
// La sesión de Ana; cada prueba decide si es admin
const sesion = vi.hoisted(() => ({ esAdmin: false }));
vi.mock("@/server/sesion", async () => {
  const { empleado } = await import("@/test/next");
  return { requerirEmpleadoActivo: async () => ({ ...empleado, es_admin: sesion.esAdmin }) };
});
beforeEach(() => {
  sesion.esAdmin = false;
});

const coldBrew = { categoria_id: 2, categorias: { nombre: "Cold brew" } };
// Productos vigentes del catálogo
const productos = [
  { ...coldBrew, id: 2 },
  { ...coldBrew, id: 3 },
  { id: 1, categoria_id: 1, categorias: { nombre: "Alfajores" } },
];
// Las sociedades de Ana: Cold brew y Repelentes
const mios = [...productos.slice(0, 2), { id: 4, categoria_id: 3, categorias: { nombre: "Repelentes" } }];
const venta = {
  id: 7,
  tipo: "venta",
  fecha: "2026-11-25T14:00:00Z",
  nota: null,
  empleado_id: "empleado-1",
  venta_origen_id: null,
  empleados: { nombre: "Ana Rojas" },
  venta_items: [{ id: 70, cantidad: 2, precio_unitario: 5000, precio_lista: 5000, productos: { nombre: "Alfajor" } }],
};
const datos = (cambios = {}) =>
  usarSupabase({
    "from:socios": { data: [{ categoria_id: 2 }, { categoria_id: 3 }] },
    "from:productos": { data: productos },
    "from:ventas": { data: [venta] },
    ...cambios,
  });
const abrir = async (filtros: { ver?: string; categoria?: string } = {}) =>
  render(await VentasPage({ params: Promise.resolve({}), searchParams: Promise.resolve(filtros) }));
const enlaces = (nombre: string) =>
  within(screen.getByRole("navigation", { name: nombre }))
    .getAllByRole("link")
    .map((a) => [a.textContent, a.getAttribute("href"), a.getAttribute("aria-current")]);
const categorias = () => screen.queryByRole("navigation", { name: "Categorías que se muestran" });
const filtroVentas = (supabase: ReturnType<typeof datos>) => supabase.pedidos("from:ventas")[0];

describe("VentasPage", () => {
  test("«Mis ventas»: las categorías de todo el catálogo, con «Todas las categorías» activa", async () => {
    const supabase = datos();
    await abrir();
    expect(supabase.pedidos("from:productos")[0]).toContainEqual(["is", "eliminado_en", null]);
    expect(supabase.pedidos("from:socios")).toEqual([]);
    expect(enlaces("Categorías que se muestran")).toEqual([
      ["Todas las categorías", "/ventas", "page"],
      ["Alfajores", "/ventas?categoria=1", null],
      ["Cold brew", "/ventas?categoria=2", null],
    ]);
    expect(filtroVentas(supabase)).toContainEqual(["eq", "empleado_id", "empleado-1"]);
    expect(filtroVentas(supabase).some(([metodo]) => metodo === "in")).toBe(false);
    expect(screen.getByText("Venta #7")).toBeTruthy();
  });

  test("una categoría elegida: su pestaña activa y solo las ventas de sus productos", async () => {
    const supabase = datos();
    await abrir({ categoria: "2" });
    expect(within(categorias()!).getByRole("link", { name: "Cold brew" }).getAttribute("aria-current")).toBe("page");
    expect(within(categorias()!).getByRole("link", { name: "Todas las categorías" }).getAttribute("aria-current")).toBeNull();
    expect(filtroVentas(supabase)).toEqual(
      expect.arrayContaining([
        ["eq", "empleado_id", "empleado-1"],
        ["in", "venta_items.producto_id", [2, 3]],
      ]),
    );
  });

  test("las pestañas de vista conservan la categoría elegida", async () => {
    datos();
    await abrir({ categoria: "2" });
    expect(enlaces("Ventas que se muestran")).toEqual([
      ["Mis ventas", "/ventas?categoria=2", "page"],
      ["Mis categorías", "/ventas?ver=categorias&categoria=2", null],
    ]);
  });

  test("una categoría que no existe muestra todas", async () => {
    const supabase = datos();
    await abrir({ categoria: "9" });
    expect(within(categorias()!).getByRole("link", { name: "Todas las categorías" }).getAttribute("aria-current")).toBe("page");
    expect(filtroVentas(supabase).some(([metodo]) => metodo === "in")).toBe(false);
  });

  test("«Mis categorías»: solo las de sus sociedades, y una ajena muestra todas", async () => {
    const supabase = datos({ "from:productos": { data: mios } });
    await abrir({ ver: "categorias", categoria: "1" });
    expect(enlaces("Categorías que se muestran")).toEqual([
      ["Todas las categorías", "/ventas?ver=categorias", "page"],
      ["Cold brew", "/ventas?ver=categorias&categoria=2", null],
      ["Repelentes", "/ventas?ver=categorias&categoria=3", null],
    ]);
    expect(filtroVentas(supabase)).toContainEqual(["in", "venta_items.producto_id", [2, 3, 4]]);
    expect(filtroVentas(supabase).some(([metodo]) => metodo === "eq")).toBe(false);
  });

  test("«Mis categorías» con una de ellas elegida", async () => {
    const supabase = datos({ "from:productos": { data: mios } });
    await abrir({ ver: "categorias", categoria: "3" });
    expect(within(categorias()!).getByRole("link", { name: "Repelentes" }).getAttribute("aria-current")).toBe("page");
    expect(filtroVentas(supabase)).toContainEqual(["in", "venta_items.producto_id", [4]]);
  });

  test("el admin en «Todas», con una categoría elegida", async () => {
    sesion.esAdmin = true;
    const supabase = datos();
    await abrir({ ver: "todas", categoria: "1" });
    expect(enlaces("Ventas que se muestran")).toEqual([
      ["Mis ventas", "/ventas?categoria=1", null],
      ["Mis categorías", "/ventas?ver=categorias&categoria=1", null],
      ["Todas", "/ventas?ver=todas&categoria=1", "page"],
    ]);
    expect(within(categorias()!).getByRole("link", { name: "Todas las categorías" }).getAttribute("href")).toBe("/ventas?ver=todas");
    expect(filtroVentas(supabase)).toContainEqual(["in", "venta_items.producto_id", [1]]);
    expect(filtroVentas(supabase).some(([metodo]) => metodo === "eq")).toBe(false);
  });

  test("con una sola categoría no hay pestañas de categorías", async () => {
    datos({ "from:productos": { data: productos.slice(0, 2) } });
    await abrir();
    expect(categorias()).toBeNull();
  });

  test("sin ventas, el aviso nombra la categoría elegida", async () => {
    datos({ "from:ventas": { data: [] } });
    await abrir({ categoria: "1" });
    expect(screen.getByText("No hay ventas registradas de Alfajores")).toBeTruthy();
  });

  test("sin ventas y sin categoría elegida", async () => {
    datos({ "from:ventas": { data: [] } });
    await abrir();
    expect(screen.getByText("No hay ventas registradas")).toBeTruthy();
  });

  test("quien no es socio de ninguna categoría", async () => {
    datos({ "from:socios": { data: [] } });
    await abrir({ ver: "categorias" });
    expect(screen.getByText("Aún no eres socio de ninguna categoría")).toBeTruthy();
    expect(categorias()).toBeNull();
  });
});
