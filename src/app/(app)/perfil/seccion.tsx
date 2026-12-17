import { Tarjeta } from "@/components/ui";

// Títulos y explicaciones de Mi perfil: los usan la página y su loading.tsx
export const SECCIONES = {
  datos: { titulo: "Datos personales", explicacion: "Así te ven los demás en ventas, retiros e inventario" },
  correo: { titulo: "Correo", explicacion: "Con él ingresas y ahí te llegan las notificaciones" },
  contrasena: { titulo: "Contraseña", explicacion: "Se pide la actual para que nadie la cambie desde una sesión que quedó abierta" },
};

// En escritorio, cada sección va en dos columnas: título y explicación a la izquierda, tarjeta a la derecha
export function Seccion({ titulo, explicacion, children }: { titulo: string; explicacion: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 lg:grid-cols-[16rem_minmax(0,36rem)] lg:gap-8">
      <div>
        <h2 className="font-medium text-stone-900 dark:text-stone-50">{titulo}</h2>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{explicacion}</p>
      </div>
      <Tarjeta>{children}</Tarjeta>
    </section>
  );
}
