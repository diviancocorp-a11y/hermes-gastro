# CDM en el edificio

CDM vive como un tenant independiente del edificio DICO. Su página pública se
elige por el slug `cdm`; la Fundación Ciudadanos del Mundo conserva su propio
tenant.

**Estado al 6 de diciembre de 2026:** alta aplicada y verificada en Supabase.
La página de CDM sigue pendiente de revisión en el preview.

- **URL prevista:** `https://cdm.divianco.app/` cuando se publique la rama.
- **Preview:** abrir `/?tenant=cdm` en la URL del preview de Vercel o en localhost.
  En la URL pública el hostname identifica el tenant.
- **Panel:** `/admin` en el host del tenant, con la cuenta existente de Ricky.
  El alta vincula el rol `owner` mediante `attach_owner` para conservar su perfil
  y las membresías de otros tenants.
- **Alta inicial:** `retail`, operación `virtual`, canal `ecommerce`, Venezuela
  (USD, `America/Caracas`), sucursal Principal y sin plan de pago asignado.

## Activación

La [migración 0158](../../platform/migrations/0158_alta_cdm.sql) crea el tenant, la
sucursal y el vínculo de administración. Configura la marca en violeta y tema
Carbón y deja la venta cerrada y sin local físico. Las URLs de logo y favicon
quedan vacías hasta verificar que los archivos estén disponibles tras publicar.
El alta no carga teléfonos, redes, productos ni medios de pago.

La tienda se activa desde el panel después de cargar productos, definir cómo se
cobra y comprobar el flujo de compra. La página puede anunciar eventos. La
emisión de entradas, el cobro y la gestión de aforo quedan fuera de esta etapa.

## Verificación

Ejecutar [la consulta de alta](../../platform/tests/alta_cdm.sql) después de
aplicar la migración. Debe devolver CDM activo con el canal `ecommerce`, la
sucursal Principal como predeterminada, la membresía `owner` y la configuración
de venta cerrada. El catálogo inicial debe identificar a CDM y devolver cero
productos y el catálogo debe seguir inactivo. El alta deja
settings.has_physical_store en false. La RPC devuelve true por el valor de
respaldo actual, aunque el catálogo permanece inactivo.

En preview, revisar que la URL con `?tenant=cdm` muestre CDM y que la
Fundación siga resolviendo por separado.
