-- Los socios de una categoría (o un admin) eliminan sus productos y la categoría misma.
-- Lo que nunca tuvo ventas, inventario ni retiros se borra de verdad. Lo que tiene historial se
-- archiva (eliminado_en): desaparece del catálogo, de Vender, Inventario, Inicio y Retiros, pero sus
-- ventas y retiros siguen en los reportes, y un socio lo puede restaurar tal como estaba.

-- ---------- 1. Marca de archivado ----------
-- Archivar no toca `activo`, para que al restaurar todo quede como estaba:
-- un producto se vende si está activo y no está archivado.
alter table categorias add column eliminado_en timestamptz;
alter table productos  add column eliminado_en timestamptz;

-- Los nombres solo se repiten entre lo archivado: se puede crear de nuevo un nombre eliminado
alter table categorias drop constraint categorias_nombre_key;
create unique index categorias_nombre_vigente on categorias(nombre) where eliminado_en is null;
alter table productos drop constraint productos_categoria_id_nombre_key;
create unique index productos_nombre_vigente on productos(categoria_id, nombre) where eliminado_en is null;

-- eliminado_en solo lo cambian las RPCs de abajo, nunca un update directo
revoke update on productos, categorias from authenticated;
grant  update (nombre, precio, activo, maneja_inventario, foto) on productos  to authenticated;
grant  update (nombre)                                          on categorias to authenticated;

-- ---------- 2. Nada nuevo en lo archivado ----------
-- ¿Existe la categoría y no está archivada?
create function categoria_vigente(p_categoria bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from categorias where id = p_categoria and eliminado_en is null);
$$;

drop policy prod_insert on productos;
create policy prod_insert on productos for insert to authenticated
  with check (es_activo() and creado_por = auth.uid() and categoria_vigente(categoria_id)
              and (es_admin() or es_socio_categoria(auth.uid(), categoria_id)));

drop policy soc_insert on socios;
create policy soc_insert on socios for insert to authenticated
  with check (es_activo() and empleado_id = auth.uid() and activo and categoria_vigente(categoria_id));

-- Ventas: el producto debe estar activo y no archivado. Las devoluciones de un archivado sí se aceptan.
create or replace function trg_venta_item() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_tipo tipo_venta; v_origen bigint; v_stock bigint; v_lista numeric;
begin
  select tipo, venta_origen_id into v_tipo, v_origen from ventas where id = new.venta_id;
  if v_tipo = 'venta' then
    select precio into v_lista from productos where id = new.producto_id and activo and eliminado_en is null;
    if v_lista is null then raise exception 'Producto inexistente o inactivo'; end if;
    new.precio_lista := v_lista;
    new.precio_unitario := coalesce(new.precio_unitario, v_lista);
    if new.precio_unitario < 0 or new.precio_unitario > v_lista then
      raise exception 'El precio no puede ser negativo ni mayor al del producto (%)', v_lista;
    end if;
    -- Stock null: el producto no lleva inventario y se vende sin tope
    select stock into v_stock from stock_producto where producto_id = new.producto_id;
    if v_stock is not null and v_stock < new.cantidad then
      raise exception 'Stock insuficiente (disponible: %)', v_stock;
    end if;
  else
    if v_origen is not null then
      select precio_unitario, precio_lista into new.precio_unitario, new.precio_lista from venta_items
      where venta_id = v_origen and producto_id = new.producto_id limit 1;
      if new.precio_unitario is null then
        raise exception 'El producto no hace parte de la venta original';
      end if;
    else
      select precio, precio into new.precio_unitario, new.precio_lista from productos where id = new.producto_id;
      if new.precio_unitario is null then raise exception 'Producto inexistente'; end if;
    end if;
  end if;
  return new;
end $$;

