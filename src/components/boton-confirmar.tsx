"use client";

import { useId, useState } from "react";
import { Boton, cx, estilosAviso, type Variante } from "@/components/ui";
import { BotonEnvio } from "@/components/boton-envio";

// Botón de envío que pide confirmación en dos pasos, sin ventana emergente: el primer toque lo
// cambia por «confirmar» (en rojo, ya enfocado) y «Cancelar». Esc también cancela.
// Para acciones que un toque por error no debería hacer (dejar una sociedad, desactivar a alguien).
// `advertencia` explica, encima de los dos botones, qué va a pasar (eliminar: archivar o borrar
// para siempre). El botón de confirmar la tiene como descripción: el lector de pantalla la lee
// al llegar el foco.
export function BotonConfirmar({
  children,
  confirmar,
  advertencia,
  variante = "secundario",
  className,
}: {
  children: React.ReactNode;
  confirmar: string;
  advertencia?: React.ReactNode;
  variante?: Variante;
  className?: string;
}) {
  const [armado, setArmado] = useState(false);
  const idAdvertencia = useId();

  if (!armado) {
    return (
      <Boton type="button" variante={variante} className={className} onClick={() => setArmado(true)}>
        {children}
      </Boton>
    );
  }
  return (
    <div className="flex flex-col gap-2" onKeyDown={(e) => e.key === "Escape" && setArmado(false)}>
      {advertencia && (
        <p id={idAdvertencia} className={cx("rounded-lg border px-3 py-2.5 text-sm", estilosAviso.error)}>
          {advertencia}
        </p>
      )}
      <span className="flex flex-wrap gap-2">
        <BotonEnvio variante="peligro" pendiente="…" autoFocus aria-describedby={advertencia ? idAdvertencia : undefined}>
          {confirmar}
        </BotonEnvio>
        <Boton type="button" variante="fantasma" onClick={() => setArmado(false)}>
          Cancelar
        </Boton>
      </span>
    </div>
  );
}
