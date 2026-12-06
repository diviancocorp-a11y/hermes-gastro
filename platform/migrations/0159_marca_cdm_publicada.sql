-- Aplicada via MCP el 06/dic/2026 tras verificar ambos SVG publicos. Publicacion e Instagram autorizados por Ricky.

do $$
declare
  v_tenant_id uuid;
  v_filas integer;
begin
  select t.id into strict v_tenant_id
    from public.tenants t
   where t.slug = 'cdm' and t.name = 'CDM'
     and exists (
       select 1
         from public.tenant_members m
         join auth.users u on u.id = m.user_id
        where m.tenant_id = t.id and m.branch_id is null
          and 'owner' = any(m.roles)
          and lower(u.email) = 'ricardo.r@grupodivianco.com'
     );

  update public.settings
     set logo_url = 'https://cdm.divianco.app/brand/cdm/logo.svg',
         favicon_url = 'https://cdm.divianco.app/brand/cdm/avatar.svg',
         instagram = 'cdm.tv'
   where tenant_id = v_tenant_id;

  get diagnostics v_filas = row_count;
  if v_filas <> 1 then
    raise exception 'La marca de CDM debe actualizar exactamente una fila';
  end if;
end $$;
