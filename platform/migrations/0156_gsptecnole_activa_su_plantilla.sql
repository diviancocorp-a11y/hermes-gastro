-- Aplicada via MCP el 3/dic/2026, ANTES del deploy del front: el tenant es nuevo
-- y vacio, y el front publicado no conoce `gsp` (lo trata como `default`), asi
-- que en produccion no cambia nada hasta que se publique PlantillaGsp. Se aplico
-- antes para poder verla en local y en el preview de Vercel.
-- 0156 — GSP Tecnole (tenant gsptecnole, 0154) pasa a su plantilla propia `gsp` (0155).
-- Solo datos. Si se aplicara antes del deploy, el front viejo no conoce `gsp`,
-- resolverPlantilla lo trata como `default` y se ve el catalogo vacio: no rompe.
-- La config (catalog_template_config) queda vacia: el contenido vive en
-- src/catalog-pro/plantillas/gsp/contenido.js.
--
-- Para volver atras: update public.settings set catalog_template = null
--   where tenant_id = (select id from public.tenants where slug = 'gsptecnole');

do $$
declare
  v_filas integer;
begin
  update public.settings s
     set catalog_template = 'gsp'
    from public.tenants t
   where t.id = s.tenant_id
     and t.slug = 'gsptecnole'
     and s.catalog_template is null;
  get diagnostics v_filas = row_count;
  if v_filas <> 1 then
    raise exception '0156: se esperaba actualizar 1 fila (gsptecnole sin plantilla) y fueron %', v_filas;
  end if;
end $$;
