// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { Eliminados } from "./eliminados";

vi.mock("./actions", () => ({ restaurarProducto: vi.fn(), restaurarCategoria: vi.fn() }));

// 9 dic 2026, 10:00 a. m. en Colombia
const ayer = "2026-12-09T15:00:00Z";
const antes = "2026-12-01T15:00:00Z";
const producto = (id: number, nombre: string, eliminado_en: string | null) => ({ id, nombre, precio: 2000, foto: null, eliminado_en });

describe("Eliminados", () => {
  test("las categorías eliminadas, con los productos que vuelven con ellas", () => {
    const dulces = { id: 3, nombre: "Dulces", eliminado_en: ayer, productos: [producto(30, "Chocolate", ayer), producto(31, "Chicle", antes)] };
    render(<Eliminados eliminadas={[dulces]} conProductosEliminados={[]} />);
    const tarjeta = screen.getByRole("heading", { name: "Dulces" }).closest("section")!;
    expect(within(tarjeta).getByText(/^Categoría eliminada/).textContent).toMatch(/^Categoría eliminada el 9 dic 2026, 10:00\sa\.\sm\. · vuelve con 1 producto$/);
    expect(within(tarjeta).getByRole("button", { name: "Restaurar categoría" })).toBeTruthy();
    expect(within(tarjeta).getByDisplayValue("3").getAttribute("name")).toBe("id");
  });

  test("los productos eliminados de una categoría vigente", () => {
    const snacks = { id: 1, nombre: "Snacks", eliminado_en: null, productos: [producto(11, "Galletas", ayer)] };
    render(<Eliminados eliminadas={[]} conProductosEliminados={[snacks]} />);
    const fila = screen.getByText("Galletas").closest("li")!;
    expect(within(fila).getByText(/^Eliminado el/).textContent).toMatch(/^Eliminado el 9 dic 2026, 10:00\sa\.\sm\.$/);
    expect(within(fila).getByRole("button", { name: "Restaurar" })).toBeTruthy();
    expect(within(fila).getByDisplayValue("11").getAttribute("name")).toBe("id");
  });

  test("sin nada eliminado", () => {
    render(<Eliminados eliminadas={[]} conProductosEliminados={[]} />);
    expect(screen.getByText("No hay productos ni categorías eliminados")).toBeTruthy();
  });
});
