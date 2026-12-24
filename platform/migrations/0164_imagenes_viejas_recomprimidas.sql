-- Aplicada via MCP el 24/dic/2026 (ok de Ricky: "Activa y recomprime").
--
-- Las 10 imagenes pesadas que estaban en uso, subidas antes de la regla de
-- 1 MB, se recomprimieron a WebP de hasta 1600 px con las transformaciones de
-- imagen de Cloudflare (prendidas solo para esto y apagadas al terminar):
--   - 8 fotos de producto de crazy-miga: de ~2,7 MB a ~230-300 KB cada una.
--   - logo de mia-estudio: de 1,4 MB a 35 KB.
--   - logo de la-nona-pato: de 520 KB a 56 KB.
-- La version nueva vive en R2 al lado de la original, con el mismo nombre y
-- sufijo `-1600.webp`. La original queda en su lugar (R2 y Supabase), asi que
-- revertir es el mismo replace al reves.
--
-- El favicon de mia-estudio (mismo archivo que su logo) queda en PNG: un
-- favicon WebP no lo muestran todos los navegadores.

do $$
declare
  base constant text := 'https://dico-media.grupodivianco.com/';
  k text;
  claves constant text[] := array[
    'eb7a0184-bb22-4f70-a87f-abd7fa81f08d/producto-1791562086916-k74g33',
    'eb7a0184-bb22-4f70-a87f-abd7fa81f08d/producto-1791753870015-1gc3z5',
    'eb7a0184-bb22-4f70-a87f-abd7fa81f08d/producto-1791561976532-58xzja',
    'eb7a0184-bb22-4f70-a87f-abd7fa81f08d/producto-1791753897013-aijshj',
    'eb7a0184-bb22-4f70-a87f-abd7fa81f08d/producto-1791561864103-u2qzgn',
    'eb7a0184-bb22-4f70-a87f-abd7fa81f08d/producto-1791562029489-g0h8u0',
    'eb7a0184-bb22-4f70-a87f-abd7fa81f08d/producto-1791562152397-96z7ff',
    'eb7a0184-bb22-4f70-a87f-abd7fa81f08d/producto-1791563519452-1u6ey9',
    'd3f27bf9-db9b-48be-9c7a-0bfe9b0e0bd2/marca-20261022/20412413dc2d-logo-y2k',
    'c8e3de7e-2fc9-44ad-b7e4-03bb73a94cdb/marca-20261019/d8c8e66604f2-logo-dico'
  ];
begin
  foreach k in array claves loop
    update public.products set image_url = base || k || '-1600.webp'
     where image_url = base || k || '.png';

    update public.settings set
      logo_url     = replace(logo_url, base || k || '.png', base || k || '-1600.webp'),
      cover_url    = replace(cover_url, base || k || '.png', base || k || '-1600.webp'),
      og_image_url = replace(og_image_url, base || k || '.png', base || k || '-1600.webp'),
      catalog_template_config = replace(catalog_template_config::text, base || k || '.png', base || k || '-1600.webp')::jsonb
     where concat_ws(' ', logo_url, cover_url, og_image_url, catalog_template_config::text) like '%' || base || k || '.png%';

    update public.tenants set settings = jsonb_set(settings, '{logo_url}', to_jsonb(base || k || '-1600.webp'))
     where settings->>'logo_url' = base || k || '.png';
  end loop;
end $$;
