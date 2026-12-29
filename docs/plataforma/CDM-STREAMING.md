# CDM en el edificio

CDM vive como un tenant independiente del edificio DICO. Su página pública se
elige por el slug `cdm`; la Fundación Ciudadanos del Mundo conserva su propio
tenant.

**Estado al 6 de diciembre de 2026:** alta aplicada y verificada en Supabase.
La página de CDM fue publicada el 6/dic/2026 mediante el PR #115 y verificada
en el dominio público con HTTPS válido.

- **URL pública:** `https://cdm.divianco.app/`.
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
Carbón y deja la venta cerrada y sin local físico. La migración
[0159](../../platform/migrations/0159_marca_cdm_publicada.sql), aplicada después
de verificar los SVG publicados, configura el logo, el favicon y el Instagram
`cdm.tv` confirmado por Ricky. No se cargan teléfonos, productos ni medios de pago.

Vercel tiene el dominio explícito `cdm.divianco.app`, verificado dentro de
`hermes-platform`; el DNS wildcard de Cloudflare no se modificó. El alias
explícito permitió emitir HTTPS válido sin depender del certificado wildcard.

La portada sigue el manual de CDM TV (repositorio `oficinas-divianco`,
`docs/cdmtv/`): barra negra, titulares en Rubik, la ventana del estudio según la
hora de Margarita y una franja de 8 a. m. a 8 p. m. con un solo programa a las
10. Solo muestra el estado real, en preparación: no hay emisión, y por eso no
aparecen «En vivo», cuentas atrás ni repeticiones. No consulta la base. El
Instagram `@somoscdmtv` está fijo en `identidad.js` y es el único contacto
confirmado; las redes que no existen no se muestran. `/admin` sigue activo,
sin enlace en la portada. La tarjeta al compartir tiene `respaldo` en
`src/lib/ogTenants.js` y la 404 propia está en `public/404.html` (direcciones
que no existen) y en `NoEncontradaCdm.jsx` (rutas que descarta el router).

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
