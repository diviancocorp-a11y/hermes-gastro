-- Aplicada via MCP el 05/dic/2026 (alta y administracion inicial autorizadas por Ricky). Verificada: tenant, settings, sucursal y roles owner.
-- Alta institucional. El vertical retail es un valor tecnico del esquema.

do $$
declare
  v_slug constant text := 'ciudadanosdelmundo';
  v_nombre constant text := 'Fundación Ciudadanos del Mundo';
  v_tenant public.tenants%rowtype;
  v_owner uuid;
  v_filas integer;
begin
  select id into strict v_owner
    from auth.users
   where lower(email) = 'ricardo.r@grupodivianco.com';

  select * into v_tenant from public.tenants where slug = v_slug;
  if found then
    if v_tenant.name is distinct from v_nombre
      or v_tenant.country is distinct from 'VE'
      or not exists (
        select 1 from public.tenant_members
         where tenant_id = v_tenant.id
           and user_id = v_owner
           and branch_id is null
           and 'owner' = any(roles)
      ) then
      raise exception 'El slug % ya existe con otra identidad o membresia', v_slug;
    end if;
    return;
  end if;

  insert into public.tenants (
    slug, name, vertical, operation_mode, country, currency, timezone, channels, status
  ) values (
    v_slug, v_nombre, 'retail', 'virtual', 'VE', 'USD', 'America/Caracas', array[]::text[], 'active'
  )
  returning * into strict v_tenant;

  insert into public.branches (tenant_id, name, timezone, is_default)
    values (v_tenant.id, 'Principal', 'America/Caracas', true);
  get diagnostics v_filas = row_count;
  if v_filas <> 1 then
    raise exception 'El alta de % debe crear una sucursal', v_slug;
  end if;

  if public.attach_owner(v_owner, v_slug, 'owner') is distinct from v_tenant.id then
    raise exception 'No se pudo vincular el administrador de %', v_slug;
  end if;

  -- El trigger de alta ya crea la fila de settings.
  update public.settings
     set biz_name = v_nombre,
         logo_color = '#102A3A',
         catalog_theme = 'ambar',
         slogan = 'Un mundo que se encuentra',
         whatsapp = '+584143001727'
   where tenant_id = v_tenant.id;
  get diagnostics v_filas = row_count;
  if v_filas <> 1 then
    raise exception 'El alta de % debe configurar una fila de settings', v_slug;
  end if;
end $$;
