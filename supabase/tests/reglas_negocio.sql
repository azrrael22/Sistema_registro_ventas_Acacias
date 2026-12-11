-- Prueba de reglas de negocio y permisos (RLS). Se ejecuta dentro de una transacción con ROLLBACK.
-- Uso: docker exec -i supabase_db_Sistema_registro_ventas_Acacias psql -U postgres -q < supabase/tests/reglas_negocio.sql
\set ON_ERROR_STOP on
begin;

-- Partir de un catálogo vacío (todo se revierte al final)
delete from productos; delete from categorias;

-- Usuarios: admin + A, B, C, D, E(pendiente)
insert into auth.users (id, email, aud, role, raw_user_meta_data) values
 ('00000000-0000-0000-0000-00000000000a','admin@x.co','authenticated','authenticated','{"primer_nombre":"Admin","primer_apellido":"Sistema","segundo_apellido":"Acacias"}');
update empleados set es_admin = true, activo = true where email = 'admin@x.co';
insert into auth.users (id, email, aud, role, raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000001','a@x.co','authenticated','authenticated','{"primer_nombre":"Ana","segundo_nombre":" María ","primer_apellido":"Ruiz","segundo_apellido":"Gómez","tipo_documento":"CC","numero_documento":"1032456789"}'),
 ('00000000-0000-0000-0000-000000000002','b@x.co','authenticated','authenticated','{"primer_nombre":"Beto","primer_apellido":"Pardo","segundo_apellido":"Rojas","tipo_documento":"TI","numero_documento":"1032456789"}'),
 ('00000000-0000-0000-0000-000000000003','c@x.co','authenticated','authenticated','{"primer_nombre":"Caro","primer_apellido":"Díaz","segundo_apellido":"Mora","tipo_documento":"Pasaporte","numero_documento":"AB123456"}'),
 ('00000000-0000-0000-0000-000000000004','d@x.co','authenticated','authenticated','{"primer_nombre":"Darío","primer_apellido":"Gil","segundo_apellido":"León"}'),
 ('00000000-0000-0000-0000-000000000005','e@x.co','authenticated','authenticated','{"primer_nombre":"Eva","primer_apellido":"Soto","segundo_apellido":"Vega"}');

do $$ begin
  assert (select count(*) from empleados) = 6, 'perfiles creados';
  assert (select count(*) from empleados where activo) = 1, 'solo admin activo';
  assert (select count(*) from notificaciones where tipo='registro_pendiente') = 5, 'admin notificado 5 veces';
  assert (select nombre from empleados where email='a@x.co') = 'Ana Ruiz', 'nombre visible: primer nombre + primer apellido';
  assert (select nombre_completo from empleados where email='a@x.co') = 'Ana María Ruiz Gómez', 'nombre completo sin espacios sobrantes';
  assert (select segundo_nombre is null from empleados where email='b@x.co'), 'segundo nombre opcional';
  assert (select tipo_documento::text || ' ' || numero_documento from empleados where email='a@x.co') = 'CC 1032456789', 'documento del registro';
  assert (select tipo_documento is null and numero_documento is null from empleados where email='d@x.co'), 'sin documento';
  begin
    insert into auth.users (id, email, aud, role, raw_user_meta_data) values
     ('00000000-0000-0000-0000-000000000009','f@x.co','authenticated','authenticated','{"primer_nombre":"Fer","primer_apellido":"Gil","segundo_apellido":"Paz","tipo_documento":"CC","numero_documento":"1032456789"}');
    assert false, 'documento repetido';
  exception when unique_violation then null; end;
  begin
    insert into auth.users (id, email, aud, role, raw_user_meta_data) values
     ('00000000-0000-0000-0000-000000000009','f@x.co','authenticated','authenticated','{"primer_nombre":"Fer","primer_apellido":"Gil","segundo_apellido":"Paz","tipo_documento":"CC","numero_documento":"12AB34"}');
    assert false, 'cédula solo con dígitos';
  exception when check_violation then null; end;
  begin
    insert into auth.users (id, email, aud, role, raw_user_meta_data) values
     ('00000000-0000-0000-0000-000000000009','f@x.co','authenticated','authenticated','{"primer_nombre":"Fer","primer_apellido":"Gil","segundo_apellido":"Paz","tipo_documento":"CC"}');
    assert false, 'tipo sin número';
  exception when check_violation then null; end;
  begin
    insert into auth.users (id, email, aud, role, raw_user_meta_data) values
     ('00000000-0000-0000-0000-000000000009','f@x.co','authenticated','authenticated','{"primer_nombre":"Fer","primer_apellido":"Gil"}');
    assert false, 'segundo apellido obligatorio';
  exception when raise_exception then null; end;
  begin
    insert into auth.users (id, email, aud, role, raw_user_meta_data) values
     ('00000000-0000-0000-0000-000000000009','f@x.co','authenticated','authenticated','{"primer_apellido":"Gil","segundo_apellido":"Paz"}');
    assert false, 'primer nombre obligatorio';
  exception when not_null_violation then null; end;
end $$;

create temp table r(k text primary key, v bigint);
grant all on r to authenticated;

-- ===== Como E (pendiente): no ve nada, no puede auto-aprobarse =====
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000005"}';
do $$ begin
  assert (select count(*) from empleados) = 1, 'pendiente solo se ve a sí mismo';
  begin
    update empleados set activo = true where id = auth.uid();
    assert false, 'no debería poder auto-activarse';
  exception when insufficient_privilege then null; end;
  begin
    update empleados set es_admin = true where id = auth.uid();
    assert false, 'no debería poder hacerse admin';
  exception when insufficient_privilege then null; end;
  begin
    perform actualizar_empleado(auth.uid(), true, true);
    assert false, 'RPC solo admin';
  exception when raise_exception then null; end;
  begin
    update empleados set numero_documento = '55555555' where id = auth.uid();
    assert false, 'no debería poder cambiar su documento';
  exception when insufficient_privilege then null; end;
  begin
    perform actualizar_documento_empleado(auth.uid(), 'CC', '55555555');
    assert false, 'RPC de documento solo admin';
  exception when raise_exception then null; end;
  begin
    insert into categorias (nombre) values ('hack');
    assert false, 'pendiente no crea categorias';
  exception when insufficient_privilege then null; end;
  begin
    update empleados set nombre = 'hack' where id = auth.uid();
    assert false, 'nombre es generado';
  exception when generated_always then null; end;
  begin
    update empleados set primer_nombre = ' Eva' where id = auth.uid();
    assert false, 'nombre con espacios sobrantes';
  exception when check_violation then null; end;
  begin
    update empleados set segundo_apellido = null where id = auth.uid();
    assert false, 'no puede borrar su apellido';
  exception when raise_exception then null; end;
end $$;
-- sí puede cambiar su nombre
update empleados set segundo_nombre = 'Marcela', primer_apellido = 'Soto Ramos' where id = auth.uid();
do $$ begin
  assert (select nombre_completo from empleados where id = auth.uid()) = 'Eva Marcela Soto Ramos Vega', 'cambia su nombre';
end $$;

-- ===== Admin aprueba A, B, C, D =====
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a"}';
select actualizar_empleado(id, true, false) from empleados where email in ('a@x.co','b@x.co','c@x.co','d@x.co');
do $$ begin
  assert (select count(*) from empleados) = 6, 'admin ve todos';
  begin perform actualizar_empleado(auth.uid(), true, false); assert false;
  exception when raise_exception then null; end;
  -- El admin completa el documento de D (registrado antes de pedirlo)
  perform actualizar_documento_empleado('00000000-0000-0000-0000-000000000004', 'CC', '79123456');
  assert (select numero_documento from empleados where email='d@x.co') = '79123456', 'admin completa documento';
  begin perform actualizar_documento_empleado('00000000-0000-0000-0000-000000000004', 'CC', '1032456789'); assert false;
  exception when unique_violation then null; end;
end $$;

-- ===== Perfil: cada uno cambia solo su nombre; el correo se copia desde Auth =====
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001"}';
do $$ begin
  update empleados set primer_nombre = 'hack' where id = '00000000-0000-0000-0000-000000000002';
  assert (select nombre from empleados where id = '00000000-0000-0000-0000-000000000002') = 'Beto Pardo', 'no cambia el nombre de otro';
end $$;
reset role;
update auth.users set email = 'dario@x.co' where id = '00000000-0000-0000-0000-000000000004';
do $$ begin
  assert (select email from empleados where id = '00000000-0000-0000-0000-000000000004') = 'dario@x.co', 'correo sincronizado';
end $$;
set local role authenticated;

-- ===== Como A: crea categorías y productos, se hace socio de todo =====
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001"}';
insert into categorias (nombre) values ('Pines'),('Repelentes'),('Camisetas'),('Alfajores');
-- Primero socio: solo los socios de la categoría (o un admin) le agregan productos
insert into socios (empleado_id, categoria_id) select auth.uid(), id from categorias;
insert into productos (categoria_id, nombre, precio)
select id, nombre || ' std', case nombre when 'Pines' then 5000 when 'Repelentes' then 12000
                                         when 'Camisetas' then 30000 else 3000 end from categorias;
insert into inventario_movimientos (producto_id, tipo, cantidad)
select id, 'entrada', 10 from productos;

-- ===== B socio de pines; C de repelentes y camisetas; D de camisetas =====
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002"}';
insert into socios (empleado_id, categoria_id) select auth.uid(), id from categorias where nombre='Pines';
do $$ begin
  begin
    insert into socios (empleado_id, categoria_id)
    select '00000000-0000-0000-0000-000000000003', id from categorias where nombre='Pines';
    assert false, 'no puede inscribir a otro';
  exception when insufficient_privilege then null; end;
  begin
    insert into inventario_movimientos (producto_id, tipo, cantidad)
    select p.id, 'entrada', 5 from productos p join categorias c on c.id=p.categoria_id where c.nombre='Alfajores';
    assert false, 'no socio no mueve inventario';
  exception when insufficient_privilege then null; end;
  begin
    insert into productos (categoria_id, nombre, precio) select id, 'Alfajor falso', 1000 from categorias where nombre='Alfajores';
    assert false, 'no socio no agrega productos a la categoría';
  exception when insufficient_privilege then null; end;
end $$;
-- Fotos: B sube la de pines (es socio) pero no la de alfajores; la ruta siempre es '<id>/<n>.webp'
do $$
declare v_pines bigint := (select id from productos where nombre='Pines std');
        v_alf   bigint := (select id from productos where nombre='Alfajores std');
begin
  insert into storage.objects (bucket_id, name) values ('productos', v_pines || '/1.webp');
  update productos set foto = v_pines || '/1.webp' where id = v_pines;
  assert (select foto from productos where id = v_pines) = v_pines || '/1.webp', 'socio asigna la foto';
  begin
    insert into storage.objects (bucket_id, name) values ('productos', v_alf || '/1.webp');
    assert false, 'no socio no sube fotos';
  exception when insufficient_privilege then null; end;
  begin
    update productos set foto = v_pines || '/1.png' where id = v_pines;
    assert false, 'la foto debe ser .webp';
  exception when check_violation then null; end;
  begin
    update productos set foto = v_alf || '/1.webp' where id = v_pines;
    assert false, 'la carpeta es el id del producto';
  exception when check_violation then null; end;
end $$;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000003"}';
insert into socios (empleado_id, categoria_id) select auth.uid(), id from categorias where nombre in ('Repelentes','Camisetas');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000004"}';
insert into socios (empleado_id, categoria_id) select auth.uid(), id from categorias where nombre='Camisetas';

-- ===== B (no socio de alfajores ni repelentes) vende de todo =====
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002"}';
insert into r select 'venta_b', registrar_venta(
  (select jsonb_agg(jsonb_build_object('producto_id', id, 'cantidad', 2)) from productos), 'venta', null, 'mixta');
do $$ declare v_id bigint := (select v from r where k='venta_b'); begin
  assert (select count(*) from venta_items where venta_id = v_id) = 4, '4 items';
  assert (select count(*) from venta_items where venta_id = v_id and precio_unitario = precio_lista) = 4,
         'sin precio se cobra el de lista';
  -- Stock insuficiente
  begin
    perform registrar_venta(jsonb_build_array(jsonb_build_object('producto_id',
      (select id from productos where nombre='Alfajores std'), 'cantidad', 9)));
    assert false, 'stock insuficiente';
  exception when raise_exception then null; end;
  -- Devolver más de lo vendido
  begin
    perform registrar_venta(jsonb_build_array(jsonb_build_object('producto_id',
      (select id from productos where nombre='Pines std'), 'cantidad', 3)), 'devolucion', v_id);
    assert false, 'devolución excesiva';
  exception when raise_exception then null; end;
  -- Devolución suelta, sin la venta de la que sale
  begin
    perform registrar_venta(jsonb_build_array(jsonb_build_object('producto_id',
      (select id from productos where nombre='Pines std'), 'cantidad', 1)), 'devolucion', null);
    assert false, 'devolución sin venta de origen';
  exception when raise_exception then null; end;
  -- No puede insertar ventas directamente
  begin
    insert into ventas (tipo) values ('venta');
    assert false, 'insert directo prohibido';
  exception when insufficient_privilege then null; end;
  -- Retiro de repelentes: B no es socio
  begin
    insert into retiros (categoria_id, monto) select id, 1000 from categorias where nombre='Repelentes';
    assert false, 'B no retira repelentes';
  exception when insufficient_privilege or raise_exception then null; end;
end $$;
-- Devolución válida de 1 pin (en dos pasos: 1 y luego 1 => total 2 = lo vendido)
select registrar_venta(jsonb_build_array(jsonb_build_object('producto_id',
  (select id from productos where nombre='Pines std'), 'cantidad', 1)), 'devolucion', (select v from r where k='venta_b'));
select registrar_venta(jsonb_build_array(jsonb_build_object('producto_id',
  (select id from productos where nombre='Pines std'), 'cantidad', 1)), 'devolucion', (select v from r where k='venta_b'));
do $$ begin
  begin
    perform registrar_venta(jsonb_build_array(jsonb_build_object('producto_id',
      (select id from productos where nombre='Pines std'), 'cantidad', 1)), 'devolucion', (select v from r where k='venta_b'));
    assert false, 'ya se devolvió todo';
  exception when raise_exception then null; end;
end $$;

-- ===== A retira de repelentes (C debe ser notificado) =====
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001"}';
do $$ begin
  assert (select stock from stock_producto where nombre='Pines std') = 10, 'stock pines repuesto';
  assert (select stock from stock_producto where nombre='Repelentes std') = 8, 'stock repelentes';
  assert (select saldo from saldo_categoria where nombre='Repelentes') = 24000, 'saldo repelentes';
  assert (select saldo from saldo_categoria where nombre='Pines') = 0, 'saldo pines tras devolución';
  begin
    insert into retiros (categoria_id, monto) select id, 30000 from categorias where nombre='Repelentes';
    assert false, 'supera saldo';
  exception when raise_exception then null; end;
end $$;
insert into retiros (categoria_id, monto) select id, 20000 from categorias where nombre='Repelentes';
-- Salir de la sociedad de pines y no poder reactivar por update
update socios set activo = false, salio_en = now()
where empleado_id = auth.uid() and categoria_id = (select id from categorias where nombre='Pines');
do $$ begin
  begin
    update socios set activo = true where empleado_id = auth.uid();
    assert false, 'no reactivar por update';
  exception when insufficient_privilege then null; end;
end $$;

-- ===== C revisa notificaciones y reporte =====
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000003"}';
do $$ begin
  assert (select count(*) from notificaciones where tipo='retiro') = 1, 'C notificado del retiro';
  assert (select count(*) from notificaciones where tipo='nuevo_socio') = 1, 'C notificado de D en camisetas';
  assert (select count(*) from notificaciones) = 3, 'C: aprobada + retiro + nuevo socio';
  assert (select count(*) from reporte_socio('trimestre', '2020-01-01', '2100-01-01')) = 2, 'C ve 2 productos';
  assert (select sum(retiros) from retiros_socio('2020-01-01', '2100-01-01') where categoria='Repelentes') = 20000, 'retiros por categoría';
  assert (select mensaje from notificaciones where tipo='retiro') = 'Ana Ruiz retiró $20.000 de Repelentes', 'el aviso nombra la categoría';
  assert (select sum(ventas_netas) from reporte_socio('dia', '2020-01-01', '2100-01-01'))
       = (select sum(ventas_netas) from reporte_socio('anio', '2020-01-01', '2100-01-01')), 'por día suma igual que por año';
  assert (select unidades_base from inventario_socio('2020-01-01', '2100-01-01') where producto='Repelentes std') = 10, 'base repelentes';
  assert (select unidades_quedan from inventario_socio('2020-01-01', '2100-01-01') where producto='Repelentes std') = 8, 'quedan repelentes';
  assert (select sum(unidades_base - unidades_perdidas - unidades_quedan) from inventario_socio('2020-01-01', '2100-01-01'))
       = (select sum(unidades) from reporte_socio('anio', '2020-01-01', '2100-01-01')), 'base - perdidas - quedan = vendidas';
  assert (select unidades_base from inventario_socio('2100-01-01', '2100-01-01') where producto='Repelentes std') = 8,
         'periodo futuro: la base es el stock que quedó';
  assert (select count(*) from ventas) = 1, 'C ve la venta de B (es socio de items)';
  assert (select count(*) from venta_items) = 2, 'C solo ve items de sus productos';
end $$;
update notificaciones set leida = true;

-- ===== B: notificaciones y reporte =====
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002"}';
do $$ begin
  -- B: aprobada + A se unió a pines? (A ya era socio antes que B) => solo aprobada
  assert (select count(*) from notificaciones) = 1, 'B solo tiene aprobada';
  assert (select count(*) from reporte_socio('mes', '2020-01-01', '2100-01-01')) = 1, 'B ve solo pines';
  assert (select count(*) from inventario_socio('2020-01-01', '2100-01-01')) = 1, 'B: inventario solo de pines';
end $$;

-- ===== B vende con descuento (va al final para no alterar los conteos de arriba) =====
insert into r select 'venta_desc', registrar_venta(jsonb_build_array(jsonb_build_object(
  'producto_id', (select id from productos where nombre='Alfajores std'), 'cantidad', 1, 'precio_unitario', 2500)));
do $$ declare v_id bigint := (select v from r where k='venta_desc'); begin
  assert (select precio_unitario from venta_items where venta_id = v_id) = 2500, 'cobra el precio con descuento';
  assert (select precio_lista from venta_items where venta_id = v_id) = 3000, 'guarda el precio de lista';
  begin
    perform registrar_venta(jsonb_build_array(jsonb_build_object(
      'producto_id', (select id from productos where nombre='Alfajores std'), 'cantidad', 1, 'precio_unitario', 3500)));
    assert false, 'no se cobra más que el precio de lista';
  exception when raise_exception then null; end;
  begin
    perform registrar_venta(jsonb_build_array(jsonb_build_object(
      'producto_id', (select id from productos where nombre='Alfajores std'), 'cantidad', 1, 'precio_unitario', -1)));
    assert false, 'precio negativo';
  exception when raise_exception then null; end;
  -- La devolución reembolsa lo que se cobró, aunque el cliente mande otro precio
  perform registrar_venta(jsonb_build_array(jsonb_build_object(
    'producto_id', (select id from productos where nombre='Alfajores std'), 'cantidad', 1, 'precio_unitario', 0)),
    'devolucion', v_id);
  assert (select vi.precio_unitario from venta_items vi join ventas v on v.id = vi.venta_id
          where v.venta_origen_id = v_id) = 2500, 'devolución al precio con descuento';
  assert (select vi.precio_lista from venta_items vi join ventas v on v.id = vi.venta_id
          where v.venta_origen_id = v_id) = 3000, 'devolución conserva el precio de lista';
end $$;

-- ===== El saldo es de toda la categoría, no de un producto suelto =====
-- A agrega otro repelente y lo vende: la categoría junta lo de ambos productos
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001"}';
insert into productos (categoria_id, nombre, precio) select id, 'Repelentes XL', 10000 from categorias where nombre='Repelentes';
insert into inventario_movimientos (producto_id, tipo, cantidad) select id, 'entrada', 5 from productos where nombre='Repelentes XL';
do $$ begin
  perform registrar_venta(jsonb_build_array(jsonb_build_object(
    'producto_id', (select id from productos where nombre='Repelentes XL'), 'cantidad', 1)));
  assert (select saldo from saldo_categoria where nombre='Repelentes') = 14000, 'saldo de la categoría: 4.000 + 10.000';
  begin
    insert into retiros (categoria_id, monto) select id, 15000 from categorias where nombre='Repelentes';
    assert false, 'supera el saldo de la categoría';
  exception when raise_exception then null; end;
end $$;
-- 12.000 es más de lo que dejó cada producto por separado, pero cabe en la categoría
insert into retiros (categoria_id, monto) select id, 12000 from categorias where nombre='Repelentes';
do $$ begin
  assert (select saldo from saldo_categoria where nombre='Repelentes') = 2000, 'saldo tras retirar de la categoría';
end $$;

-- ===== Conteo físico: el faltante queda como ajuste y el reporte lo muestra como perdidas =====
-- A sigue en sesión. Repelentes XL: entraron 5 y se vendió 1, el sistema dice 4
do $$ declare v_id bigint := (select id from productos where nombre='Repelentes XL'); begin
  assert registrar_conteo(v_id, 3) = -1, 'se contaron 3: falta 1';
  assert (select stock from stock_producto where producto_id = v_id) = 3, 'el stock queda en lo contado';
  assert (select nota from inventario_movimientos where producto_id = v_id and tipo = 'ajuste') = 'Conteo físico: 3 (sistema: 4)',
         'la nota deja el conteo y lo que decía el sistema';
  assert registrar_conteo(v_id, 3) = 0, 'cuadra';
  assert (select count(*) from inventario_movimientos where producto_id = v_id and tipo = 'ajuste') = 1, 'si cuadra no registra nada';
  assert (select unidades_perdidas from inventario_socio('2020-01-01', '2100-01-01') where producto='Repelentes XL') = 1, 'perdidas';
  assert (select unidades_base - unidades_perdidas - unidades_quedan from inventario_socio('2020-01-01', '2100-01-01')
          where producto='Repelentes XL') = 1, 'base - perdidas - quedan = vendidas';
  -- Un sobrante suma al stock pero no borra la pérdida
  assert registrar_conteo(v_id, 4) = 1, 'se contaron 4: sobra 1';
  assert (select unidades_perdidas from inventario_socio('2020-01-01', '2100-01-01') where producto='Repelentes XL') = 1,
         'el sobrante no descuenta perdidas';
  assert (select unidades_perdidas from inventario_socio('2100-01-01', '2100-01-01') where producto='Repelentes XL') = 0,
         'las perdidas son del periodo';
  begin
    perform registrar_conteo(v_id, -1);
    assert false, 'conteo negativo';
  exception when raise_exception then null; end;
end $$;
-- B no es socio de repelentes: no puede contarlos
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002"}';
do $$ begin
  begin
    perform registrar_conteo((select id from productos where nombre='Repelentes XL'), 0);
    assert false, 'conteo de quien no es socio';
  exception when insufficient_privilege then null; end;
end $$;

-- ===== Productos sin inventario: sin stock, se venden sin tope y no admiten movimientos =====
-- A es socio de Camisetas; un producto nuevo para no alterar los conteos de arriba
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001"}';
insert into productos (categoria_id, nombre, precio, maneja_inventario)
select id, 'Camiseta estampada', 8000, false from categorias where nombre='Camisetas';
do $$ declare v_id bigint := (select id from productos where nombre='Camiseta estampada'); begin
  assert (select stock from stock_producto where producto_id = v_id) is null, 'sin inventario no hay stock';
  -- Sin ninguna entrada se venden 50
  perform registrar_venta(jsonb_build_array(jsonb_build_object('producto_id', v_id, 'cantidad', 50)));
  assert (select sum(unidades) from reporte_socio('anio', '2020-01-01', '2100-01-01') where producto='Camiseta estampada') = 50,
         'las ventas sin inventario cuentan en el reporte';
  assert (select maneja_inventario from inventario_socio('2020-01-01', '2100-01-01') where producto='Camiseta estampada') = false,
         'el reporte dice que no lleva inventario';
  assert (select unidades_base is null and unidades_perdidas is null and unidades_quedan is null
          from inventario_socio('2020-01-01', '2100-01-01') where producto='Camiseta estampada'),
         'sin inventario: base, perdidas y quedan van en null';
  begin
    insert into inventario_movimientos (producto_id, tipo, cantidad) values (v_id, 'entrada', 5);
    assert false, 'sin inventario no hay entradas';
  exception when raise_exception then null; end;
  begin
    perform registrar_conteo(v_id, 0);
    assert false, 'sin inventario no hay conteos';
  exception when raise_exception then null; end;
end $$;

-- ===== Eliminar y restaurar productos y categorías =====
-- A crea Snacks (socio) con tres productos; C también se hace socio
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001"}';
insert into categorias (nombre) values ('Snacks');
insert into socios (empleado_id, categoria_id) select auth.uid(), id from categorias where nombre='Snacks';
-- Galletas se vende sin inventario; Maní sí lleva
insert into productos (categoria_id, nombre, precio, maneja_inventario)
select id, n, 2000, n = 'Maní' from categorias, unnest(array['Papas','Galletas','Maní']) n where nombre='Snacks';
insert into storage.objects (bucket_id, name) select 'productos', id || '/1.webp' from productos where nombre='Papas';
update productos set foto = id || '/1.webp' where nombre='Papas';
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000003"}';
insert into socios (empleado_id, categoria_id) select auth.uid(), id from categorias where nombre='Snacks';

-- B no es socio de Snacks: no elimina, no restaura y no archiva por update
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002"}';
do $$ declare v_id bigint := (select id from productos where nombre='Papas'); begin
  begin perform eliminar_producto(v_id); assert false, 'no socio elimina producto';
  exception when insufficient_privilege then null; end;
  begin perform eliminar_categoria((select categoria_id from productos where id = v_id)); assert false, 'no socio elimina categoría';
  exception when insufficient_privilege then null; end;
end $$;

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001"}';
do $$
declare v_papas bigint := (select id from productos where nombre='Papas');
        v_gall  bigint := (select id from productos where nombre='Galletas');
        v_mani  bigint := (select id from productos where nombre='Maní');
        v_otra  bigint;
begin
  begin update productos set eliminado_en = now() where id = v_gall; assert false, 'archivar por update';
  exception when insufficient_privilege then null; end;

  -- Sin historial se borra de verdad y devuelve la foto, que queda sin dueño
  assert eliminar_producto(v_papas) = v_papas || '/1.webp', 'devuelve la foto del borrado';
  assert not exists (select 1 from productos where id = v_papas), 'sin historial se borra';
  assert foto_sin_producto(v_papas), 'la foto del borrado la puede quitar cualquiera';
  begin perform eliminar_producto(v_papas); assert false, 'eliminar dos veces';
  exception when raise_exception then null; end;

  -- Con ventas se archiva: conserva activo, no se vende ni admite inventario
  perform registrar_venta(jsonb_build_array(jsonb_build_object('producto_id', v_gall, 'cantidad', 1)));
  assert eliminar_producto(v_gall) is null, 'archivado no devuelve foto';
  assert (select eliminado_en is not null and activo from productos where id = v_gall), 'archivado conserva activo';
  begin
    perform registrar_venta(jsonb_build_array(jsonb_build_object('producto_id', v_gall, 'cantidad', 1)));
    assert false, 'vender un archivado';
  exception when raise_exception then null; end;
  begin
    insert into inventario_movimientos (producto_id, tipo, cantidad) values (v_gall, 'entrada', 5);
    assert false, 'inventario de un archivado';
  exception when raise_exception then null; end;

  -- Su nombre queda libre; restaurarlo con el nombre ocupado avisa
  insert into productos (categoria_id, nombre, precio) select categoria_id, 'Galletas', 1500 from productos where id = v_gall
  returning id into v_otra;
  begin perform restaurar_producto(v_gall); assert false, 'restaurar con nombre ocupado';
  exception when raise_exception then assert sqlerrm like 'Ya hay otro producto llamado Galletas en Snacks%', sqlerrm; end;
  perform eliminar_producto(v_otra);
  perform restaurar_producto(v_gall);
  assert (select eliminado_en is null and activo from productos where id = v_gall), 'restaurado como estaba';
  perform registrar_venta(jsonb_build_array(jsonb_build_object('producto_id', v_gall, 'cantidad', 1)));

  -- Maní tiene inventario: se archiva solo, antes que la categoría
  insert into inventario_movimientos (producto_id, tipo, cantidad) values (v_mani, 'entrada', 3);
  perform eliminar_producto(v_mani);
end $$;

-- Categoría con saldo: primero hay que retirarlo
do $$ declare v_cat bigint := (select id from categorias where nombre='Snacks'); begin
  begin perform eliminar_categoria(v_cat); assert false, 'categoría con saldo';
  exception when raise_exception then
    assert sqlerrm = 'La categoría aún tiene $4.000 de saldo. Retíralo antes de eliminarla', sqlerrm;
  end;
end $$;
insert into retiros (categoria_id, monto) select id, 4000 from categorias where nombre='Snacks';
do $$
declare v_cat  bigint := (select id from categorias where nombre='Snacks');
        v_gall bigint := (select id from productos where nombre='Galletas' and eliminado_en is null);
        v_mani bigint := (select id from productos where nombre='Maní');
begin
  assert eliminar_categoria(v_cat) = '{}', 'con historial se archiva y no devuelve fotos';
  assert (select eliminado_en is not null from categorias where id = v_cat), 'categoría archivada';
  assert (select eliminado_en is not null from productos where id = v_gall), 'sus productos se archivan con ella';
  begin perform restaurar_producto(v_gall); assert false, 'restaurar producto de categoría archivada';
  exception when raise_exception then assert sqlerrm = 'Primero restaura la categoría Snacks', sqlerrm; end;
  begin
    insert into productos (categoria_id, nombre, precio) values (v_cat, 'Chicles', 500);
    assert false, 'agregar productos a una categoría archivada';
  exception when insufficient_privilege then null; end;
  perform restaurar_categoria(v_cat);
  assert (select eliminado_en is null from categorias where id = v_cat), 'categoría restaurada';
  assert (select eliminado_en is null from productos where id = v_gall), 'vuelven los productos archivados con ella';
  assert (select eliminado_en is not null from productos where id = v_mani), 'el que se eliminó antes sigue eliminado';
  perform eliminar_categoria(v_cat);
end $$;

-- C (el otro socio) recibe el aviso; D no puede hacerse socio de la archivada
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000003"}';
do $$ begin
  assert (select count(*) from notificaciones where tipo='categoria_eliminada' and mensaje='Ana Ruiz eliminó la categoría Snacks') = 2,
         'el otro socio recibe el aviso cada vez';
end $$;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000004"}';
do $$ begin
  begin
    insert into socios (empleado_id, categoria_id) select auth.uid(), id from categorias where nombre='Snacks';
    assert false, 'socio de una categoría archivada';
  exception when insufficient_privilege then null; end;
  begin perform restaurar_categoria((select id from categorias where nombre='Snacks')); assert false, 'no socio restaura';
  exception when insufficient_privilege then null; end;
end $$;

-- Categoría sin historial: se borra con sus socios y productos, y devuelve las fotos
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001"}';
insert into categorias (nombre) values ('Vacía');
insert into socios (empleado_id, categoria_id) select auth.uid(), id from categorias where nombre='Vacía';
insert into productos (categoria_id, nombre, precio) select id, 'Nada', 1000 from categorias where nombre='Vacía';
insert into storage.objects (bucket_id, name) select 'productos', id || '/1.webp' from productos where nombre='Nada';
update productos set foto = id || '/1.webp' where nombre='Nada';
do $$
declare v_cat bigint := (select id from categorias where nombre='Vacía');
        v_prod bigint := (select id from productos where nombre='Nada');
begin
  assert eliminar_categoria(v_cat) = array[v_prod || '/1.webp'], 'devuelve las fotos de sus productos';
  assert not exists (select 1 from categorias where id = v_cat), 'categoría borrada';
  assert not exists (select 1 from productos where id = v_prod), 'productos borrados';
  assert not exists (select 1 from socios where categoria_id = v_cat), 'socios borrados';
end $$;

-- ===== anon no ve nada =====
reset role;
set local role anon;
do $$ begin
  begin perform 1 from stock_producto; assert false, 'anon stock';
  exception when insufficient_privilege then null; end;
  -- …salvo el latido del cron, que no lee ninguna tabla
  assert latido() is not null, 'anon latido';
end $$;

reset role;
select 'TODAS LAS PRUEBAS PASARON' as resultado;
rollback;
