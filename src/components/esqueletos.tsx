import { Esqueleto, cx } from "@/components/ui";

// Piezas de los loading.tsx: cada pantalla arma con ellas un esqueleto de su forma, dentro de sus
// tarjetas reales, para que al llegar los datos nada cambie de lugar.

// Lo que oye un lector de pantalla mientras carga; todo lo gris va aria-hidden
export function AvisoCargando({ texto }: { texto: string }) {
  return (
    <p role="status" className="sr-only">
      {texto}
    </p>
  );
}

// Una línea de texto (text-sm). Quien la usa pone solo el ancho y los márgenes; para otro alto
// (un título, un monto grande) se usa Esqueleto directamente.
export function Linea({ className }: { className?: string }) {
  return <Esqueleto className={cx("h-4 rounded", className)} />;
}

// El riel de Pestanas: 40 px, y 48 con pantalla táctil (ahí los segmentos crecen)
export function EsqueletoPestanas({ className }: { className?: string }) {
  return <Esqueleto className={cx("mb-4 h-10 max-w-full rounded-lg pointer-coarse:h-12 print:hidden", className)} />;
}

// Anchos variados, para que las filas no se vean todas iguales
const ANCHOS = ["w-40", "w-28", "w-36", "w-32", "w-44"];
const ANCHOS_ETIQUETA = ["w-20", "w-16", "w-24"];

// Un formulario como los de ui.tsx: por campo, su etiqueta (20 px de alto) y la caja; al final el
// botón, a todo el ancho o, con `botonCorto`, solo a la izquierda (como los self-start de Mi perfil)
export function EsqueletoCampos({ campos, botonCorto = false }: { campos: number; botonCorto?: boolean }) {
  return (
    <div aria-hidden className="flex flex-col gap-3">
      {Array.from({ length: campos }, (_, i) => (
        <div key={i} className="flex flex-col gap-1">
          <Linea className={cx("my-0.5", ANCHOS_ETIQUETA[i % ANCHOS_ETIQUETA.length])} />
          <Esqueleto className="h-10 rounded-lg pointer-coarse:h-11" />
        </div>
      ))}
      <Esqueleto className={cx("h-10 rounded-lg pointer-coarse:h-11", botonCorto && "w-36")} />
    </div>
  );
}

// Filas de una lista (stock, saldos, retiros, movimientos): el nombre, con `detalle` una línea
// pequeña debajo (hora, quién), y la cifra a la derecha. Punteada para el dinero, continua si no.
export function EsqueletoFilas({ filas, punteada = false, detalle = false, className }: { filas: number; punteada?: boolean; detalle?: boolean; className?: string }) {
  return (
    <ul
      aria-hidden
      className={cx("divide-y", punteada ? "divide-dashed divide-stone-300 dark:divide-stone-600" : "divide-stone-100 dark:divide-stone-700", className)}
    >
      {Array.from({ length: filas }, (_, i) => (
        <li key={i} className="flex items-center justify-between gap-4 py-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <Linea className={ANCHOS[i % ANCHOS.length]} />
            {detalle && <Esqueleto className="h-3 w-24 rounded" />}
          </div>
          <Linea className="w-16 shrink-0" />
        </li>
      ))}
    </ul>
  );
}
