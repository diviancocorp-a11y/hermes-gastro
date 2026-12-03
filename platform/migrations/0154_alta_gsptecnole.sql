-- Aplicada via MCP el 3/dic/2026 (ok de Ricky en el chat: tenant gsptecnole, Ricky como dueno).
-- El update de status a 'active' se sumo despues y se aplico aparte (execute_sql) el mismo dia.
-- 0154 — Alta del tenant GSP Tecnole (servicios petroleros, Venezuela).
--
-- Por que una migracion y no `npm run create-owner`: el dueno por ahora es Ricky
-- (ricardo.r@grupodivianco.com), que ya existe en auth.users con perfil propio, y
-- provision_owner inserta el perfil de nuevo (choca con la PK de profiles). Se
-- hace lo mismo que signup_tenant: tenant + sucursal + miembro, con attach_owner
-- (que no pisa el perfil). Cuando GSP tenga quien administre, attach_owner con
-- su usuario.
--
-- vertical 'retail': el check de tenants solo admite gastro|barber|retail y la
-- portada la reemplaza la plantilla exclusiva `gsp` (0155/0156), asi que el
-- rubro no se ve. Sin plan_id: las condiciones comerciales no estan definidas
-- (igual que los demas clientes de Divianco).
--
-- Idempotente: si el tenant ya existe no hace nada.

do $$
declare
  v_tenant uuid;
  v_owner uuid;
begin
  select id into v_tenant from public.tenants where slug = 'gsptecnole';
  if v_tenant is not null then
    return;
  end if;

  select id into v_owner from auth.users where lower(email) = 'ricardo.r@grupodivianco.com';
  if v_owner is null then
    raise exception 'no existe el usuario de Ricky';
  end if;

  insert into public.tenants(
    slug, name, vertical, operation_mode, country, currency, timezone, channels, settings)
  values (
    'gsptecnole', 'GSP Tecnole', 'retail', 'virtual', 'VE', 'USD', 'America/Caracas',
    array[]::text[],
    jsonb_build_object('logo_color', '#111111', 'catalog_theme', 'carbon', 'prep_time_min', 30))
  returning id into v_tenant;

  insert into public.branches(tenant_id, name, timezone, is_default)
    values (v_tenant, 'Principal', 'America/Caracas', true);

  perform public.attach_owner(v_owner, 'gsptecnole', 'owner');

  -- Como los demas clientes de Divianco: activo, sin prueba (el default es 'trial').
  update public.tenants set status = 'active' where id = v_tenant;

  update public.settings
     set biz_name = 'GSP Tecnole',
         catalog_theme = 'carbon',
         instagram = 'gsp_tecnole',
         slogan = 'Más de 20 años en levantamiento artificial y producción de pozos'
   where tenant_id = v_tenant;
end $$;
