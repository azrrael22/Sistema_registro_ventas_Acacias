// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { horaDe } from "@/lib/formato";
import { TiqueteVenta, type VentaLista } from "./tiquete-venta";

const nb = " ";
const venta: VentaLista = {
  id: 7,
  tipo: "venta",
  fecha: "2026-11-25T14:00:00Z",
  nota: null,
  empleado_id: "empleado-1",
  venta_origen_id: null,
  empleados: { nombre: "Ana Rojas" },
  venta_items: [
    { id: 70, cantidad: 2, precio_unitario: 5000, precio_lista: 5000, productos: { nombre: "Alfajor" } },
    { id: 71, cantidad: 1, precio_unitario: 12000, precio_lista: 12000, productos: { nombre: "Cold brew" } },
  ],
};
const devolucion: VentaLista = {
  ...venta,
  id: 8,
  tipo: "devolucion",
  venta_origen_id: 7,
  venta_items: [venta.venta_items[0]],
};
const abrir = (v: VentaLista, empleadoId = "empleado-1") => render(<TiqueteVenta venta={v} empleadoId={empleadoId} />);
const lineas = () => screen.getAllByRole("listitem").map((li) => li.textContent);
const total = () => screen.getByText("Total").nextElementSibling!;

describe("TiqueteVenta", () => {
  test("una venta propia: número, hora, «tú», sus líneas, el total y la devolución", () => {
    abrir(venta);
    expect(screen.getByText("Venta #7")).toBeTruthy();
    expect(screen.getByText(`${horaDe(venta.fecha)} · tú`)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Registrar devolución" }).getAttribute("href")).toBe("/ventas/7/devolver");
    expect(lineas()).toEqual([`2 × Alfajor$${nb}10.000`, `1 × Cold brew$${nb}12.000`]);
    expect(total().textContent).toBe(`$${nb}22.000`);
    expect(total().className).not.toContain("amber");
  });

  test("la venta de otro empleado lleva su nombre", () => {
    abrir(venta, "empleado-2");
    expect(screen.getByText(`${horaDe(venta.fecha)} · Ana Rojas`)).toBeTruthy();
  });

  test("una devolución: de qué venta es, en negativo, el total en ámbar y sin enlace de devolución", () => {
    abrir(devolucion);
    expect(screen.getByText("Devolución #8").textContent).toBe("Devolución #8 de #7");
    expect(screen.queryByRole("link")).toBeNull();
    expect(lineas()).toEqual([`2 × Alfajor−$${nb}10.000`]);
    expect(total().textContent).toBe(`−$${nb}10.000`);
    expect(total().className).toContain("amber");
  });

  test("con descuento, el precio de lista tachado antes del cobrado", () => {
    const { container } = abrir({ ...venta, venta_items: [{ id: 70, cantidad: 2, precio_unitario: 4000, precio_lista: 5000, productos: { nombre: "Alfajor" } }] });
    const tachado = container.querySelector("s")!;
    expect(tachado.textContent).toBe(`antes $${nb}10.000`);
    expect(within(tachado).getByText("antes").className).toContain("sr-only");
    expect(lineas()).toEqual([`2 × Alfajorantes $${nb}10.000 $${nb}8.000`]);
    expect(total().textContent).toBe(`$${nb}8.000`);
  });

  test("sin descuento no hay precio tachado", () => {
    const { container } = abrir(venta);
    expect(container.querySelector("s")).toBeNull();
  });

  test("la nota, entre comillas", () => {
    abrir({ ...venta, nota: "pagó con transferencia" });
    expect(screen.getByText("“pagó con transferencia”")).toBeTruthy();
  });

  test("sin nota no hay comillas", () => {
    const { container } = abrir(venta);
    expect(container.textContent).not.toContain("“");
  });
});
