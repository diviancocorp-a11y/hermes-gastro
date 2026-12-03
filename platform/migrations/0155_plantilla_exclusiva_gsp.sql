-- Aplicada via MCP el 3/dic/2026 (ok de Ricky en el chat). Test: platform/tests/plantilla_exclusiva.sql
-- 0155 — Plantilla exclusiva `gsp`: la web de servicios de GSP Tecnole.
--
-- Por que: GSP Tecnole (tenant gsptecnole, 0154) no vende por el catalogo: es
-- una web de servicios petroleros (inicio, servicios, Fausto Valve, equipo,
-- contacto por WhatsApp). La portada la arma su plantilla, que vive en
-- src/catalog-pro/plantillas/gsp/ y solo la puede usar ese tenant.
--
-- 1. Se amplia settings_catalog_template_check (+ 'gsp'). Nadie pierde nada:
--    todo valor valido de antes lo sigue siendo.
-- 2. private.plantilla_exclusiva_del_tenant() pasa de un `if` por plantilla a
--    un mapa plantilla -> slug (cochi -> cochi, gsp -> gsptecnole), el mismo de
--    PLANTILLAS_EXCLUSIVAS en src/lib/plantillaListas.js. Sigue corriendo
--    SIEMPRE, tambien sin sesion.
--
-- Lo viejo sigue andando: el codigo desplegado no conoce 'gsp' y no lo escribe.
-- La activacion de GSP (dato) es la 0156, DESPUES del deploy del front.

alter table public.settings
  drop constraint settings_catalog_template_check,
  add constraint settings_catalog_template_check
    check (catalog_template is null or catalog_template in ('default','pop','cochi','gsp'));

create or replace function private.plantilla_exclusiva_del_tenant()
returns trigger
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  -- plantilla exclusiva -> slug del unico tenant que la puede usar
  v_duenos constant jsonb := '{"cochi": "cochi", "gsp": "gsptecnole"}';
  v_dueno text;
  v_slug text;
begin
  v_dueno := v_duenos ->> new.catalog_template;
  if v_dueno is not null then
    select t.slug into v_slug from public.tenants t where t.id = new.tenant_id;
    if v_slug is distinct from v_dueno then
      raise exception 'plantilla_exclusiva: la plantilla % es solo del negocio %', new.catalog_template, v_dueno
        using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
revoke all on function private.plantilla_exclusiva_del_tenant() from public, anon, authenticated;
