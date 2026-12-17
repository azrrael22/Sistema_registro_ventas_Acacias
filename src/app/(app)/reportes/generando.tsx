import { Esqueleto, cx } from "@/components/ui";

// Mientras llega el reporte: lo usan el <Suspense> de la página y su loading.tsx, así al navegar
// no se ven dos esqueletos distintos seguidos
export function Generando() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <p className="flex items-center gap-2 text-sm font-medium text-stone-600 dark:text-stone-400">
        <span className="size-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent dark:border-emerald-500" aria-hidden />
        Generando reporte…
      </p>
      <Esqueleto className="h-24 rounded-xl" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <Esqueleto key={i} className={cx("h-24 rounded-xl", i === 4 && "col-span-2 lg:col-span-1")} />
        ))}
      </div>
      <Esqueleto className="h-64 rounded-xl" />
    </div>
  );
}
