// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { AvisoCargando, EsqueletoCampos, EsqueletoFilas } from "./esqueletos";

describe("esqueletos", () => {
  test("AvisoCargando le dice al lector de pantalla qué se está cargando", () => {
    render(<AvisoCargando texto="Cargando ventas…" />);
    expect(screen.getByRole("status").textContent).toBe("Cargando ventas…");
  });

  test("EsqueletoFilas pinta las filas pedidas, ocultas para el lector de pantalla", () => {
    const { container } = render(<EsqueletoFilas filas={3} detalle />);
    expect(container.querySelectorAll("li")).toHaveLength(3);
    // Una lista vacía se anunciaría como «lista, 3 elementos»
    expect(screen.queryByRole("list")).toBeNull();
  });

  test("EsqueletoCampos pinta cada campo con su etiqueta y el botón al final", () => {
    const { container } = render(<EsqueletoCampos campos={2} />);
    const formulario = container.firstElementChild!;
    expect(formulario.getAttribute("aria-hidden")).toBe("true");
    // Dos campos (etiqueta + caja) y el botón
    expect(formulario.children).toHaveLength(3);
  });
});
