import { Titulo } from "@/components/ui";
import { EsqueletoPestanas } from "@/components/esqueletos";
import { Generando } from "./generando";

// El mismo «Generando reporte…» del <Suspense> de la página, para que al llegar no cambie
export default function CargandoReportes() {
  return (
    <>
      <Titulo>Reportes</Titulo>
      <EsqueletoPestanas className="w-112" />
      <Generando />
    </>
  );
}
