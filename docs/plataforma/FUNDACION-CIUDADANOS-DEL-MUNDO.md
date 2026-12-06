# Fundación Ciudadanos del Mundo

La portada institucional se carga cuando el slug resuelto es exactamente `ciudadanosdelmundo`. En producción, el subdominio `ciudadanosdelmundo.divianco.app` identifica el tenant. En localhost y previews de Vercel, usar `/?tenant=ciudadanosdelmundo`.

`Catalog` carga el componente de la fundación bajo demanda y omite el flujo de tienda para ese slug. Los demás tenants siguen sus rutas habituales. El panel de administración conserva su propia ruta.

La migración de alta sigue el precedente de GSP. El valor técnico `retail` satisface el conjunto cerrado de rubros en la base. En la portada se presenta a la organización como fundación.

El sitio presenta el proyecto de escultura «Libertad y Paz». Sus imágenes están identificadas como propuesta y vista de estudio. Los proyectos de Margarita se presentan como iniciativas en etapa de idea. Para colaborar se ofrecen vías de contacto. DICO todavía no tiene un módulo de donaciones para este tenant.

La autoridad visual es el [manual de marca](https://drive.google.com/file/d/1fWJKe_zOs7BJI-t_Fnyhu7twdIsHFSOq/view).

## Conversaciones y aportes

`#contacto` reúne cinco motivos: aporte, embajada o delegación, artista, propuesta de evento y otros. `#participa` mantiene un acceso al mismo flujo. `#aportes` abre el apartado para coordinar una contribución a Libertad y Paz o a la labor de la fundación. No se cobran importes, no se muestran cuentas ni se prometen beneficios fiscales.

El formulario divide la conversación en tres etapas: propuesta, datos de contacto y revisión con consentimiento. Enter sólo permite avanzar por etapas válidas; la solicitud se envía desde la revisión final. Los campos se integran al fondo con una línea inferior, y el resumen permite editar la propuesta o los datos. El formulario requiere nombre, correo, teléfono, mensaje y consentimiento. Solicita datos opcionales pertinentes al motivo, conserva lo escrito al volver y mantiene el identificador de solicitud al reintentar un envío sin cambios. La confirmación aparece únicamente después de la respuesta del servicio `submitFoundationContact`. La vista previa bloquea el envío y ofrece correo y WhatsApp como alternativas.

Las solicitudes se persisten con acceso restringido en Dico. Este alcance todavía no incluye una bandeja administrativa ni notificaciones por correo; el mensaje de éxito informa que el equipo podrá contactar a la persona, sin prometer respuesta automática. El pie conserva los contactos institucionales y los créditos, e incorpora preguntas frecuentes, información de privacidad, uso del sitio y almacenamiento de la bienvenida. El enlace de privacidad abre y enfoca su documento sin borrar los datos del formulario.

La firma tipográfica sigue el manual v1.5: Source Sans 3 predomina en títulos, subtítulos, textos y controles. Lora cursiva se reserva para el cierre breve de los títulos principales y la palabra «del» en el nombre del pie. El logo aprobado conserva su dibujo original.

La sección Libertad y Paz atribuye la obra a Milagro Camacho C., escultora y presidenta, y reúne su intención artística, la fotografía del proceso de la maqueta y su vista posterior. El estudio 3D es una reconstrucción interpretativa a partir de estas referencias, con geometría procedural; no es un escaneo ni un levantamiento de precisión. El motor Three y el GLB se cargan automáticamente al entrar en pantalla, sin tomar el foco, y se liberan al salir de la página. Las fotografías siguen disponibles si WebGL falla.

El reloj queda detenido a las 05:21, hora de Caracas del anuncio público del 3 de enero de 2026 sobre la captura de Nicolás Maduro (04:21 EST). Referencia: CFTC, demanda 26-cv-3369, párrafo 32, página 9: https://www.cftc.gov/media/13761/EnfGannonKenVanDykeComplaint042326/download. Es la hora documentada del anuncio, no la hora exacta de la detención; el significado de cierre de etapa y futuro fue indicado por Ricky. No se altera con ello la carta original de Milagro.

Refinado en Blender 5.3: asset GLB con fundición de bronce, variación de pátina y rugosidad, normales y manecillas fijadas a las 05:21. El fondo del visor es transparente y su ancho máximo es 490 px; los gestos verticales y la rueda desplazan la página, mientras el arrastre horizontal gira la obra. La intención artística se lee en una carta mediante dialog nativo con retorno de foco. No hay galería ni botones de inicio o controles del visor.

Dirección vigente de Ricky: cabeza suspendida mediante levitación magnética, con separación visible y sin mapa en su superficie. El visor representa el concepto artístico, sin documentar una prueba física del mecanismo. La medalla conserva el tamaño y tipografía originales, con inscripción más oscura. La sección alterna campos de color y el acceso a la carta se integra como enlace editorial.

Archivo cultural: recorte de prensa aportado por Ricky sobre un traje típico rumano y una fotografía cuyo pie identifica a Milagro Camacho junto al embajador de Rumania. No se asignan fecha, medio ni nombre del diplomático, que no quedan confirmados en el recorte.

Apertura: bienvenida multilingüe de marca sobre blanco, con logo centrado y aro decorativo. Las traducciones breves de «Bienvenidos» recorren el fondo en filas horizontales alternadas, con tamaños y pesos tipográficos variados. Se limita a la primera visita por pestaña mediante sessionStorage, dura 3 segundos y se omite con movimiento reducido o un enlace con fragmento. No espera a Three ni a recursos de red; el contenido queda temporalmente inert y recupera la interacción sin tomar el foco ni mover el scroll.

La firma lateral se mantiene en una cabecera compacta y sticky. Una línea azul inferior indica el avance de lectura, actualizada mediante scroll pasivo y requestAnimationFrame, con alturas y anchors compensados por ResizeObserver. La imagen de Caracas usa una altura intermedia en escritorio y un recorte centrado hacia el Ávila y la ciudad; en móvil mantiene su encuadre adaptado. La bienvenida mantiene 3 segundos con desplazamientos de texto más pausados.

El pie presenta las preguntas frecuentes antes de la firma aprobada. Las burbujas de contacto y Conversemos se agrupan a la derecha en escritorio. Los enlaces de términos, privacidad, cookies y créditos abren ventanas con desplazamiento interno y cierre siempre visible; el enlace de privacidad del formulario conserva los datos y devuelve el foco al cerrarse. Copyright y RIF quedan centrados sobre un cierre negro. Ricky confirmó el perfil de Instagram CDM.ORG: https://www.instagram.com/cdm.org/. Su burbuja enlaza a ese perfil.

El pie reúne cinco accesos de contacto, incluida la dirección canónica en Google Maps. Las preguntas frecuentes son cuatro desplegables independientes sobre un campo turquesa claro; se retiraron las columnas redundantes de navegación institucional y participación. Tras copyright y RIF se monta DicoTenantBanner, el mismo componente sin variantes de identidad utilizado por el catálogo compartido, Cochi/Pop, GSP y las páginas informativas válidas. El banner conserva colores fijos, mascota neutral y Montserrat autohospedada bajo OFL; no adopta la tipografía ni los colores del tenant.

La estructura de trayectoria usa el [archivo público de Facebook de la fundación](https://www.facebook.com/profile.php?id=100063579787226). El relato de China está firmado «Rosa, 17 mayo 2008» y fue publicado el 21 de octubre de 2019: se distinguen ambas fechas. Los títulos de los álbumes sitúan Tailandia en agosto de 2009 y Estambul en septiembre de 2010; sus publicaciones son de junio y mayo de 2011, respectivamente. Egipto tiene publicación del 17 de octubre de 2019, sin fecha de viaje confirmada. Las imágenes de ejemplo reutilizan paisajes de contexto con créditos existentes y se identifican como provisionales: no son fotografías de esos viajes. Se sustituirán por el archivo de la fundación.
