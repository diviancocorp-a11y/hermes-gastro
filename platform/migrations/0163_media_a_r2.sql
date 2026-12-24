-- Aplicada via MCP el 24/dic/2026 (pedido de Ricky: "todo lo pesado se guarda
-- en R2 de Cloudflare asi no me vuelve a bloquear Supabase").
--
-- Las fotos y la musica de los tenants pasan del bucket `tenant-images` de
-- Supabase Storage al bucket R2 `dico-media`, publicado en
-- https://dico-media.grupodivianco.com/. Supabase free corto el proyecto el
-- 9/dic por pasarse del cupo; la base (26 MB) y el storage (54 MB) estaban
-- lejos del limite, asi que lo que se gasto fue la salida de datos de las
-- imagenes publicas. R2 no cobra la salida.
--
-- Los 115 objetos ya estan copiados a R2 con la MISMA clave
-- (<tenant_id>/<archivo>), asi que alcanza con cambiar el origen de la URL.
-- audit_log y consola_log no se tocan: son historia de lo que se cambio.
--
-- Reversible: el mismo replace al reves. Los archivos de Supabase quedan en
-- su lugar hasta confirmar que nada los pide.

do $$
declare
  viejo constant text := 'https://wwwzdgprsooyjgkuyoav.supabase.co/storage/v1/object/public/tenant-images/';
  nuevo constant text := 'https://dico-media.grupodivianco.com/';
begin
  update public.products set image_url = replace(image_url, viejo, nuevo)
   where image_url like viejo || '%';

  update public.settings set
    logo_url     = replace(logo_url, viejo, nuevo),
    favicon_url  = replace(favicon_url, viejo, nuevo),
    cover_url    = replace(cover_url, viejo, nuevo),
    og_image_url = replace(og_image_url, viejo, nuevo),
    music_url    = replace(music_url, viejo, nuevo),
    catalog_template_config = replace(catalog_template_config::text, viejo, nuevo)::jsonb
   where concat_ws(' ', logo_url, favicon_url, cover_url, og_image_url, music_url, catalog_template_config::text) like '%' || viejo || '%';

  update public.tenants set settings = replace(settings::text, viejo, nuevo)::jsonb
   where settings::text like '%' || viejo || '%';
end $$;
