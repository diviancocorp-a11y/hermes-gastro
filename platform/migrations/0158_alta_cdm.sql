-- Aplicada via MCP el 06/dic/2026 (alta y administracion inicial autorizadas por Ricky). Verificados tenant, settings, sucursal y rol owner.
-- CDM nace como tienda virtual del edificio, con la venta cerrada.

do $$
declare
  v_slug constant text := 'cdm';
  v_nombre constant text := 'CDM';
  v_owner uuid;
  v_tenant public.tenants%rowtype;
  v_filas integer;
begin
  select id into strict v_owner
    from auth.users
   where lower(email) = 'ricardo.r@grupodivianco.com';

  select * into v_tenant from public.tenants where slug = v_slug;
  if found then
    if v_tenant.name is distinct from v_nombre or v_tenant.country is distinct from 'VE' then
      raise exception 'El slug % ya existe con otra identidad', v_slug;
    end if;
  else
    insert into public.tenants (
      slug, name, vertical, operation_mode, country, currency, timezone, channels, status, plan_id
    ) values (
      v_slug, v_nombre, 'retail', 'virtual', 'VE', 'USD', 'America/Caracas',
      array['ecommerce']::text[], 'active', null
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
           logo_color = '#632BFF',
           catalog_theme = 'carbon',
           slogan = 'Streaming desde Margarita',
           store_open = false,
           has_physical_store = false
     where tenant_id = v_tenant.id;
    get diagnostics v_filas = row_count;
    if v_filas <> 1 then
      raise exception 'El alta de % debe configurar una fila de settings', v_slug;
    end if;
  end if;

  -- En una repeticion se verifica el alta sin restablecer la configuracion operativa.
  if not exists (
    select 1 from public.tenant_members
     where tenant_id = v_tenant.id and user_id = v_owner
       and branch_id is null and 'owner' = any(roles)
  ) then
    raise exception 'El slug % no tiene la membresia owner esperada', v_slug;
  end if;

  if not exists (
    select 1 from public.branches
     where tenant_id = v_tenant.id and name = 'Principal' and is_default
       and timezone = 'America/Caracas'
  ) then
    raise exception 'El slug % no tiene la sucursal Principal esperada', v_slug;
  end if;

  if not exists (select 1 from public.settings where tenant_id = v_tenant.id) then
    raise exception 'El slug % no tiene fila de settings', v_slug;
  end if;
end $$;
