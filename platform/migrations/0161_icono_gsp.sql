-- Aplicada via MCP el 06/dic/2026 (ok de Ricky: "Sí, cargalo"). Verificado:
-- settings y get_tenant_brand('gsptecnole') devuelven el icono nuevo.
--
-- Icono propio de GSP Tecnole (tenant gsptecnole) en settings. Lo usan el
-- manifest por tenant (api/manifest.js, "Agregar a inicio": exige PNG, JPEG o
-- WebP cuadrado de 192 px o mas, por eso logo_url es el PNG de 512), el panel
-- (TopbarNegocio, LoginScreen, icono de la pestania del admin) e instalarApp.
-- El SVG queda de favicon; el manifest lo descarta y usa el PNG.
-- Los archivos los genera scripts/generar-og-tenants.mjs y se publicaron con
-- el PR #121. Solo datos de un tenant: no cambia el schema.
-- No pisa una marca cargada: si logo_url o favicon_url ya tienen valor, falla.

do $$
declare
  v_filas integer;
begin
  update public.settings s
     set logo_url = 'https://gsptecnole.divianco.app/brand/gsp/icono-512.png',
         favicon_url = 'https://gsptecnole.divianco.app/brand/gsp/icono.svg'
    from public.tenants t
   where t.id = s.tenant_id
     and t.slug = 'gsptecnole'
     and s.logo_url is null
     and s.favicon_url is null;

  get diagnostics v_filas = row_count;
  if v_filas <> 1 then
    raise exception 'icono_gsp: se esperaba 1 fila de settings de gsptecnole sin logo ni favicon; se actualizaron %', v_filas;
  end if;
end $$;
