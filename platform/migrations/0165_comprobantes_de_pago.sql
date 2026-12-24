-- SIN APLICAR (rama dico/comprobantes-r2, 24/dic/2026). Se aplica con el ok de
-- Ricky, junto con el deploy del worker dico-upload que suma /comprobante.
--
-- El comprobante de transferencia que sube el cliente en el checkout se perdia
-- siempre: Catalog.jsx lo subia al bucket `receipts` (no existe en el
-- edificio) y guardaba la ruta en orders.receipt_url (tampoco existe). Los dos
-- errores volvian como { error } y nadie los miraba, asi que el pedido salia
-- "con comprobante" y el negocio nunca lo veia. Con una cuenta manual el
-- comprobante es OBLIGATORIO por defecto: el cliente lo cargaba para nada.
--
-- Ahora va a R2, bucket PRIVADO `dico-comprobantes` (un comprobante muestra
-- datos bancarios: no puede tener URL publica). Lo escribe el worker
-- dico-upload y lo lee solo un miembro del negocio, por el mismo worker.
--
-- Expandir, no contraer: columna nueva nullable y una funcion nueva.

alter table public.orders add column if not exists receipt_key text;

comment on column public.orders.receipt_key is
  'Clave del comprobante del cliente en R2 (bucket privado dico-comprobantes). La escribe reservar_comprobante.';

-- Reserva el lugar del comprobante de un pedido y devuelve la clave R2 donde
-- el worker lo tiene que guardar, o null si no corresponde.
--
-- La llama el worker con la key publica (el cliente del checkout no tiene
-- sesion: es invitado). Por eso se cuida sola:
--   - el pedido existe y se creo hace menos de 2 horas,
--   - se paga por transferencia o Mercado Pago,
--   - todavia no tiene comprobante (una sola vez por pedido: nadie pisa el
--     comprobante de otro aunque conozca el id),
--   - la extension es de imagen o PDF.
-- La clave la arma la funcion: <tenant_id>/<order_id>-<epoch>.<ext>.
create or replace function public.reservar_comprobante(p_order_id uuid, p_ext text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tenant uuid;
  v_clave text;
  v_ext text := lower(coalesce(p_ext, ''));
begin
  if v_ext not in ('jpg', 'jpeg', 'png', 'webp', 'pdf') then
    return null;
  end if;

  select o.tenant_id into v_tenant
    from public.orders o
   where o.id = p_order_id
     and o.created_at > now() - interval '2 hours'
     and o.payment in ('transferencia', 'mercadopago')
     and o.receipt_key is null
   for update;

  if v_tenant is null then
    return null;
  end if;

  v_clave := v_tenant::text || '/' || p_order_id::text || '-'
          || floor(extract(epoch from now()))::bigint::text || '.' || v_ext;

  update public.orders set receipt_key = v_clave where id = p_order_id;
  return v_clave;
end;
$$;

revoke all on function public.reservar_comprobante(uuid, text) from public;
grant execute on function public.reservar_comprobante(uuid, text) to anon, authenticated;
