import type { Metadata } from "next";
import { createClient } from "@/server/supabase";
import { requerirEmpleadoActivo } from "@/server/sesion";
import { Casilla, Entrada, Etiqueta, Insignia, Monto, Pestanas, Tarjeta, Titulo, Vacio, cx } from "@/components/ui";
import { IconoFlecha, IconoMas } from "@/components/iconos";
import { BotonConfirmar } from "@/components/boton-confirmar";
import { BotonEnvio } from "@/components/boton-envio";
import { FormAccion } from "@/components/form-accion";
import { CampoFoto } from "@/components/campo-foto";
import { FotoProducto } from "@/components/foto-producto";
import { stockBajo, textoStock } from "@/lib/formato";
import { urlFoto } from "@/lib/fotos";
import { actualizarProducto, crearCategoria, crearProducto, eliminarCategoria, eliminarProducto, salirCategoria, unirseCategoria } from "./actions";
import { advertenciaEliminarCategoria, separarEliminados } from "./catalogo";
import { Eliminados } from "./eliminados";

export const metadata: Metadata = { title: "Productos y socios" };

// <summary> sin el triángulo del navegador (con pantalla táctil, de 44 px de alto)
const resumen = "inline-flex cursor-pointer list-none items-center gap-2 font-medium transition-colors pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden";

// Formularios de un producto (editar y agregar) en filas fijas, iguales en todo ancho: nombre y
// precio; la foto; las casillas con el botón. Así las casillas nunca quedan en líneas distintas.
// En celular el botón va solo, a todo el ancho, al alcance del pulgar.
const formProducto = "grid grid-cols-[minmax(0,1fr)_8rem] gap-x-2 gap-y-3";
const filaCasillas = "col-span-2 flex flex-wrap items-center gap-x-4 gap-y-2";

