# Fundación Ciudadanos del Mundo

La portada institucional se carga cuando el slug resuelto es exactamente `ciudadanosdelmundo`. En producción, el subdominio `ciudadanosdelmundo.divianco.app` identifica el tenant. En localhost y previews de Vercel, usar `/?tenant=ciudadanosdelmundo`.

`Catalog` carga el componente de la fundación bajo demanda y omite el flujo de tienda para ese slug. Los demás tenants siguen sus rutas habituales. El panel de administración conserva su propia ruta.

La migración de alta sigue el precedente de GSP. El valor técnico `retail` satisface el conjunto cerrado de rubros en la base. En la portada se presenta a la organización como fundación.

El sitio presenta el proyecto de escultura «Libertad y Paz». Sus imágenes están identificadas como propuesta y vista de estudio. Los proyectos de Margarita se presentan como iniciativas en etapa de idea. Para colaborar se ofrecen vías de contacto. DICO todavía no tiene un módulo de donaciones para este tenant.

La autoridad visual es el [manual de marca](https://drive.google.com/file/d/1fWJKe_zOs7BJI-t_Fnyhu7twdIsHFSOq/view).

La firma tipográfica sigue el manual v1.5: Source Sans 3 predomina en títulos, subtítulos, textos y controles. Lora cursiva se reserva para el cierre breve de los títulos principales y la palabra «del» en el nombre del pie. El logo aprobado conserva su dibujo original.

La sección Libertad y Paz atribuye la obra a Milagro Camacho C., escultora y presidenta, y reúne su intención artística, la fotografía del proceso de la maqueta y su vista posterior. El estudio 3D es una reconstrucción interpretativa a partir de estas referencias, con geometría procedural; no es un escaneo ni un levantamiento de precisión. El motor Three se carga al activar el visor y se libera al cerrarlo. Las fotografías siguen disponibles si WebGL falla.
