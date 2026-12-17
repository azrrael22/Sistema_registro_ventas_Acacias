// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { BotonConfirmar } from "./boton-confirmar";

const advertencia = "Si ya tiene ventas, queda en Eliminados.";

const pintar = (conAdvertencia = true) =>
  render(
    <form>
      <BotonConfirmar variante="peligro" confirmar="Sí, eliminar" advertencia={conAdvertencia ? advertencia : undefined}>
        Eliminar producto
      </BotonConfirmar>
    </form>,
  );

describe("BotonConfirmar", () => {
  test("el primer toque muestra la advertencia y pide confirmar", async () => {
    const usuario = userEvent.setup();
    pintar();
    expect(screen.queryByText(advertencia)).toBeNull();

    await usuario.click(screen.getByRole("button", { name: "Eliminar producto" }));
    const confirmar = screen.getByRole("button", { name: "Sí, eliminar" });
    expect(confirmar.getAttribute("type")).toBe("submit");
    expect(document.activeElement).toBe(confirmar);
    // El lector de pantalla lee la advertencia al llegar el foco al botón
    expect(confirmar.getAttribute("aria-describedby")).toBe(screen.getByText(advertencia).id);
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
  });

  test("Cancelar vuelve al botón y quita la advertencia", async () => {
    const usuario = userEvent.setup();
    pintar();
    await usuario.click(screen.getByRole("button", { name: "Eliminar producto" }));
    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByRole("button", { name: "Eliminar producto" })).toBeTruthy();
    expect(screen.queryByText(advertencia)).toBeNull();
  });

  test("Esc también cancela", async () => {
    const usuario = userEvent.setup();
    pintar();
    await usuario.click(screen.getByRole("button", { name: "Eliminar producto" }));
    await usuario.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Eliminar producto" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sí, eliminar" })).toBeNull();
  });

  test("sin advertencia, confirmar no tiene descripción", async () => {
    const usuario = userEvent.setup();
    pintar(false);
    await usuario.click(screen.getByRole("button", { name: "Eliminar producto" }));
    expect(screen.getByRole("button", { name: "Sí, eliminar" }).hasAttribute("aria-describedby")).toBe(false);
  });
});