// "1 producto", "3 productos"
const cuenta = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export default async function ProductosPage({ searchParams }: PageProps<"/productos">) {
  const empleado = await requerirEmpleadoActivo();
  const { categoria } = await searchParams;
  const supabase = await createClient();
  const [{ data: categorias }, { data: socios }, { data: stock }] = await Promise.all([
    supabase
      .from("categorias")
      .select("id, nombre, creado_por, eliminado_en, productos(id, nombre, precio, activo, maneja_inventario, creado_por, foto, eliminado_en)")
      .order("nombre")
      .order("nombre", { referencedTable: "productos" })
      .throwOnError(),
    supabase.from("socios").select("categoria_id, empleado_id, empleados(nombre)").eq("activo", true).throwOnError(),
    supabase.from("stock_producto").select("producto_id, stock").throwOnError(),
  ]);
  const stockPor = new Map(stock?.map((s) => [s.producto_id, Number(s.stock ?? 0)]));
  const mias = new Set(socios?.filter((s) => s.empleado_id === empleado.id).map((s) => s.categoria_id));
  // Lo eliminado se archiva; aquí solo lo ve quien puede restaurarlo, en su propia pestaña
  const { vigentes, eliminadas, conProductosEliminados } = separarEliminados(categorias, (id) => empleado.es_admin || mias.has(id));
  const hayEliminados = !!(eliminadas.length || conProductosEliminados.length);
  // "mias", "eliminados" o el id de una categoría; cualquier otro valor muestra todas.
  const filtro =
    categoria === "mias" || (categoria === "eliminados" && hayEliminados) || vigentes.some((c) => String(c.id) === categoria)
      ? (categoria as string)
      : undefined;
  const visibles = filtro === "eliminados" ? [] : vigentes.filter((c) => !filtro || (filtro === "mias" ? mias.has(c.id) : String(c.id) === filtro));

  return (
    <>
      <Titulo descripcion="Ser socio de una categoría te hace dueño de todos sus productos: puedes registrar inventario y retirar el dinero de sus ventas. Cualquier empleado puede vender cualquier producto.">
        Productos y socios
      </Titulo>
      {(!!vigentes.length || hayEliminados) && (
        <Pestanas
          etiqueta="Categorías que se muestran"
          opciones={[
            { href: "/productos", texto: "Todas", activa: !filtro },
            { href: "/productos?categoria=mias", texto: "Mis categorías", activa: filtro === "mias" },
            ...vigentes.map((c) => ({ href: `/productos?categoria=${c.id}`, texto: c.nombre, activa: filtro === String(c.id) })),
            ...(hayEliminados ? [{ href: "/productos?categoria=eliminados", texto: "Eliminados", activa: filtro === "eliminados" }] : []),
          ]}
        />
      )}

      <div className="flex flex-col gap-4">
        {filtro === "eliminados" && <Eliminados eliminadas={eliminadas} conProductosEliminados={conProductosEliminados} />}
        {!vigentes.length && filtro !== "eliminados" && <Vacio>Aún no hay categorías</Vacio>}
        {filtro === "mias" && !visibles.length && <Vacio>Aún no eres socio de ninguna categoría</Vacio>}

        {/* Desde lg, dos columnas: en una sola, el precio quedaba lejísimos del nombre. Alineadas
            arriba, abrir un formulario solo alarga su tarjeta. */}
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          {visibles.map((cat) => {
            const sociosCat = socios?.filter((s) => s.categoria_id === cat.id) ?? [];
            const soySocio = mias.has(cat.id);
            const puedeEditar = empleado.es_admin || soySocio;
            const activos = cat.productos.filter((p) => p.activo).length;
            // Las unidades en stock son solo de los productos que llevan inventario
            const conInventario = cat.productos.filter((p) => p.maneja_inventario);
            const unidades = conInventario.reduce((t, p) => t + (stockPor.get(p.id) ?? 0), 0);
            return (
              <Tarjeta key={cat.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 sm:flex-1">
                    <h2 className="flex flex-wrap items-center gap-2 font-medium text-stone-900 dark:text-stone-50">
                      {cat.nombre}
                      {soySocio && <Insignia variante="ok">Eres socio</Insignia>}
                    </h2>
                    <p className="mt-0.5 text-sm text-stone-500 tabular-nums dark:text-stone-400">
                      {cat.productos.length
                        ? `${cuenta(cat.productos.length, "producto", "productos")} · ${cuenta(activos, "activo", "activos")}` +
                          (conInventario.length ? ` · ${cuenta(unidades, "unidad", "unidades")} en stock` : "")
                        : "Sin productos"}
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400">
                      {sociosCat.length ? (
                        <>
                          Socios:
                          {sociosCat.map((s) => <Insignia key={s.empleado_id}>{s.empleados?.nombre}</Insignia>)}
                        </>
                      ) : (
                        "Sin socios todavía"
                      )}
                    </p>
                  </div>
                  {/* En celular el botón siempre baja a su propia línea. El fantasma no tiene borde, así que
                      se corre lo que mide su relleno para que el texto quede alineado con el contenido
                      (a la izquierda en celular, con los precios en escritorio). Dejar la sociedad pide
                      confirmación: un toque por error quitaría el acceso a inventario y retiros. */}
                  <FormAccion accion={soySocio ? salirCategoria : unirseCategoria} className="max-sm:w-full" claseAviso="mt-2">
                    <input type="hidden" name="categoria_id" value={cat.id} />
                    {soySocio ? (
                      <BotonConfirmar variante="fantasma" confirmar="Sí, dejar de ser socio" className="max-sm:-ml-4 sm:-mr-4">
                        Dejar de ser socio
                      </BotonConfirmar>
                    ) : (
                      <BotonEnvio variante="secundario" pendiente="Uniéndote…">Ser socio</BotonEnvio>
                    )}
                  </FormAccion>
                </div>

                {/* Sin productos no se pinta la lista: su borde de arriba quedaría como una línea suelta */}
                {!!cat.productos.length && (
                  <ul className="mt-4 divide-y divide-stone-100 border-t border-stone-100 dark:divide-stone-700 dark:border-stone-700">
                    {cat.productos.map((p) => {
                      const disponibles = p.maneja_inventario ? (stockPor.get(p.id) ?? 0) : null;
                      // La misma fila para los productos que se editan y los que no: foto, nombre con su stock y precio
                      const fila = (
                        <>
                          <FotoProducto src={urlFoto(p.foto)} className={p.activo ? undefined : "opacity-60"} />
                          <span className="min-w-0 flex-1">
                            <span className={cx("block", p.activo ? "text-stone-900 dark:text-stone-50" : "text-stone-500 dark:text-stone-400")}>
                              {p.nombre}
                              {!p.activo && <Insignia className="ml-2">Inactivo</Insignia>}
                            </span>
                            {/* Stock bajo en ámbar, como en Inicio, Inventario y Vender (no en los inactivos) */}
                            <span className={cx("cifra block text-xs", p.activo && stockBajo(disponibles) ? "text-amber-700 dark:text-amber-400" : "text-stone-500 dark:text-stone-400")}>
                              {textoStock(disponibles)}
                            </span>
                          </span>
                          <Monto valor={p.precio} className="shrink-0 text-stone-900 dark:text-stone-50" />
                        </>
                      );
                      return (
                        <li key={p.id} className="py-2 text-sm">
                          {puedeEditar || p.creado_por === empleado.id ? (
                            <details className="group">
                              {/* Toda la fila abre el formulario; al tocarla se oscurece (active), porque en
                                  el celular no hay hover. rounded-xl: 8 de la foto + 4 de relleno */}
                              <summary className="-mx-2 flex cursor-pointer list-none items-center gap-3 rounded-xl px-2 py-1 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-emerald-700 active:bg-stone-100 dark:hover:bg-stone-700/50 dark:focus-visible:outline-emerald-500 dark:active:bg-stone-700 [&::-webkit-details-marker]:hidden">
                                {fila}
                                <IconoFlecha className="text-stone-500 transition-transform group-open:rotate-90 dark:text-stone-400" />
                                <span className="sr-only">Editar</span>
                              </summary>
                              {/* Alineado con la columna del nombre: 40 de la foto + 12 de separación */}
                              <FormAccion accion={actualizarProducto} className={cx(formProducto, "mt-3 mb-2 sm:pl-13")} claseAviso="col-span-2">
                                <input type="hidden" name="id" value={p.id} />
                                <Etiqueta texto="Nombre">
                                  <Entrada name="nombre" defaultValue={p.nombre} required />
                                </Etiqueta>
                                <Etiqueta texto="Precio">
                                  <Entrada name="precio" type="number" inputMode="numeric" min="0" step="50" defaultValue={p.precio} required />
                                </Etiqueta>
                                <CampoFoto texto="Cambiar foto" actual={urlFoto(p.foto)} className="col-span-2" />
                                <div className={filaCasillas}>
                                  <Casilla name="activo" texto="Activo" defaultChecked={p.activo} />
                                  <Casilla name="maneja_inventario" texto="Lleva inventario" defaultChecked={p.maneja_inventario} />
                                  <BotonEnvio variante="secundario" className="max-sm:w-full">Guardar</BotonEnvio>
                                </div>
                              </FormAccion>
                              {/* Solo socios y admins; quien lo creó sin ser socio lo edita pero no lo elimina */}
                              {puedeEditar && (
                                <FormAccion accion={eliminarProducto} className="mb-2 sm:pl-13" claseAviso="mt-2">
                                  <input type="hidden" name="id" value={p.id} />
                                  <BotonConfirmar
                                    variante="peligro"
                                    confirmar="Sí, eliminar"
                                    advertencia={`Si «${p.nombre}» ya tiene ventas o inventario registrado, queda en Eliminados y se puede restaurar. Si no, se borra para siempre, con su foto.`}
                                  >
                                    Eliminar producto
                                  </BotonConfirmar>
                                </FormAccion>
                              )}
                            </details>
                          ) : (
                            <div className="flex items-center gap-3 py-1">
                              {fila}
                              {/* Mismo ancho que la flecha, para que los precios queden en una columna */}
                              <span className="size-4.5 shrink-0" aria-hidden />
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {puedeEditar && (
                  <details className="mt-3">
                    <summary className={`${resumen} text-sm text-stone-700 hover:text-stone-900 dark:text-stone-300 dark:hover:text-stone-50`}>
                      <IconoMas /> Agregar producto
                    </summary>
                    <FormAccion accion={crearProducto} className={cx(formProducto, "mt-3")} claseAviso="col-span-2">
                      <input type="hidden" name="categoria_id" value={cat.id} />
                      <Etiqueta texto="Nombre">
                        <Entrada name="nombre" required />
                      </Etiqueta>
                      <Etiqueta texto="Precio">
                        <Entrada name="precio" type="number" inputMode="numeric" min="50" step="50" required />
                      </Etiqueta>
                      <CampoFoto requerida className="col-span-2" />
                      <div className={filaCasillas}>
                        <Casilla name="maneja_inventario" texto="Lleva inventario" defaultChecked />
                        <BotonEnvio className="max-sm:w-full">Agregar</BotonEnvio>
                      </div>
                    </FormAccion>
                  </details>
                )}

                {puedeEditar && (
                  <FormAccion accion={eliminarCategoria} className="mt-3 border-t border-stone-100 pt-3 dark:border-stone-700" claseAviso="mt-2">
                    <input type="hidden" name="id" value={cat.id} />
                    <BotonConfirmar
                      variante="peligro"
                      confirmar="Sí, eliminar la categoría"
                      advertencia={advertenciaEliminarCategoria(cat.productos.length)}
                    >
                      Eliminar categoría
                    </BotonConfirmar>
                  </FormAccion>
                )}
              </Tarjeta>
            );
          })}

          {filtro !== "eliminados" && (
            <Tarjeta>
              <h2 className="mb-3 font-medium text-stone-900 dark:text-stone-50">Nueva categoría</h2>
              {/* En celular el nombre va en su propia línea: compartiéndola quedaba de unos 80 px */}
              <FormAccion accion={crearCategoria} className="flex flex-wrap items-end gap-2">
                <Etiqueta texto="Nombre" className="flex-1 max-sm:basis-full">
                  <Entrada name="nombre" required />
                </Etiqueta>
                <Casilla name="ser_socio" texto="Ser socio" defaultChecked />
                <BotonEnvio className="max-sm:w-full">Crear</BotonEnvio>
              </FormAccion>
            </Tarjeta>
          )}
        </div>
      </div>
    </>
  );
}
