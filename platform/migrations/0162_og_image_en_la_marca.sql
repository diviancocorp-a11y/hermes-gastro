-- Aplicada via MCP el 07/dic/2026 (ok de Ricky: "aplica la mejora"). Verificado:
-- una sola firma, anon ejecuta, md5 de prosrc igual al cuerpo de este archivo.
--
-- get_tenant_brand devuelve tambien cover_url y og_image_url.
--
-- Para que api/og.js (la vista previa de WhatsApp) lea la imagen que el dueno
-- eligio en Personalizacion ("Imagen OG", settings.og_image_url) sin traer el
-- catalogo entero con get_catalog en cada pedido de un bot.
--
-- Es seguro exponerlas: son URLs de imagenes publicas del bucket. La portada
-- (cover_url) ya sale en get_catalog, y la imagen OG es la que el dueno elige
-- justamente para que se vea al compartir el sitio.
--
-- Compatible hacia atras: misma firma y mismo tipo de retorno (jsonb), solo
-- dos claves nuevas al final; el codigo que ya lee el resultado las ignora.
-- Por eso es create or replace, sin drop. Cuerpo identico al de 0092.

create or replace function public.get_tenant_brand(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'slug',         t.slug,
    'name',         coalesce(s.biz_name, t.name),
    'vertical',     t.vertical,
    'logo_letter',  coalesce(s.logo_letter, upper(left(coalesce(s.biz_name, t.name, 'D'), 1))),
    'logo_color',   s.logo_color,
    'logo_url',     s.logo_url,
    'favicon_url',  s.favicon_url,
    'slogan',       s.slogan,
    'cover_url',    s.cover_url,
    'og_image_url', s.og_image_url
  )
  from public.tenants t
  left join public.settings s on s.tenant_id = t.id
  where t.slug = lower(trim(coalesce(p_slug, '')))
  limit 1;
$$;

revoke all on function public.get_tenant_brand(text) from public;
grant execute on function public.get_tenant_brand(text) to anon, authenticated;