-- Inventario (movimientos y conteos): ni en productos sin inventario ni en archivados
create or replace function trg_movimiento_inventario() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_maneja boolean; v_eliminado timestamptz;
begin
  select maneja_inventario, eliminado_en into v_maneja, v_eliminado from productos where id = new.producto_id;
  if v_eliminado is not null then
    raise exception 'Este producto fue eliminado. Restáuralo en «Productos y socios» para registrar movimientos';
  end if;
  if not coalesce(v_maneja, true) then
    raise exception 'Este producto no lleva inventario. Actívalo en «Productos y socios» para registrar movimientos';
  end if;
  return new;
end $$;

-- ---------- 3. Aviso a los demás socios ----------
alter table notificaciones drop constraint notificaciones_tipo_check;
alter table notificaciones add constraint notificaciones_tipo_check
  check (tipo in ('retiro', 'nuevo_socio', 'registro_pendiente', 'cuenta_aprobada', 'categoria_eliminada'));

-- ---------- 4. Permiso para eliminar y restaurar ----------
create function exigir_socio_o_admin(p_categoria bigint, p_mensaje text) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not (es_admin() or (es_activo() and es_socio_categoria(auth.uid(), p_categoria))) then
    raise exception '%', p_mensaje using errcode = 'insufficient_privilege';
  end if;
end $$;

-- ---------- 5. Eliminar un producto ----------
-- Devuelve la foto que quedó sin producto, para que la app la borre del Storage
-- (null si se archivó: el producto archivado conserva su foto).
create function eliminar_producto(p_id bigint) returns text
language plpgsql security definer set search_path = public as $$
declare v_producto productos;
begin
  -- Bloquea el producto: una venta simultánea no puede quedar sin historial
  select * into v_producto from productos where id = p_id and eliminado_en is null for update;
  if not found then raise exception 'El producto no existe o ya fue eliminado'; end if;
  perform exigir_socio_o_admin(v_producto.categoria_id,
    'Solo los socios de la categoría o un admin pueden eliminar sus productos');

  if exists (select 1 from venta_items where producto_id = p_id)
     or exists (select 1 from inventario_movimientos where producto_id = p_id) then
    update productos set eliminado_en = clock_timestamp() where id = p_id;
    return null;
  end if;
  delete from productos where id = p_id;
  return v_producto.foto;
end $$;

-- ---------- 6. Eliminar una categoría ----------
-- Devuelve las fotos de los productos borrados (vacío si se archivó).
create function eliminar_categoria(p_id bigint) returns text[]
language plpgsql security definer set search_path = public as $$
declare v_nombre text; v_saldo numeric; v_quien text; v_fotos text[]; v_ahora timestamptz := clock_timestamp();
begin
  -- Bloquea la categoría (los retiros la bloquean igual) y sus productos (las ventas también)
  select nombre into v_nombre from categorias where id = p_id and eliminado_en is null for update;
  if not found then raise exception 'La categoría no existe o ya fue eliminada'; end if;
  perform exigir_socio_o_admin(p_id, 'Solo los socios de la categoría o un admin pueden eliminarla');
  perform 1 from productos where categoria_id = p_id order by id for update;

  select saldo into v_saldo from saldo_categoria where categoria_id = p_id;
  if v_saldo > 0 then
    raise exception 'La categoría aún tiene $% de saldo. Retíralo antes de eliminarla',
      replace(to_char(v_saldo, 'FM999,999,999,990'), ',', '.');
  end if;

  select nombre into v_quien from empleados where id = auth.uid();
  insert into notificaciones (destinatario_id, tipo, titulo, mensaje, datos)
  select s.empleado_id, 'categoria_eliminada', 'Categoría eliminada',
         v_quien || ' eliminó la categoría ' || v_nombre,
         jsonb_build_object('categoria_id', p_id)
  from socios s
  where s.categoria_id = p_id and s.activo and s.empleado_id <> auth.uid();

  if exists (select 1 from retiros where categoria_id = p_id)
     or exists (select 1 from venta_items vi join productos p on p.id = vi.producto_id where p.categoria_id = p_id)
     or exists (select 1 from inventario_movimientos m join productos p on p.id = m.producto_id where p.categoria_id = p_id) then
    -- La misma marca en la categoría y sus productos: así se sabe cuáles se archivaron con ella.
    -- Los socios siguen activos: conservan los reportes y pueden restaurarla.
    update categorias set eliminado_en = v_ahora where id = p_id;
    update productos set eliminado_en = v_ahora where categoria_id = p_id and eliminado_en is null;
    return '{}';
  end if;

  select coalesce(array_agg(foto) filter (where foto is not null), '{}') into v_fotos
  from productos where categoria_id = p_id;
  delete from socios where categoria_id = p_id;
  delete from productos where categoria_id = p_id;
  delete from categorias where id = p_id;
  return v_fotos;
