import Link from "next/link";
import type { ComponentProps } from "react";
import { dinero } from "@/lib/formato";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// La base de .boton, .campo y .tarjeta está en globals.css; aquí solo van las variantes.
export type Variante = "primario" | "secundario" | "peligro" | "fantasma";
const variantes: Record<Variante, string> = {
  primario: "bg-emerald-700 text-white hover:bg-emerald-800 active:scale-[0.98] disabled:bg-stone-200 disabled:text-stone-500 disabled:active:scale-100 dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:disabled:bg-stone-700 dark:disabled:text-stone-500",
  secundario: "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 active:bg-stone-100 disabled:opacity-50 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 dark:active:bg-stone-600",
  peligro: "border border-red-200 bg-white text-red-700 hover:bg-red-50 active:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:bg-transparent dark:text-red-400 dark:hover:bg-red-900/40",
  fantasma: "text-stone-700 hover:bg-stone-100 hover:text-stone-900 active:bg-stone-200 disabled:opacity-50 dark:text-stone-300 dark:hover:bg-stone-700 dark:hover:text-stone-50 dark:active:bg-stone-700",
};

// También para enlaces que se ven como botón
export const claseBoton = (variante: Variante = "primario", className?: string) => cx("boton", variantes[variante], className);

export function Boton({ variante = "primario", className, ...props }: ComponentProps<"button"> & { variante?: Variante }) {
  return <button className={claseBoton(variante, className)} {...props} />;
}

export function Entrada({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx("campo", className)} {...props} />;
}

export function Selector({ className, ...props }: ComponentProps<"select">) {
  return <select className={cx("campo", className)} {...props} />;
}

export function Etiqueta({ texto, children, className }: { texto: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx("flex flex-col gap-1 text-sm font-medium text-stone-700 dark:text-stone-300", className)}>
      {texto}
      {children}
    </label>
  );
}

// Casilla con su texto: toda la etiqueta se toca y, con pantalla táctil, mide 44 px
export function Casilla({ texto, ...props }: Omit<ComponentProps<"input">, "type"> & { texto: string }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-stone-700 pointer-coarse:min-h-11 dark:text-stone-300">
      <input type="checkbox" className="size-4" {...props} /> {texto}
    </label>
  );
}

export function Tarjeta({ className, ...props }: ComponentProps<"section">) {
  return <section className={cx("tarjeta", className)} {...props} />;
}

// Una venta registrada se ve como su tiquete: papel blanco, todo en mono y el borde de abajo
// arrancado en zigzag. El contorno va en el contenedor porque la máscara cortaría un borde.
export function Tiquete({ className, ...props }: ComponentProps<"section">) {
  return (
    <div className="contorno-tiquete">
      <section className={cx("corte-tiquete rounded-t-md bg-white px-4 pt-4 pb-8 font-mono text-sm dark:bg-stone-800", className)} {...props} />
    </div>
  );
}

export function Titulo({ children, descripcion, accion }: { children: React.ReactNode; descripcion?: React.ReactNode; accion?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-medium text-stone-900 dark:text-stone-50">{children}</h1>
        {descripcion && <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-400">{descripcion}</p>}
      </div>
      {accion}
    </div>
  );
}

// Control segmentado (Pestanas y los filtros de Vender). Si las opciones no caben, bajan a otra
// línea: con desplazamiento lateral quedaban escondidas sin que nada lo indicara.
// El riel es stone-200/60: stone-100 casi no se distingue del papel
export const claseSegmentos = "inline-flex flex-wrap gap-1 rounded-lg bg-stone-200/60 p-1 text-sm dark:bg-stone-800";
export const claseSegmento = (activa: boolean) =>
  cx(
    "block rounded-md px-3 py-1.5 font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-emerald-700 pointer-coarse:py-2.5 dark:focus-visible:outline-emerald-500",
    activa ? "bg-white text-stone-900 ring-1 ring-stone-200 dark:bg-stone-700 dark:text-stone-50 dark:ring-0" : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-50",
  );

// Filtros de una página (vistas, periodos): enlaces con forma de control segmentado
export function Pestanas({ etiqueta, opciones }: { etiqueta: string; opciones: { href: string; texto: string; activa: boolean }[] }) {
  return (
    <nav aria-label={etiqueta} className="mb-4 print:hidden">
      <ul className={claseSegmentos}>
        {opciones.map((o) => (
          <li key={o.href}>
            <Link href={o.href} aria-current={o.activa ? "page" : undefined} className={claseSegmento(o.activa)}>
              {o.texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// El dinero va en mono, como en el tiquete de venta
export function Monto({ valor, className }: { valor: number | string | null | undefined; className?: string }) {
  const n = Number(valor ?? 0);
  return (
    <span className={cx("cifra", className)}>
      {n < 0 && "−"}
      {dinero(Math.abs(n))}
    </span>
  );
}

// Colores de Aviso; también los usa la advertencia de BotonConfirmar
export const estilosAviso = {
  error: "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-300",
  ok: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300",
  info: "border-stone-200 bg-stone-50 text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300",
};

export function Aviso({ tipo = "error", children }: { tipo?: keyof typeof estilosAviso; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role={tipo === "error" ? "alert" : "status"} className={cx("rounded-lg border px-3 py-2.5 text-sm", estilosAviso[tipo])}>
      {children}
    </p>
  );
}

// Bloque gris que ocupa el lugar del contenido mientras carga (loading.tsx, Generando…). Sin
// redondeo propio: lo pone quien lo usa (un rounded-xl de base le ganaría a cualquier otro).
// En oscuro es stone-700/60 para que se vea también dentro de una tarjeta (stone-800).
export function Esqueleto({ className }: { className?: string }) {
  return <div aria-hidden className={cx("bg-stone-200/60 motion-safe:animate-pulse dark:bg-stone-700/60", className)} />;
}

export function Vacio({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-stone-300 px-6 py-10 text-center text-sm text-stone-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-400">
      {children}
    </p>
  );
}

type VarianteInsignia = "normal" | "advertencia" | "peligro" | "ok";
const insigniaEstilos: Record<VarianteInsignia, string> = {
  normal: "bg-stone-100 text-stone-700 dark:bg-stone-700 dark:text-stone-200",
  advertencia: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  peligro: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  ok: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
};
export function Insignia({ variante = "normal", className, children }: { variante?: VarianteInsignia; className?: string; children: React.ReactNode }) {
  return (
    <span className={cx("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", insigniaEstilos[variante], className)}>
      {children}
    </span>
  );
}

export { cx };
