import { Titulo } from "@/components/ui";
import { AvisoCargando, EsqueletoCampos } from "@/components/esqueletos";
import { SECCIONES, Seccion } from "./seccion";

// Las secciones van reales (no dependen de los datos); solo sus formularios van en gris
export default function CargandoPerfil() {
  return (
    <>
      <Titulo>Mi perfil</Titulo>
      <AvisoCargando texto="Cargando tu perfil…" />
      <div className="flex flex-col gap-8">
        <Seccion {...SECCIONES.datos}>
          <EsqueletoCampos campos={4} botonCorto />
        </Seccion>
        <Seccion {...SECCIONES.correo}>
          <EsqueletoCampos campos={2} botonCorto />
        </Seccion>
        <Seccion {...SECCIONES.contrasena}>
          <EsqueletoCampos campos={3} botonCorto />
        </Seccion>
      </div>
    </>
  );
}
