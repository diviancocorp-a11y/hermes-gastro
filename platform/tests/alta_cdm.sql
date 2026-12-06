-- Verificacion de solo lectura para ejecutar despues de aplicar 0158_alta_cdm.sql.
with tenant as (
  select id, slug, name, vertical, operation_mode, country, currency, timezone, channels, status, plan_id
    from public.tenants
   where slug = 'cdm'
), catalogo as (
  select public.get_catalog(slug) as data from tenant
)
select jsonb_build_object(
  'tenant', (select to_jsonb(t) from tenant t),
  'sucursal', (
    select jsonb_build_object('name', b.name, 'timezone', b.timezone, 'is_default', b.is_default, 'active', b.active)
      from public.branches b join tenant t on t.id = b.tenant_id
     where b.name = 'Principal' and b.is_default
  ),
  'membresia', (
    select jsonb_build_object('roles', m.roles, 'branch_id', m.branch_id)
      from public.tenant_members m join tenant t on t.id = m.tenant_id
      join auth.users u on u.id = m.user_id
     where lower(u.email) = 'ricardo.r@grupodivianco.com'
       and m.branch_id is null
  ),
  'settings', (
    select jsonb_build_object(
      'biz_name', s.biz_name, 'logo_color', s.logo_color, 'catalog_theme', s.catalog_theme,
      'store_open', s.store_open, 'has_physical_store', s.has_physical_store,
      'logo_url', s.logo_url, 'favicon_url', s.favicon_url
    )
      from public.settings s join tenant t on t.id = s.tenant_id
  ),
  'catalogo', (
    select jsonb_build_object(
      'biz_name', data #>> '{settings,biz_name}',
      'catalog_theme', data #>> '{settings,catalog_theme}',
      'catalogo_activo', data #> '{settings,catalogo_activo}',
      'has_physical_store', data #> '{settings,has_physical_store}',
      'productos', jsonb_array_length(data->'products')
    ) from catalogo
  )
) as alta_cdm;