end $$;

-- ---------- 7. Restaurar ----------
create function restaurar_producto(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare v_producto productos; v_categoria categorias;
begin
  select * into v_producto from productos where id = p_id and eliminado_en is not null for update;
  if not found then raise exception 'El producto no existe o no está eliminado'; end if;
  perform exigir_socio_o_admin(v_producto.categoria_id,
    'Solo los socios de la categoría o un admin pueden restaurar sus productos');
  select * into v_categoria from categorias where id = v_producto.categoria_id;
  if v_categoria.eliminado_en is not null then
    raise exception 'Primero restaura la categoría %', v_categoria.nombre;
  end if;
  if exists (select 1 from productos where categoria_id = v_producto.categoria_id
             and nombre = v_producto.nombre and eliminado_en is null) then
    raise exception 'Ya hay otro producto llamado % en %. Cámbiale el nombre para poder restaurar este',
      v_producto.nombre, v_categoria.nombre;
  end if;
  update productos set eliminado_en = null where id = p_id;
end $$;

-- Restaura la categoría y los productos que se archivaron con ella (los que se habían
-- eliminado antes, uno por uno, siguen eliminados).
create function restaurar_categoria(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare v_categoria categorias;
begin
  select * into v_categoria from categorias where id = p_id and eliminado_en is not null for update;
  if not found then raise exception 'La categoría no existe o no está eliminada'; end if;
  perform exigir_socio_o_admin(p_id, 'Solo los socios de la categoría o un admin pueden restaurarla');
  if exists (select 1 from categorias where nombre = v_categoria.nombre and eliminado_en is null) then
    raise exception 'Ya hay otra categoría llamada %. Cámbiale el nombre para poder restaurar esta', v_categoria.nombre;
  end if;
  update productos set eliminado_en = null where categoria_id = p_id and eliminado_en = v_categoria.eliminado_en;
  update categorias set eliminado_en = null where id = p_id;
end $$;

-- ---------- 8. Fotos de productos borrados ----------
-- puede_editar_producto da false cuando el producto ya no existe: su foto la puede borrar
-- cualquier empleado activo (no es de nadie).
create function foto_sin_producto(p_producto bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select es_activo() and not exists (select 1 from productos where id = p_producto);
$$;

drop policy prod_foto_delete on storage.objects;
create policy prod_foto_delete on storage.objects for delete to authenticated
  using (bucket_id = 'productos' and (public.puede_editar_producto((storage.foldername(name))[1]::bigint)
                                      or public.foto_sin_producto((storage.foldername(name))[1]::bigint)));

-- ---------- 9. Permisos de las funciones nuevas ----------
revoke all on function categoria_vigente(bigint), exigir_socio_o_admin(bigint, text),
  eliminar_producto(bigint), eliminar_categoria(bigint), restaurar_producto(bigint),
  restaurar_categoria(bigint), foto_sin_producto(bigint) from anon, public;
grant execute on function categoria_vigente(bigint), foto_sin_producto(bigint),
  eliminar_producto(bigint), eliminar_categoria(bigint), restaurar_producto(bigint),
  restaurar_categoria(bigint) to authenticated;
