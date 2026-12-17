import { Titulo } from "@/components/ui";

// Lo usan la página y su loading.tsx: el título y la explicación no dependen de los datos
export function TituloProductos() {
  return (
    <Titulo descripcion="Ser socio de una categoría te hace dueño de todos sus productos: puedes registrar inventario y retirar el dinero de sus ventas. Cualquier empleado puede vender cualquier producto.">
      Productos y socios
    </Titulo>
  );
}
